// West Wallsend High School — Stage 6 Analysis & Strategic Direction 1 Dashboard
// Zero-dependency client-side application with localStorage persistence, JSON merge/export,
// workload-reducing dropdown tag pickers, SVG analytics, and NESA RAP import.

(function () {
  const STORAGE_KEY = "wwhs_stage6_sd1_dashboard_v1";
  const { SD1_CRITERIA, COURSES_CATALOG, DROPDOWN_OPTIONS, SAMPLE_RAP_CSV, createBlankCourse, createSampleCourse } = window.RAP_DATA;
  const { parseRapInput } = window.RAP_PARSER;
  const SP_SYNC = window.SP_SYNC || null;

  let spConfig = SP_SYNC ? SP_SYNC.loadConfig() : { mode: "local" };
  let currentSpUser = null;
  let remoteSaveTimer = null;

  let state = {
    scope: "course", // "course" | "school"
    activeCourseId: null,
    activeTab: "overview",
    courses: []
  };

  let pendingRapParsed = null;
  let saveTimer = null;

  // ==================== HELPERS ====================
  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function num(val) {
    const n = Number(val);
    return Number.isFinite(n) && String(val).trim() !== "" ? n : 0;
  }

  function hasVal(val) {
    return val !== null && val !== undefined && String(val).trim() !== "";
  }

  function getActiveCourse() {
    return state.courses.find(c => c.id === state.activeCourseId) || state.courses[0] || null;
  }

  function getCourseTopics(courseName, stage = "all") {
    const match = COURSES_CATALOG.find(c => c.name === courseName);
    if (!match) {
      return [
        "Core Module / Topic 1",
        "Core Module / Topic 2",
        "Elective / Option 1",
        "Elective / Option 2",
        "Preliminary Foundational Concepts",
        "Practical / Working Skills"
      ];
    }
    if (stage === "prelim" && match.prelimTopics) return match.prelimTopics;
    if (stage === "hsc" && match.hscTopics) return match.hscTopics;
    return match.topics;
  }

  function calcCourseMetrics(course) {
    const cohort = num(course.cohortSize);
    const predTop3Count = num(course.y11Checkin.band6) + num(course.y11Checkin.band5) + num(course.y11Checkin.band4);
    const predTop3Pct = cohort > 0 ? (predTop3Count / cohort) * 100 : null;

    const b = course.postHsc.actualBands || {};
    const actualTop3Count = num(b.band6) + num(b.band5) + num(b.band4);
    const actualTotalBands = actualTop3Count + num(b.band3) + num(b.band2) + num(b.band1);
    const actualDenominator = actualTotalBands > 0 ? actualTotalBands : cohort;
    const actualTop3Pct = (actualTop3Count > 0 || actualTotalBands > 0) && actualDenominator > 0
      ? (actualTop3Count / actualDenominator) * 100
      : null;

    const baseline = hasVal(course.baselineTop3Pct) ? Number(course.baselineTop3Pct) : null;
    const target = hasVal(course.targetTop3Pct) ? Number(course.targetTop3Pct) : null;

    return {
      cohort,
      predTop3Count,
      predTop3Pct,
      actualTop3Count,
      actualTotalBands,
      actualTop3Pct,
      baseline,
      target
    };
  }

  function getTabStatus(course, tabId) {
    const isCheckedComplete = Boolean(course.completedTabs && course.completedTabs[tabId]);
    if (tabId === "y11-checkin") {
      if (isCheckedComplete) return { code: "complete", label: "Complete" };
      const y = course.y11Checkin;
      const filled = [y.band6, y.band5, y.band4].some(hasVal) ? 1 : 0;
      const tags = (y.strengthsHigher.length + y.strengthsMiddle.length + y.strengthsLower.length +
                    y.weaknessesHigher.length + y.weaknessesMiddle.length + y.weaknessesLower.length) > 0 ? 1 : 0;
      if (filled || tags) return { code: "progress", label: "In Progress" };
      return { code: "empty", label: "To Do" };
    }
    if (tabId === "pre-prelim" || tabId === "pre-trial") {
      const sec = tabId === "pre-prelim" ? course.prePrelim : course.preTrial;
      if (sec.markedNA) return { code: "na", label: "Optional (N/A)" };
      if (isCheckedComplete) return { code: "complete", label: "Complete" };
      const count = sec.strengthsHigher.length + sec.strengthsMiddle.length + sec.strengthsLower.length +
                    sec.weaknessesHigher.length + sec.weaknessesMiddle.length + sec.weaknessesLower.length +
                    sec.wellPreparedTopics.length + sec.notWellPreparedTopics.length;
      if (count > 0) return { code: "progress", label: "In Progress" };
      return { code: "empty", label: "Optional" };
    }
    if (tabId === "post-prelim" || tabId === "post-trial") {
      if (isCheckedComplete) return { code: "complete", label: "Complete" };
      const sec = tabId === "post-prelim" ? course.postPrelim : course.postTrial;
      const hasPriorities = [sec.priority1, sec.priority2, sec.priority3].filter(hasVal).length;
      const hasContent = sec.highContentAreas.length + sec.expectedContentAreas.length + sec.lowContentAreas.length +
                         sec.answeredWellHigher.length + sec.notAnsweredWellHigher.length;
      if (hasPriorities > 0 || hasContent > 0) return { code: "progress", label: "In Progress" };
      return { code: "empty", label: "To Do" };
    }
    if (tabId === "post-hsc") {
      if (isCheckedComplete) return { code: "complete", label: "Complete" };
      const h = course.postHsc;
      const hasItems = h.itemAnalysis.some(r => hasVal(r.state) || hasVal(r.school));
      const hasRanks = Object.values(h.principalsRanks).some(hasVal);
      const hasNext = hasVal(h.whatNext.priority1);
      if (hasItems || hasRanks || hasNext || hasVal(h.groupStats.examMean)) return { code: "progress", label: "In Progress" };
      return { code: "empty", label: "Awaiting HSC" };
    }
    return { code: "sd1", label: "SD1 Hub" };
  }

  // ==================== PERSISTENCE ====================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.courses) && parsed.courses.length > 0) {
          // If only the old untouched English Standard demo exists, upgrade to Mrs Daddo's Year 11 Society & Culture course
          if (parsed.courses.length === 1 && parsed.courses[0].id === "sample_eng_std_2026") {
            const fresh = createSampleCourse();
            state.courses = [fresh];
            state.activeCourseId = fresh.id;
            state.activeTab = parsed.activeTab || "overview";
            return;
          }
          state.courses = parsed.courses.map(c => {
            c.completedTabs = c.completedTabs || {};
            return c;
          });
          state.activeCourseId = parsed.activeCourseId || state.courses[0].id;
          state.activeTab = parsed.activeTab || "overview";
          return;
        }
      }
    } catch (e) {
      console.warn("Failed to load saved dashboard state:", e);
    }
    const sample = createSampleCourse();
    state.courses = [sample];
    state.activeCourseId = sample.id;
    state.activeTab = "overview";
  }

  function saveState(immediate = false) {
    const course = getActiveCourse();
    if (course) course.updatedAt = new Date().toISOString();
    const pill = document.getElementById("saveIndicator");
    if (pill) pill.textContent = "Saving...";
    clearTimeout(saveTimer);
    const persist = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          activeCourseId: state.activeCourseId,
          activeTab: state.activeTab,
          courses: state.courses
        }));
        if (pill) {
          pill.textContent = spConfig.mode === "local" ? "Saved locally" : "Saved locally (Syncing...)";
        }
      } catch (e) {
        if (pill) pill.textContent = "Save failed (storage full)";
      }
    };
    if (immediate) persist();
    else saveTimer = setTimeout(persist, 220);

    // Sync active course to SharePoint / Power Automate when connected
    if (SP_SYNC && spConfig.mode !== "local" && course) {
      clearTimeout(remoteSaveTimer);
      const syncCourse = () => {
        SP_SYNC.saveCourse(spConfig, course)
          .then(() => {
            if (pill) pill.textContent = spConfig.mode === "sharepoint" ? "Synced to SharePoint" : "Synced to Flow";
          })
          .catch(err => {
            console.warn("Remote sync failed:", err);
            if (pill) {
              pill.textContent = "Local saved (Sync error)";
              pill.title = err.message || "SharePoint sync error";
            }
          });
      };
      if (immediate) syncCourse();
      else remoteSaveTimer = setTimeout(syncCourse, 900);
    }
  }

  function updateSpHeaderUi() {
    const modeBtn = document.getElementById("btnSpSyncModal");
    const refreshBtn = document.getElementById("btnRefreshSp");
    if (!modeBtn) return;
    if (spConfig.mode === "sharepoint") {
      modeBtn.textContent = currentSpUser && currentSpUser.name
        ? `SharePoint: ${currentSpUser.name}`
        : "SharePoint List";
      if (refreshBtn) refreshBtn.style.display = "inline-flex";
    } else if (spConfig.mode === "powerautomate") {
      modeBtn.textContent = "Power Automate Sync";
      if (refreshBtn) refreshBtn.style.display = "inline-flex";
    } else {
      modeBtn.textContent = "Storage: Local";
      if (refreshBtn) refreshBtn.style.display = "none";
    }
  }

  async function pullFromSharePoint(showAlertOnFail = false) {
    if (!SP_SYNC || spConfig.mode === "local") return;
    const pill = document.getElementById("saveIndicator");
    if (pill) pill.textContent = "Syncing...";
    try {
      const [remoteCourses, user] = await Promise.all([
        SP_SYNC.loadCourses(spConfig),
        SP_SYNC.getCurrentUser(spConfig)
      ]);
      if (user) currentSpUser = user;
      updateSpHeaderUi();
      if (Array.isArray(remoteCourses) && remoteCourses.length > 0) {
        state.courses = remoteCourses;
        if (!state.courses.some(c => c.id === state.activeCourseId)) {
          state.activeCourseId = state.courses[0].id;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          activeCourseId: state.activeCourseId,
          activeTab: state.activeTab,
          courses: state.courses
        }));
        renderApp();
      }
      if (pill) pill.textContent = spConfig.mode === "sharepoint" ? "Synced to SharePoint" : "Synced to Flow";
      return remoteCourses ? remoteCourses.length : 0;
    } catch (err) {
      console.warn("SharePoint load failed:", err);
      if (pill) {
        pill.textContent = "Local saved (Sync error)";
        pill.title = err.message || "SharePoint sync error";
      }
      if (showAlertOnFail) throw err;
      return 0;
    }
  }

  // ==================== REUSABLE UI BUILDERS ====================
  function renderSelectOptions(options, selectedValue, placeholder = "-- Select option --") {
    let html = `<option value="">${esc(placeholder)}</option>`;
    let found = !selectedValue;
    for (const opt of options) {
      const isSel = opt === selectedValue;
      if (isSel) found = true;
      html += `<option value="${esc(opt)}" ${isSel ? "selected" : ""}>${esc(opt)}</option>`;
    }
    if (!found && selectedValue) {
      html += `<option value="${esc(selectedValue)}" selected>${esc(selectedValue)}</option>`;
    }
    return html;
  }

  function renderTagPickerHtml(path, selectedTags, options, noteValue, notePlaceholder = "Optional specific details / student notes...") {
    const chipsHtml = (selectedTags || []).map((tag, idx) => `
      <span class="tag-chip">
        <span>${esc(tag)}</span>
        <button type="button" data-action="remove-tag" data-path="${esc(path)}" data-index="${idx}" title="Remove">&times;</button>
      </span>
    `).join("");

    const availableOpts = options.filter(o => !(selectedTags || []).includes(o));
    const optsHtml = `<option value="">+ Quick-add from dropdown...</option>` +
      availableOpts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("");

    return `
      <div class="tag-picker" data-tag-path="${esc(path)}">
        <div class="tag-chips">${chipsHtml}</div>
        <div class="tag-controls">
          <select class="tag-select" data-action="add-tag-select" data-path="${esc(path)}">${optsHtml}</select>
          <input type="text" class="tag-custom-input" data-action="add-tag-custom" data-path="${esc(path)}" placeholder="Or type custom + Enter" />
        </div>
        ${noteValue !== undefined ? `
          <input type="text" class="note-input" data-bind="${esc(path)}Note" value="${esc(noteValue)}" placeholder="${esc(notePlaceholder)}" />
        ` : ""}
      </div>
    `;
  }


  function renderTieredSection(title, subtitle, basePath, sectionObj, options, notePlaceholder) {
    return `
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">${esc(title)}</h3>
            <p class="section-desc">${esc(subtitle)}</p>
          </div>
        </div>
        <div class="grid-3">
          <div class="tier-box">
            <span class="tier-badge tier-high">Higher Achievers (Band 5–6)</span>
            ${renderTagPickerHtml(basePath + ".Higher", sectionObj.higherTags, options, sectionObj.higherNote, notePlaceholder)}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-mid">Middle Achievers (Band 3–4)</span>
            ${renderTagPickerHtml(basePath + ".Middle", sectionObj.middleTags, options, sectionObj.middleNote, notePlaceholder)}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-low">Lower Achievers (Band 1–2)</span>
            ${renderTagPickerHtml(basePath + ".Lower", sectionObj.lowerTags, options, sectionObj.lowerNote, notePlaceholder)}
          </div>
        </div>
      </div>
    `;
  }


  function renderPrioritiesCard(basePath, secObj, headingText) {
    return `
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">${esc(headingText)}</h3>
            <p class="section-desc">Select 2–3 high-impact teaching &amp; learning priorities aligned to SD1 (explicit instruction, feedback, moderation).</p>
          </div>
          <span class="badge badge-sd1">SD1: Shift the Culture</span>
        </div>
        <div class="grid-3">
          ${[1, 2, 3].map(n => `
            <div class="tier-box">
              <div class="form-group">
                <label>Priority ${n}</label>
                <select data-bind="${esc(basePath)}.priority${n}">
                  ${renderSelectOptions(DROPDOWN_OPTIONS.priorities, secObj["priority" + n], `-- Select Priority ${n} --`)}
                </select>
              </div>
              <div class="form-group">
                <label>Action / Evidence Note</label>
                <textarea rows="2" data-bind="${esc(basePath)}.priority${n}Note" placeholder="Specific syllabus area, strategy, or timeline...">${esc(secObj["priority" + n + "Note"])}</textarea>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }


  function renderQuestionTypesCard(basePath, trends) {
    const rowsHtml = (trends || []).map((row, idx) => `
      <tr>
        <td>
          <select class="table-input" data-trend-field="type" data-trend-base="${esc(basePath)}" data-index="${idx}">
            ${renderSelectOptions(DROPDOWN_OPTIONS.questionTypes, row.type, "-- Question Type --")}
          </select>
        </td>
        <td>
          <select class="table-input" data-trend-field="status" data-trend-base="${esc(basePath)}" data-index="${idx}">
            ${renderSelectOptions(DROPDOWN_OPTIONS.trendStatus, row.status, "-- Trend --")}
          </select>
        </td>
        <td>
          <input type="text" class="table-input" data-trend-field="note" data-trend-base="${esc(basePath)}" data-index="${idx}" value="${esc(row.note)}" placeholder="Positive/negative pattern observed..." />
        </td>
        <td style="width:44px; text-align:center;">
          <button type="button" class="btn-icon" data-action="remove-trend" data-base="${esc(basePath)}" data-index="${idx}" title="Remove row">&times;</button>
        </td>
      </tr>
    `).join("");

    return `
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Types of Questions — Achievement Trends</h3>
            <p class="section-desc">Are there positive or negative trends across multiple choice, short answer, extended response/essay, or stimulus questions?</p>
          </div>
          <button type="button" class="btn btn-sm btn-outline" data-action="add-trend" data-base="${esc(basePath)}">+ Add Question Type</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:28%">Question Type</th>
                <th style="width:22%">Achievement Trend</th>
                <th>Specific Observations / Patterns</th>
                <th style="width:44px"></th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }


  // ==================== SVG CHARTS ====================
  function renderTop3TrajectorySvg(metrics) {
    const bars = [
      { label: "2022–23 Baseline", val: metrics.baseline, color: "#94a3b8" },
      { label: "Y11 Predicted", val: metrics.predTop3Pct, color: "#3b9ae1" },
      { label: "SD1 Target", val: metrics.target, color: "#aee0ff", stroke: "#002b5c" },
      { label: "HSC Measured", val: metrics.actualTop3Pct, color: "#002b5c" }
    ];

    const w = 520, h = 210, padL = 42, padB = 34, padT = 22, chartH = h - padB - padT;
    const colW = (w - padL - 20) / bars.length;

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:560px; height:auto;">`;
    // Grid lines
    [0, 25, 50, 75, 100].forEach(pct => {
      const y = padT + chartH - (pct / 100) * chartH;
      svg += `<line x1="${padL}" y1="${y}" x2="${w - 10}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />`;
      svg += `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${pct}%</text>`;
    });

    bars.forEach((b, i) => {
      const cx = padL + i * colW + colW * 0.22;
      const bw = colW * 0.56;
      const v = b.val !== null ? Math.max(0, Math.min(100, b.val)) : 0;
      const bh = (v / 100) * chartH;
      const y = padT + chartH - bh;
      const strokeAttr = b.stroke ? `stroke="${b.stroke}" stroke-width="2" stroke-dasharray="4 2"` : "";
      if (b.val !== null) {
        svg += `<rect x="${cx}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${b.color}" ${strokeAttr} />`;
        svg += `<text x="${cx + bw / 2}" y="${Math.max(14, y - 6)}" text-anchor="middle" font-size="12" font-weight="700" fill="#002b5c">${b.val.toFixed(1)}%</text>`;
      } else {
        svg += `<rect x="${cx}" y="${padT + chartH - 18}" width="${bw}" height="18" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-dasharray="3 2" />`;
        svg += `<text x="${cx + bw / 2}" y="${padT + chartH - 5}" text-anchor="middle" font-size="10" fill="#64748b">No data</text>`;
      }
      svg += `<text x="${cx + bw / 2}" y="${h - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#1e293b">${esc(b.label)}</text>`;
    });

    svg += `</svg>`;
    return svg;
  }

  function renderItemDivergenceSvg(items) {
    const valid = (items || []).filter(r => hasVal(r.state) && hasVal(r.school) && (!hasVal(r.schoolCount) || Number(r.schoolCount) > 0));
    if (valid.length === 0) {
      return `<p class="section-desc">Enter or import Item Analysis State &amp; West Wallsend means to visualise question-by-question variance.</p>`;
    }

    const hasAnyLabel = valid.some(r => hasVal(r.outcomes) || hasVal(r.content));
    const rowH = 28;
    const padL = hasAnyLabel ? 165 : 95, padR = 60, padT = 18, padB = 26;
    const w = hasAnyLabel ? 630 : 560;
    const h = padT + padB + valid.length * rowH;
    const midX = padL + (w - padL - padR) / 2;
    const diffs = valid.map(r => Number(r.school) - Number(r.state));
    const maxAbs = Math.max(1, ...diffs.map(d => Math.abs(d)));
    const halfW = (w - padL - padR) / 2;

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:680px; height:auto;">`;
    svg += `<line x1="${midX}" y1="${padT - 6}" x2="${midX}" y2="${h - padB + 4}" stroke="#64748b" stroke-width="1.5" />`;
    svg += `<text x="${midX}" y="12" text-anchor="middle" font-size="10" font-weight="700" fill="#002b5c">State Mean (0.00)</text>`;

    valid.forEach((r, idx) => {
      const diff = Number(r.school) - Number(r.state);
      const y = padT + idx * rowH + 4;
      const barW = (Math.abs(diff) / maxAbs) * (halfW - 14);
      const x = diff >= 0 ? midX : midX - barW;
      const fill = diff >= 0 ? "#0f766e" : "#be123c";
      const labelTxt = (diff >= 0 ? "+" : "") + diff.toFixed(2);
      const subLabel = hasVal(r.outcomes) ? r.outcomes : r.content;
      const fullQ = hasVal(subLabel) ? `${r.q} — ${subLabel}` : r.q;
      const maxChars = hasAnyLabel ? 25 : 13;
      const qLabel = fullQ.length > maxChars ? fullQ.slice(0, maxChars - 1) + "…" : fullQ;

      svg += `<text x="${padL - 8}" y="${y + 14}" text-anchor="end" font-size="11" font-weight="600" fill="#1e293b"><title>${esc(fullQ)}</title>${esc(qLabel)}</text>`;
      svg += `<rect x="${x}" y="${y + 2}" width="${Math.max(2, barW)}" height="16" rx="4" fill="${fill}" opacity="0.88" />`;
      const valX = diff >= 0 ? x + barW + 5 : x - 5;
      const anchor = diff >= 0 ? "start" : "end";
      svg += `<text x="${valX}" y="${y + 14}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="${fill}">${labelTxt}</text>`;
    });

    svg += `</svg>`;
    return svg;
  }

  function renderRanksBarSvg(ranks) {
    const labels = [
      ["rank1", "Best"],
      ["rank2", "2nd"],
      ["rank3", "3rd"],
      ["rank4", "4th"],
      ["rank5", "5th"],
      ["rank6", "6th"],
      ["rank7", "7th"]
    ];
    const vals = labels.map(([k]) => num(ranks[k]));
    const maxV = Math.max(1, ...vals);
    const w = 440, h = 175, padL = 24, padB = 28, padT = 22, chartH = h - padB - padT;
    const colW = (w - padL - 10) / labels.length;

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:460px; height:auto;">`;
    labels.forEach(([key, lbl], i) => {
      const v = num(ranks[key]);
      const cx = padL + i * colW + colW * 0.18;
      const bw = colW * 0.64;
      const bh = (v / maxV) * chartH;
      const y = padT + chartH - bh;
      const fill = i < 3 ? "#002b5c" : "#6ea8d9";
      svg += `<rect x="${cx}" y="${y}" width="${bw}" height="${Math.max(2, bh)}" rx="4" fill="${fill}" />`;
      svg += `<text x="${cx + bw / 2}" y="${Math.max(13, y - 5)}" text-anchor="middle" font-size="11" font-weight="700" fill="#002b5c">${v}</text>`;
      svg += `<text x="${cx + bw / 2}" y="${h - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${lbl}</text>`;
    });
    svg += `</svg>`;
    return svg;
  }

  // ==================== TAB RENDERERS ====================
  function renderOverviewTab(course) {
    const m = calcCourseMetrics(course);
    const b = course.postHsc.actualBands || {};
    const vsBaseline = m.actualTop3Pct !== null && m.baseline !== null
      ? (m.actualTop3Pct - m.baseline)
      : (m.predTop3Pct !== null && m.baseline !== null ? (m.predTop3Pct - m.baseline) : null);
    const vsLabel = m.actualTop3Pct !== null ? "Measured vs. 2022–23 Baseline" : "Predicted vs. 2022–23 Baseline";

    const stages = [
      { id: "y11-checkin", name: "Year 11 Check-in (HSC Predictions)" },
      { id: "pre-prelim", name: "Before Year 11 Exam (Optional)" },
      { id: "post-prelim", name: "After Year 11 Exam: Reflection" },
      { id: "pre-trial", name: "Before Trial Exam (Optional)" },
      { id: "post-trial", name: "After Trial Exam: Analysis" },
      { id: "post-hsc", name: "After HSC: RAP Results Analysis" }
    ];

    const y11 = course.y11Checkin;
    const itemsBelow = (course.postHsc.itemAnalysis || []).filter(r => hasVal(r.state) && hasVal(r.school) && Number(r.school) < Number(r.state)).length;
    const itemsTotal = (course.postHsc.itemAnalysis || []).filter(r => hasVal(r.state) && hasVal(r.school)).length;

    return `
      <div class="callout" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
        <div>
          <strong>New to this dashboard?</strong> Your edits auto-save on this device—when finished, click <strong>Save / Submit Course File</strong> and upload your file to Teams.
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-open-guide="true">Open 1-Minute How-To Guide</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card kpi-navy">
          <div class="kpi-label">Y11 Predicted Top 3 Bands (4–6)</div>
          <div class="kpi-value">${m.predTop3Pct !== null ? m.predTop3Pct.toFixed(1) + "%" : "—"}</div>
          <div class="kpi-sub">${m.predTop3Count} of ${m.cohort || "?"} students (B6:${num(y11.band6)} B5:${num(y11.band5)} B4:${num(y11.band4)})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Measured HSC Top 3 Bands (4–6)</div>
          <div class="kpi-value">${m.actualTop3Pct !== null ? m.actualTop3Pct.toFixed(1) + "%" : "Pending"}</div>
          <div class="kpi-sub">${m.actualTop3Pct !== null ? `${m.actualTop3Count} students (B6:${num(b.band6)} B5:${num(b.band5)} B4:${num(b.band4)})` : "Import Principal's Results List or enter Bands in Tab 6"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(vsLabel)}</div>
          <div class="kpi-value" style="color:${vsBaseline === null ? "var(--navy)" : (vsBaseline >= 0 ? "var(--green)" : "var(--red)")}">
            ${vsBaseline !== null ? (vsBaseline >= 0 ? "+" : "") + vsBaseline.toFixed(1) + "%" : "—"}
          </div>
          <div class="kpi-sub">2022–23 Baseline: ${m.baseline !== null ? m.baseline + "%" : "Not set"} &bull; Target: ${m.target !== null ? m.target + "%" : "Not set"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">HSC School / State Variance</div>
          <div class="kpi-value">${hasVal(course.postHsc.groupStats.variance) ? esc(course.postHsc.groupStats.variance) : "—"}</div>
          <div class="kpi-sub">${itemsTotal > 0 ? `${itemsTotal - itemsBelow}/${itemsTotal} RAP items at or above state mean` : "Import RAP Item Analysis in Tab 6"}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="section-card">
          <div class="section-header">
            <div>
              <h3 class="section-title">SD1 Improvement Measure: Top 3 Bands Trajectory</h3>
              <p class="section-desc">Tracking Predicted (Year 11) and Measured (HSC) Bands 4–6 against the 2022–2023 baseline.</p>
            </div>
          </div>
          <div class="chart-box">${renderTop3TrajectorySvg(m)}</div>
        </div>

        <div class="section-card">
          <div class="section-header">
            <div>
              <h3 class="section-title">Data Collection Checkpoint Status</h3>
              <p class="section-desc">Click any checkpoint below to open and complete that stage.</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Checkpoint</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${stages.map(s => {
                  const st = getTabStatus(course, s.id);
                  return `
                    <tr>
                      <td><strong>${esc(s.name)}</strong></td>
                      <td><span class="badge badge-${st.code}">${esc(st.label)}</span></td>
                      <td><button type="button" class="btn btn-sm btn-outline" data-jump-tab="${s.id}">Open</button></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Priority Continuity Across Stage 6 (Y11 &rarr; Trial &rarr; Post-HSC)</h3>
            <p class="section-desc">Compare how teaching priorities evolve across each data collection point to strengthen explicit instruction, feedback, and moderation.</p>
          </div>
        </div>
        <div class="grid-3">
          <div class="tier-box">
            <span class="tier-badge tier-mid">After Year 11 Exam</span>
            <ol style="margin:6px 0 0; padding-left:18px; font-size:0.86rem;">
              <li>${esc(course.postPrelim.priority1 || "Not yet selected")}</li>
              <li>${esc(course.postPrelim.priority2 || "Not yet selected")}</li>
              <li>${esc(course.postPrelim.priority3 || "Not yet selected")}</li>
            </ol>
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-low">After Trial Exam</span>
            <ol style="margin:6px 0 0; padding-left:18px; font-size:0.86rem;">
              <li>${esc(course.postTrial.priority1 || "Not yet selected")}</li>
              <li>${esc(course.postTrial.priority2 || "Not yet selected")}</li>
              <li>${esc(course.postTrial.priority3 || "Not yet selected")}</li>
            </ol>
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-high">After HSC (Upskilling Stages 4 &amp; 5)</span>
            <ol style="margin:6px 0 0; padding-left:18px; font-size:0.86rem;">
              <li>${esc(course.postHsc.whatNext.priority1 || "Not yet selected")}</li>
              <li>${esc(course.postHsc.whatNext.priority2 || "Not yet selected")}</li>
              <li>${esc(course.postHsc.whatNext.priority3 || "Not yet selected")}</li>
            </ol>
          </div>
        </div>
      </div>
    `;
  }


  function renderCheckpointCompletionBar(course, tabId, title) {
    const isDone = Boolean(course.completedTabs && course.completedTabs[tabId]);
    return `
      <div class="callout" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; ${isDone ? "background:var(--green-bg); border-color:var(--green-border); color:var(--green);" : ""}">
        <div>
          <strong>${esc(title)}:</strong>
          ${isDone ? "Marked complete by teacher." : "Tick the completion box once all required data for this checkpoint has been entered."}
        </div>
        <label style="display:inline-flex; align-items:center; gap:8px; font-weight:700; cursor:pointer;">
          <input type="checkbox" style="width:auto;" data-bind-bool="completedTabs.${esc(tabId)}" ${isDone ? "checked" : ""} />
          Mark checkpoint as Complete
        </label>
      </div>
    `;
  }


  function renderY11CheckinTab(course) {
    const y = course.y11Checkin;
    const m = calcCourseMetrics(course);

    return `
      ${renderCheckpointCompletionBar(course, "y11-checkin", "Year 11 Check-in")}
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Expectations — Students Capable of Top 3 Bands (Bands 6, 5, 4)</h3>
            <p class="section-desc">Enter the number of Year 11 students you predict are capable of achieving Bands 6, 5, or 4 in the HSC.</p>
          </div>
          <span class="badge badge-sd1">SD1: Track Growth &amp; Know Your Students</span>
        </div>
        <div class="grid-4">
          <div class="tier-box">
            <label for="y11Band6">Band 6 (90–100)</label>
            <input type="number" id="y11Band6" min="0" max="300" data-bind="y11Checkin.band6" value="${esc(y.band6)}" placeholder="0" />
          </div>
          <div class="tier-box">
            <label for="y11Band5">Band 5 (80–89)</label>
            <input type="number" id="y11Band5" min="0" max="300" data-bind="y11Checkin.band5" value="${esc(y.band5)}" placeholder="0" />
          </div>
          <div class="tier-box">
            <label for="y11Band4">Band 4 (70–79)</label>
            <input type="number" id="y11Band4" min="0" max="300" data-bind="y11Checkin.band4" value="${esc(y.band4)}" placeholder="0" />
          </div>
          <div class="tier-box" style="background:var(--sky-bg); border-color:var(--sky-mid);">
            <div class="field-label">Predicted Top 3 Bands</div>
            <div style="font-size:1.5rem; font-weight:800; color:var(--navy);">
              ${m.predTop3Count} ${m.predTop3Pct !== null ? `(${m.predTop3Pct.toFixed(1)}%)` : ""}
            </div>
            <div style="font-size:0.78rem; color:var(--text-muted);">
              Target: ${m.target !== null ? m.target + "%" : "Not set"} | 2022–23: ${m.baseline !== null ? m.baseline + "%" : "Not set"}
            </div>
          </div>
        </div>
        <div class="form-group" style="margin-top:12px;">
          <label>Prediction Cohort Notes</label>
          <input type="text" data-bind="y11Checkin.bandNote" value="${esc(y.bandNote)}" placeholder="e.g. Borderline Band 3/4 students who could lift with explicit feedback..." />
        </div>
      </div>

      ${renderTieredSection(
        "Student HSC Exam Strengths",
        "Select expected HSC exam strengths for Higher, Middle, and Lower achievers using the quick-add dropdowns.",
        "y11Checkin.strengths",
        {
          higherTags: y.strengthsHigher, higherNote: y.strengthsHigherNote,
          middleTags: y.strengthsMiddle, middleNote: y.strengthsMiddleNote,
          lowerTags: y.strengthsLower, lowerNote: y.strengthsLowerNote
        },
        DROPDOWN_OPTIONS.strengths,
        "Specific student or skill notes..."
      )}

      ${renderTieredSection(
        "Student HSC Exam Weaknesses",
        "Select anticipated HSC exam weaknesses or barriers to address early.",
        "y11Checkin.weaknesses",
        {
          higherTags: y.weaknessesHigher, higherNote: y.weaknessesHigherNote,
          middleTags: y.weaknessesMiddle, middleNote: y.weaknessesMiddleNote,
          lowerTags: y.weaknessesLower, lowerNote: y.weaknessesLowerNote
        },
        DROPDOWN_OPTIONS.weaknesses,
        "Specific weakness or intervention note..."
      )}
    `;
  }

  function renderPreExamTab(course, mode) {
    const isPrelim = mode === "prelim";
    const key = isPrelim ? "prePrelim" : "preTrial";
    const tabId = isPrelim ? "pre-prelim" : "pre-trial";
    const sec = course[key];
    const examLabel = isPrelim ? "Prelim Exam" : "Trial Exam";
    const topics = getCourseTopics(course.courseName, isPrelim ? "prelim" : "hsc");
    const isDone = Boolean(course.completedTabs && course.completedTabs[tabId]);

    return `
      <div class="callout" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; ${isDone && !sec.markedNA ? "background:var(--green-bg); border-color:var(--green-border); color:var(--green);" : ""}">
        <div>
          <strong>Optional Checkpoint — Before the ${isPrelim ? "Year 11" : "Trial"} Exam:</strong>
          Record predicted strengths, weaknesses, and topic readiness prior to marking.
        </div>
        <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
          ${sec.markedNA ? "" : `
            <label style="display:inline-flex; align-items:center; gap:8px; font-weight:700; cursor:pointer;">
              <input type="checkbox" style="width:auto;" data-bind-bool="completedTabs.${tabId}" ${isDone ? "checked" : ""} />
              Mark checkpoint as Complete
            </label>
          `}
          <label style="display:inline-flex; align-items:center; gap:8px; font-weight:700; cursor:pointer;">
            <input type="checkbox" style="width:auto;" data-bind-bool="${key}.markedNA" ${sec.markedNA ? "checked" : ""} />
            Mark as N/A (Skipped)
          </label>
        </div>
      </div>

      ${sec.markedNA ? `<div class="section-card"><p class="section-desc">This optional section is currently marked N/A. Uncheck above to enter data.</p></div>` : `
        ${renderTieredSection(
          `Student ${examLabel} Strengths`,
          `Expected ${examLabel.toLowerCase()} strengths across achievement tiers.`,
          `${key}.strengths`,
          {
            higherTags: sec.strengthsHigher, higherNote: sec.strengthsHigherNote,
            middleTags: sec.strengthsMiddle, middleNote: sec.strengthsMiddleNote,
            lowerTags: sec.strengthsLower, lowerNote: sec.strengthsLowerNote
          },
          DROPDOWN_OPTIONS.strengths
        )}

        ${renderTieredSection(
          `Student ${examLabel} Weaknesses`,
          `Expected ${examLabel.toLowerCase()} weaknesses across achievement tiers.`,
          `${key}.weaknesses`,
          {
            higherTags: sec.weaknessesHigher, higherNote: sec.weaknessesHigherNote,
            middleTags: sec.weaknessesMiddle, middleNote: sec.weaknessesMiddleNote,
            lowerTags: sec.weaknessesLower, lowerNote: sec.weaknessesLowerNote
          },
          DROPDOWN_OPTIONS.weaknesses
        )}

        <div class="section-card">
          <div class="section-header">
            <div>
              <h3 class="section-title">Topics / Modules / Content Areas Preparedness</h3>
              <p class="section-desc">Select course modules/topics from the dropdown or add custom areas.</p>
            </div>
          </div>
          <div class="grid-2">
            <div class="tier-box">
              <span class="tier-badge tier-high">Topics / Modules I expect students were WELL prepared for</span>
              ${renderTagPickerHtml(`${key}.wellPreparedTopics`, sec.wellPreparedTopics, topics, sec.wellPreparedNote, "Why were students well prepared?")}
            </div>
            <div class="tier-box">
              <span class="tier-badge tier-low">Topics / Modules I expect students were NOT well prepared for</span>
              ${renderTagPickerHtml(`${key}.notWellPreparedTopics`, sec.notWellPreparedTopics, topics, sec.notWellPreparedNote, "What caused gaps in preparation?")}
            </div>
          </div>
        </div>
      `}
    `;
  }

  function renderPostExamTab(course, mode) {
    const isPrelim = mode === "prelim";
    const key = isPrelim ? "postPrelim" : "postTrial";
    const tabId = isPrelim ? "post-prelim" : "post-trial";
    const sec = course[key];
    const topics = getCourseTopics(course.courseName, isPrelim ? "prelim" : "hsc");

    return `
      ${renderCheckpointCompletionBar(course, tabId, isPrelim ? "After Year 11 Exam: Reflection" : "After Trial Exam: Analysis")}
      ${renderTieredSection(
        "Item Analysis Summary — Questions Answered As Well As Expected",
        "Select question types or items where student performance met or exceeded expectations.",
        `${key}.answeredWell`,
        {
          higherTags: sec.answeredWellHigher, higherNote: sec.answeredWellHigherNote,
          middleTags: sec.answeredWellMiddle, middleNote: sec.answeredWellMiddleNote,
          lowerTags: sec.answeredWellLower, lowerNote: sec.answeredWellLowerNote
        },
        DROPDOWN_OPTIONS.questionSummary,
        "Specific question numbers / item notes..."
      )}

      ${renderTieredSection(
        "Item Analysis Summary — Questions NOT Answered As Well As Expected",
        "Select question types or items where students underperformed relative to expectations.",
        `${key}.notAnsweredWell`,
        {
          higherTags: sec.notAnsweredWellHigher, higherNote: sec.notAnsweredWellHigherNote,
          middleTags: sec.notAnsweredWellMiddle, middleNote: sec.notAnsweredWellMiddleNote,
          lowerTags: sec.notAnsweredWellLower, lowerNote: sec.notAnsweredWellLowerNote
        },
        DROPDOWN_OPTIONS.questionSummary,
        "Specific question numbers / misconceptions..."
      )}

      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Content Areas Achievement Breakdown</h3>
            <p class="section-desc">Categorise syllabus topics/modules by observed exam performance.</p>
          </div>
          <span class="badge badge-sd1">SD1: Know Your Course</span>
        </div>
        <div class="grid-3">
          <div class="tier-box">
            <span class="tier-badge tier-high">Particularly High Achievement</span>
            ${renderTagPickerHtml(`${key}.highContentAreas`, sec.highContentAreas, topics, sec.highContentNote, "Notes on high-performing content...")}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-mid">Achievement As Expected</span>
            ${renderTagPickerHtml(`${key}.expectedContentAreas`, sec.expectedContentAreas, topics, sec.expectedContentNote, "Notes on expected-level content...")}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-low">Particularly Low Achievement</span>
            ${renderTagPickerHtml(`${key}.lowContentAreas`, sec.lowContentAreas, topics, sec.lowContentNote, "Notes on low-performing content...")}
          </div>
        </div>
      </div>

      ${renderQuestionTypesCard(key, sec.questionTypeTrends)}

      ${renderPrioritiesCard(
        key,
        sec,
        isPrelim
          ? "What are 2–3 top priorities to be worked on in this subject for the HSC?"
          : "What are 2–3 top priorities to be worked on in this subject before the HSC exam?"
      )}
    `;
  }

  function renderPostHscTab(course) {
    const h = course.postHsc;
    const b = h.actualBands || {};
    const ranks = h.principalsRanks || {};
    const gs = h.groupStats || {};
    const ap = h.assessmentProgram || {};
    const wn = h.whatNext || {};
    const topics = getCourseTopics(course.courseName, "prelim");
    const hscTopicsList = getCourseTopics(course.courseName, "hsc");
    const m = calcCourseMetrics(course);

    const itemsRows = (h.itemAnalysis || []).map((row, idx) => {
      const st = hasVal(row.state) ? Number(row.state) : NaN;
      const sc = hasVal(row.school) ? Number(row.school) : NaN;
      const hasDiff = !Number.isNaN(st) && !Number.isNaN(sc);
      const diff = hasDiff ? sc - st : NaN;
      const rowCls = hasDiff ? (diff < 0 ? "row-below-state" : "row-above-state") : "";
      const diffClass = hasDiff ? (diff < 0 ? "diff-neg" : "diff-pos") : "diff-neutral";
      const diffText = hasDiff ? `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}` : "—";

      return `
        <tr class="${rowCls}">
          <td><input type="text" class="table-input" data-item-field="q" data-index="${idx}" value="${esc(row.q)}" /></td>
          <td style="width:74px;"><input type="number" step="0.5" class="table-input" data-item-field="marks" data-index="${idx}" value="${esc(row.marks)}" /></td>
          <td style="width:92px;"><input type="number" step="0.01" class="table-input" data-item-field="state" data-index="${idx}" value="${esc(row.state)}" /></td>
          <td style="width:100px;"><span class="diff-pill ${diffClass}">${diffText}</span></td>
          <td style="width:105px;"><input type="number" step="0.01" class="table-input" data-item-field="school" data-index="${idx}" value="${esc(row.school)}" /></td>
          <td><input type="text" class="table-input" list="hscTopicSuggestions" data-item-field="content" data-index="${idx}" value="${esc(row.content)}" /></td>
          <td><input type="text" class="table-input" data-item-field="outcomes" data-index="${idx}" value="${esc(row.outcomes)}" /></td>
          <td style="width:40px; text-align:center;"><button type="button" class="btn-icon" data-action="remove-item" data-index="${idx}" title="Remove row">&times;</button></td>
        </tr>
      `;
    }).join("");

    const compRows = (h.components || []).map((c, idx) => `
      <tr>
        <td style="width:52px; text-align:center; font-weight:700;">${idx + 1}.</td>
        <td><input type="text" class="table-input" data-comp-field="name" data-index="${idx}" value="${esc(c.name)}" placeholder="Mandatory assessment component" /></td>
        <td style="width:150px;"><input type="number" step="1" class="table-input" data-comp-field="weighting" data-index="${idx}" value="${esc(c.weighting)}" placeholder="%" /></td>
        <td style="width:150px;"><input type="number" step="0.1" class="table-input" data-comp-field="schoolMean" data-index="${idx}" value="${esc(c.schoolMean)}" placeholder="Mean / %" /></td>
        <td style="width:40px; text-align:center;"><button type="button" class="btn-icon" data-action="remove-comp" data-index="${idx}" title="Remove row">&times;</button></td>
      </tr>
    `).join("");

    return `
      ${renderCheckpointCompletionBar(course, "post-hsc", "After the Higher School Certificate: Results Analysis")}
      <!-- RAP Auto-Import & Guide -->
      <div class="section-card" style="border-color: var(--sky-mid); background: linear-gradient(180deg, #f0f8ff 0%, #ffffff 100%);">
        <div class="section-header">
          <div>
            <h3 class="section-title">NESA Results Analysis Package (RAP) — Auto-Upload</h3>
            <p class="section-desc">Current-year RAP data is available from HSC results release day (16 December 2026 for the 2026 HSC). Upload CSV/XLS or paste tables directly to eliminate manual entry.</p>
          </div>
          <button type="button" class="btn btn-accent" data-action="open-rap-modal">Upload / Paste RAP Data</button>
        </div>
        <details class="guide-box">
          <summary>How to access &amp; export reports from NESA Schools Online (RAP Guide)</summary>
          <ol>
            <li><strong>Log in:</strong> Go to NESA Schools Online (<code>https://bosho.boardofstudies.nsw.edu.au/links/schoolsonline.html</code>) and log in with your Schools Online username and password.</li>
            <li><strong>Check your access:</strong> If you cannot see RAP or some reports, see your Head Teacher or Principal (RAP functions are granted via <em>Work with Staff Profiles</em>).</li>
            <li><strong>Open the RAP:</strong> Select <em>RAP Home Page</em> and create/select your class group via <em>Work with Student Groups</em> (at least 3 students).</li>
            <li>
              <strong>Export or copy these 3 RAP files (select your class group first):</strong>
              <ul style="margin:6px 0 4px; padding-left:20px;">
                <li><strong>Principal's Results List</strong> <em>(RAP Home Page)</em> &mdash; fills in HSC Bands and Best-to-7th Course Rankings</li>
                <li><strong>School Group Statistics</strong> <em>(RAP Home Page)</em> &mdash; fills in School/Moderated Assessment, Exam &amp; State Means, Variance, and Z-Score</li>
                <li><strong>Item Analysis Table</strong> <em>(Course HSC Data &rarr; Item Analysis Table)</em> &mdash; fills in the question-by-question table and Visual Variance graph</li>
              </ul>
              <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
                <em>(Also grab <strong>Components Report</strong> if you teach Drama, English Adv/Std, Industrial Technology, Music 1, Society &amp; Culture, or Visual Arts.)</em><br />
                Save them as <strong>CSV</strong> (or copy the table from Excel) and click <strong>Upload / Paste RAP Data</strong> above to upload all 3 together.
              </div>
            </li>
          </ol>
        </details>
        ${h.rapImportLog && h.rapImportLog.length > 0 ? `
          <div style="font-size:0.8rem; color:var(--green); font-weight:600;">
            Recent RAP imports: ${h.rapImportLog.slice(-3).map(l => `${esc(l.reportType)} (${esc(l.date)})`).join(" &bull; ")}
          </div>
        ` : ""}
      </div>

      <!-- Measured Band Distribution (Feeds SD1 Top 3 Tracker) -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Measured HSC Band Distribution (SD1 Top 3 Bands Tracker)</h3>
            <p class="section-desc">Auto-populated when you import the Principal's Results List, or enter student counts directly.</p>
          </div>
          <span class="badge badge-sd1">Measured Top 3: ${m.actualTop3Pct !== null ? m.actualTop3Pct.toFixed(1) + "%" : "—"}</span>
        </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap:10px;">
          ${[6, 5, 4, 3, 2, 1].map(band => `
            <div class="tier-box">
              <label>Band ${band}</label>
              <input type="number" min="0" max="300" data-bind="postHsc.actualBands.band${band}" value="${esc(b["band" + band])}" placeholder="0" />
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Principal's Results List -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Principal's Results List — Course Ranking Among Student Subjects</h3>
            <p class="section-desc">RAP Home Page &rarr; Principal's Results List. Shows how many students had this course as their Best through 7th Best course.</p>
          </div>
        </div>
        <div class="grid-2">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Your Course Was The...</th><th>Number of Students</th></tr></thead>
              <tbody>
                ${[
                  ["rank1", "Best course"],
                  ["rank2", "2nd best course"],
                  ["rank3", "3rd best course"],
                  ["rank4", "4th best course"],
                  ["rank5", "5th best course"],
                  ["rank6", "6th best course"],
                  ["rank7", "7th best course"]
                ].map(([k, lbl]) => `
                  <tr>
                    <td><strong>${lbl}</strong></td>
                    <td style="width:140px;"><input type="number" min="0" max="300" class="table-input" data-bind="postHsc.principalsRanks.${k}" value="${esc(ranks[k])}" placeholder="0" /></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div>
            <div class="chart-box">${renderRanksBarSvg(ranks)}</div>
            <div class="form-group" style="margin-top:12px;">
              <label>Key Question: What conclusions can you draw from this data?</label>
              <select data-bind="postHsc.rankConclusionTag">
                ${renderSelectOptions(DROPDOWN_OPTIONS.rankConclusions, h.rankConclusionTag, "-- Quick-select conclusion --")}
              </select>
              <textarea rows="3" style="margin-top:8px;" data-bind="postHsc.rankConclusionNote" placeholder="Additional cohort patterns or student comparisons...">${esc(h.rankConclusionNote)}</textarea>
            </div>
          </div>
        </div>
      </div>

      <!-- Item Analysis Table -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Item Analysis &amp; Item Analysis Table</h3>
            <p class="section-desc">RAP Home Page &rarr; Course HSC Data &rarr; Item Analysis Table. Items below the state mean are automatically highlighted in red (unselected options with no school count are automatically omitted).</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${(h.itemAnalysis || []).some(r => !hasVal(r.school) || (hasVal(r.schoolCount) && Number(r.schoolCount) <= 0)) ? `
              <button type="button" class="btn btn-sm btn-outline" data-action="clean-unselected-items">Remove Unselected Rows</button>
            ` : ""}
            <button type="button" class="btn btn-sm btn-outline" data-action="add-item">+ Add Question Row</button>
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <datalist id="hscTopicSuggestions">
            ${hscTopicsList.map(t => `<option value="${esc(t)}"></option>`).join("")}
          </datalist>
          <table class="data-table">
            <thead>
              <tr>
                <th>Q</th>
                <th>Marks</th>
                <th>State</th>
                <th>+ or &ndash; State</th>
                <th>West Wallsend</th>
                <th>Course Topic</th>
                <th>Content Focus</th>
                <th></th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
        </div>

        <div class="grid-2">
          <div>
            <div class="field-label">Visual Variance (West Wallsend vs. State Mean)</div>
            <div class="chart-box">${renderItemDivergenceSvg(h.itemAnalysis)}</div>
          </div>
          <div class="form-group">
            <label>Key Question: Areas of strength, improvement, options/electives/texts &amp; program recommendations</label>
            <textarea rows="6" data-bind="postHsc.itemAnalysisConclusion" placeholder="Summarise strengths, below-state questions, text/elective choices, and teaching program adjustments...">${esc(h.itemAnalysisConclusion)}</textarea>
          </div>
        </div>
      </div>

      <!-- Components Report -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Components Report</h3>
            <p class="section-desc">Applies to Drama, English (Advanced &amp; Standard), Industrial Technology, Music 1, Society and Culture, and Visual Arts.</p>
          </div>
          <label style="display:inline-flex; align-items:center; gap:8px; font-weight:700; font-size:0.86rem; cursor:pointer;">
            <input type="checkbox" style="width:auto;" data-bind-bool="postHsc.componentsApplicable" ${h.componentsApplicable ? "checked" : ""} />
            Applicable to ${esc(course.courseName)}
          </label>
        </div>

        ${!h.componentsApplicable ? `<p class="section-desc">Marked <strong>N/A</strong> for ${esc(course.courseName)}. Toggle above if this course includes a RAP Components Report.</p>` : `
          <div style="margin-bottom:10px; text-align:right;">
            <button type="button" class="btn btn-sm btn-outline" data-action="add-comp">+ Add Component</button>
          </div>
          <div class="table-wrap" style="margin-bottom:12px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:52px;">#</th>
                  <th>Assessment Components (Mandatory Only)</th>
                  <th>Syllabus Weighting (%)</th>
                  <th>School Mean / Contribution (%)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>${compRows}</tbody>
            </table>
          </div>
          <div class="form-group">
            <label>Key Question: Component strengths/weaknesses, high vs. low performers &amp; improvement strategies</label>
            <textarea rows="3" data-bind="postHsc.componentsConclusion" placeholder="Comment on consistency across components and strategies for weaker components...">${esc(h.componentsConclusion)}</textarea>
          </div>
        `}
      </div>

      <!-- School Group Statistics & Assessment Program -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">School Group Statistics &amp; School Assessment Program</h3>
            <p class="section-desc">RAP Home Page &rarr; School Group Statistics. Compare school assessment, moderated assessment, and HSC exam performance.</p>
          </div>
          <span class="badge badge-sd1">SD1: Balance Assessment</span>
        </div>
        <div class="grid-4" style="margin-bottom:14px;">
          <div class="tier-box">
            <label>School Assessment Mean / SD</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.1" data-bind="postHsc.groupStats.schoolAssessMean" value="${esc(gs.schoolAssessMean)}" placeholder="Mean" />
              <input type="number" step="0.1" data-bind="postHsc.groupStats.schoolAssessSD" value="${esc(gs.schoolAssessSD)}" placeholder="SD" />
            </div>
          </div>
          <div class="tier-box">
            <label>Moderated Assessment Mean / SD</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.1" data-bind="postHsc.groupStats.modAssessMean" value="${esc(gs.modAssessMean)}" placeholder="Mean" />
              <input type="number" step="0.1" data-bind="postHsc.groupStats.modAssessSD" value="${esc(gs.modAssessSD)}" placeholder="SD" />
            </div>
          </div>
          <div class="tier-box">
            <label>HSC Exam Mean / State Mean</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.1" data-bind="postHsc.groupStats.examMean" value="${esc(gs.examMean)}" placeholder="Exam" />
              <input type="number" step="0.1" data-bind="postHsc.groupStats.stateMean" value="${esc(gs.stateMean)}" placeholder="State" />
            </div>
          </div>
          <div class="tier-box">
            <label>School/State Variance &amp; Z-Score</label>
            <div style="display:flex; gap:6px;">
              <input type="text" data-bind="postHsc.groupStats.variance" value="${esc(gs.variance)}" placeholder="Var (e.g. +1.1)" />
              <input type="text" data-bind="postHsc.groupStats.zScore" value="${esc(gs.zScore)}" placeholder="Z-Score" />
            </div>
          </div>
        </div>
        <div class="form-group">
          <label>Group Statistics Conclusions</label>
          <textarea rows="2" data-bind="postHsc.groupStats.conclusions" placeholder="What conclusions can you draw from school/state variance and z-score?">${esc(gs.conclusions)}</textarea>
        </div>

        <div class="grid-2" style="margin-top:14px;">
          <div class="tier-box">
            <label>Is the school assessment program a good predictor of HSC exam achievement?</label>
            <select data-bind="postHsc.assessmentProgram.goodPredictor">
              ${renderSelectOptions(DROPDOWN_OPTIONS.assessmentPredictor, ap.goodPredictor)}
            </select>
            <input type="text" class="note-input" data-bind="postHsc.assessmentProgram.goodPredictorNote" value="${esc(ap.goodPredictorNote)}" placeholder="Supporting evidence or task misalignment note..." />
          </div>
          <div class="tier-box">
            <label>Are higher in-school assessment marks at a level we're happy with compared to HSC exam marks?</label>
            <select data-bind="postHsc.assessmentProgram.happyWithMarks">
              ${renderSelectOptions(DROPDOWN_OPTIONS.higherSchoolMarksSatisfaction, ap.happyWithMarks)}
            </select>
            <input type="text" class="note-input" data-bind="postHsc.assessmentProgram.happyWithMarksNote" value="${esc(ap.happyWithMarksNote)}" placeholder="Moderation or rigour calibration note..." />
          </div>
        </div>
      </div>

      <!-- What Next? -->
      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">What Next? — Strategic Improvement &amp; Stage 4–6 Alignment</h3>
            <p class="section-desc">Translate HSC RAP insights into next year's faculty actions, Preliminary preparation, and Junior High (Stages 4–5) foundations.</p>
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:16px;">
          <div class="tier-box">
            <span class="tier-badge tier-high">Areas to Maintain</span>
            ${renderTagPickerHtml("postHsc.whatNext.maintained", wn.maintained, DROPDOWN_OPTIONS.whatNextTags, wn.maintainedNote, "What worked well to keep?")}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-mid">Areas for Incremental Improvement</span>
            ${renderTagPickerHtml("postHsc.whatNext.incremental", wn.incremental, DROPDOWN_OPTIONS.whatNextTags, wn.incrementalNote, "Small targeted refinements...")}
          </div>
          <div class="tier-box">
            <span class="tier-badge tier-low">Areas for Significant Improvement</span>
            ${renderTagPickerHtml("postHsc.whatNext.significant", wn.significant, DROPDOWN_OPTIONS.whatNextTags, wn.significantNote, "Major shifts needed...")}
          </div>
        </div>

        <div style="margin-bottom:10px;">
          <div class="field-label">Top 2–3 Priorities: Upskilling Stages 4 &amp; 5 to Prepare Students for HSC Success</div>
          <p class="section-desc" style="margin-top:0;">Select the key Stage 4–5 curriculum, literacy, TEEEC writing, and assessment skills needed to prepare junior students for senior success.</p>
        </div>
        <div class="grid-3" style="margin-bottom:16px;">
          ${[1, 2, 3].map(n => `
            <div class="tier-box">
              <div class="form-group">
                <label>Stage 4–5 Upskilling Priority ${n}</label>
                <select data-bind="postHsc.whatNext.priority${n}">
                  ${renderSelectOptions(DROPDOWN_OPTIONS.postHscStage45Priorities, wn["priority" + n], `-- Select Stage 4–5 Priority ${n} --`)}
                </select>
              </div>
              <input type="text" data-bind="postHsc.whatNext.priority${n}Note" value="${esc(wn["priority" + n + "Note"])}" placeholder="Stage 4/5 year group, unit, or owner..." />
            </div>
          `).join("")}
        </div>

        <div class="grid-2">
          <div class="tier-box">
            <label>Considerations for Preliminary (Year 11) to Better Prepare Students for HSC</label>
            ${renderTagPickerHtml("postHsc.whatNext.prelimConsiderations", wn.prelimConsiderations, [...DROPDOWN_OPTIONS.whatNextTags, ...topics], wn.prelimNote, "Preliminary scope, sequence, or assessment adjustments...")}
          </div>
          <div class="tier-box">
            <label>Considerations for Junior High School (Stages 4–5) to Prepare for Senior Studies</label>
            ${renderTagPickerHtml("postHsc.whatNext.juniorConsiderations", wn.juniorConsiderations, DROPDOWN_OPTIONS.whatNextTags, wn.juniorNote, "Stage 4–5 literacy, numeracy, or skill foundations...")}
          </div>
        </div>
      </div>
    `;
  }


  // ==================== WHOLE-SCHOOL ASSESSMENT TEAM HUB ====================
  function renderSchoolHub() {
    const courses = state.courses;
    const metricsList = courses.map(c => ({ course: c, m: calcCourseMetrics(c) }));

    const withPred = metricsList.filter(x => x.m.predTop3Pct !== null);
    const withActual = metricsList.filter(x => x.m.actualTop3Pct !== null);
    const avgPred = withPred.length ? (withPred.reduce((s, x) => s + x.m.predTop3Pct, 0) / withPred.length) : null;
    const avgActual = withActual.length ? (withActual.reduce((s, x) => s + x.m.actualTop3Pct, 0) / withActual.length) : null;
    const meetingTarget = metricsList.filter(x => x.m.actualTop3Pct !== null && x.m.target !== null && x.m.actualTop3Pct >= x.m.target).length;

    // Tally recurring priorities across all courses
    const priorityCounts = new Map();
    for (const c of courses) {
      [c.postPrelim.priority1, c.postPrelim.priority2, c.postPrelim.priority3,
       c.postTrial.priority1, c.postTrial.priority2, c.postTrial.priority3,
       c.postHsc.whatNext.priority1, c.postHsc.whatNext.priority2, c.postHsc.whatNext.priority3]
        .filter(hasVal)
        .forEach(p => priorityCounts.set(p, (priorityCounts.get(p) || 0) + 1));
    }
    const topThemes = Array.from(priorityCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);

    // Build SVG grouped comparison chart across courses
    const svgW = Math.max(540, courses.length * 110 + 70);
    const svgH = 220;
    const padL = 44, padB = 42, padT = 20, chartH = svgH - padB - padT;
    let schoolChartSvg = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" style="max-width:${svgW}px; height:auto;">`;
    [0, 25, 50, 75, 100].forEach(p => {
      const y = padT + chartH - (p / 100) * chartH;
      schoolChartSvg += `<line x1="${padL}" y1="${y}" x2="${svgW - 10}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />`;
      schoolChartSvg += `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${p}%</text>`;
    });
    const groupW = (svgW - padL - 20) / Math.max(1, courses.length);
    metricsList.forEach(({ course, m }, i) => {
      const gx = padL + i * groupW + 14;
      const bw = Math.min(22, (groupW - 24) / 3);
      const series = [
        { val: m.baseline, fill: "#94a3b8" },
        { val: m.predTop3Pct, fill: "#3b9ae1" },
        { val: m.actualTop3Pct, fill: "#002b5c" }
      ];
      series.forEach((s, j) => {
        if (s.val !== null) {
          const bh = (Math.max(0, Math.min(100, s.val)) / 100) * chartH;
          const y = padT + chartH - bh;
          schoolChartSvg += `<rect x="${gx + j * (bw + 3)}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${s.fill}" />`;
        }
      });
      const label = course.courseName.length > 14 ? course.courseName.slice(0, 13) + "…" : course.courseName;
      schoolChartSvg += `<text x="${gx + bw * 1.5}" y="${svgH - 20}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#002b5c">${esc(label)}</text>`;
      schoolChartSvg += `<text x="${gx + bw * 1.5}" y="${svgH - 7}" text-anchor="middle" font-size="9.5" fill="#64748b">HSC ${esc(course.hscYear)}</text>`;
    });
    schoolChartSvg += `</svg>`;

    return `
      <div class="callout" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <strong>Assessment Team Whole-School Hub:</strong> Brings together every course loaded in this browser.
          Teachers can click <em>Save / Submit Course File</em> in their Course Workspace and upload their file to Teams, and the Assessment Team can click <em>Combine Teacher Course Files</em> to view all courses together.
        </div>
        <label class="btn btn-primary file-btn">
          Combine Teacher Course Files
          <input type="file" id="hubImportJson" accept=".json" multiple hidden />
        </label>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card kpi-navy">
          <div class="kpi-label">Stage 6 Courses Tracked</div>
          <div class="kpi-value">${courses.length}</div>
          <div class="kpi-sub">Across ${new Set(courses.map(c => c.faculty)).size} faculty area(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg Predicted Top 3 Bands</div>
          <div class="kpi-value">${avgPred !== null ? avgPred.toFixed(1) + "%" : "—"}</div>
          <div class="kpi-sub">${withPred.length} of ${courses.length} courses with Y11 predictions</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg Measured HSC Top 3 Bands</div>
          <div class="kpi-value">${avgActual !== null ? avgActual.toFixed(1) + "%" : "Pending"}</div>
          <div class="kpi-sub">${withActual.length} of ${courses.length} courses with HSC RAP bands</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Courses Meeting SD1 Target</div>
          <div class="kpi-value">${meetingTarget} / ${withActual.length || courses.length}</div>
          <div class="kpi-sub">Based on entered SD1 Top 3 Bands target</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="section-card">
          <div class="section-header">
            <div>
              <h3 class="section-title">Top 3 Bands Comparison Across Courses</h3>
              <p class="section-desc">2022–23 Baseline vs. Year 11 Predicted vs. HSC Measured Top 3 Bands (%).</p>
            </div>
          </div>
          <div class="chart-box">${schoolChartSvg}</div>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:#94a3b8;"></span>2022–23 Baseline</span>
            <span><span class="legend-dot" style="background:#3b9ae1;"></span>Y11 Predicted</span>
            <span><span class="legend-dot" style="background:#002b5c;"></span>HSC Measured</span>
          </div>
        </div>

        <div class="section-card">
          <div class="section-header">
            <div>
              <h3 class="section-title">Top Whole-School Priority Themes</h3>
              <p class="section-desc">Most frequently selected priorities across courses (informs school-wide PL &amp; SD1 support).</p>
            </div>
          </div>
          ${topThemes.length === 0 ? `<p class="section-desc">No priorities selected yet.</p>` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Priority Strategy</th><th style="width:90px;">Selections</th></tr></thead>
                <tbody>
                  ${topThemes.map(([name, count]) => `<tr><td>${esc(name)}</td><td><strong>${count}</strong></td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">All Courses — Checkpoint Completion &amp; Growth Matrix</h3>
            <p class="section-desc">Click Open to jump directly into a course's workspace.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Teacher</th>
                <th>HSC</th>
                <th>Baseline</th>
                <th>Y11 Pred</th>
                <th>HSC Actual</th>
                <th>Y11 Check-in</th>
                <th>Post-Prelim</th>
                <th>Post-Trial</th>
                <th>Post-HSC RAP</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${metricsList.map(({ course, m }) => {
                const s1 = getTabStatus(course, "y11-checkin");
                const s3 = getTabStatus(course, "post-prelim");
                const s5 = getTabStatus(course, "post-trial");
                const s6 = getTabStatus(course, "post-hsc");
                return `
                  <tr>
                    <td><strong>${esc(course.courseName)}</strong></td>
                    <td>${esc(course.teacher || "—")}</td>
                    <td>${esc(course.hscYear)}</td>
                    <td>${m.baseline !== null ? m.baseline + "%" : "—"}</td>
                    <td>${m.predTop3Pct !== null ? m.predTop3Pct.toFixed(1) + "%" : "—"}</td>
                    <td><strong>${m.actualTop3Pct !== null ? m.actualTop3Pct.toFixed(1) + "%" : "—"}</strong></td>
                    <td><span class="badge badge-${s1.code}">${esc(s1.label)}</span></td>
                    <td><span class="badge badge-${s3.code}">${esc(s3.label)}</span></td>
                    <td><span class="badge badge-${s5.code}">${esc(s5.label)}</span></td>
                    <td><span class="badge badge-${s6.code}">${esc(s6.label)}</span></td>
                    <td><button type="button" class="btn btn-sm btn-primary" data-open-course="${esc(course.id)}">Open</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== TEACHER QUICK START GUIDE ====================
  function renderGuideView() {
    return `
      <div class="section-card" style="background:linear-gradient(135deg, var(--navy) 0%, var(--navy-soft) 100%); color:#fff; border-color:var(--navy);">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;">
          <div>
            <h2 style="margin:0 0 6px; font-size:1.3rem;">How to Use This Dashboard (1-Minute Teacher Guide)</h2>
            <p style="margin:0; color:#d6ecff; font-size:0.92rem;">
              Track predicted and measured Stage 6 performance to support Strategic Direction 1 (lifting Top 3 HSC Bands vs. 2022–2023).
            </p>
          </div>
          <button type="button" class="btn" style="background:#fff; color:var(--navy);" data-open-course-view="true">&larr; Back to Course Workspace</button>
        </div>
      </div>

      <div class="guide-steps-grid">
        <div class="guide-step-card">
          <div class="guide-step-num">1</div>
          <div>
            <h3>Choose or Add Your Course</h3>
            <ul>
              <li>Select your subject in <strong>Active Course</strong>, or click <strong>+ New Course</strong> to create one.</li>
              <li>Fill in your <strong>Teacher name</strong>, <strong>HSC Year</strong>, <strong>Cohort Size</strong>, and your <strong>2022–23 Top 3 Bands Baseline</strong> &amp; <strong>SD1 Target</strong>.</li>
            </ul>
          </div>
        </div>

        <div class="guide-step-card">
          <div class="guide-step-num">2</div>
          <div>
            <h3>Complete Each Checkpoint Tab</h3>
            <ul>
              <li>Click each stage tab as you reach it across Year 11 and Year 12 (<em>1. Y11 Check-in</em> through <em>6. Post-HSC</em>).</li>
              <li>Use the <strong>dropdowns</strong> to add common strengths, weaknesses, topics, and priorities quickly (or type your own and press <strong>Enter</strong>).</li>
              <li>When you finish a tab, tick <strong>Mark checkpoint as Complete</strong> at the top. Optional pre-exam tabs can be ticked <strong>N/A</strong> if skipped.</li>
            </ul>
          </div>
        </div>

        <div class="guide-step-card">
          <div class="guide-step-num">3</div>
          <div>
            <h3>Auto-Load HSC RAP Data (No Manual Typing)</h3>
            <ul>
              <li>After HSC results release, click the blue <strong>Upload / Paste HSC RAP</strong> button.</li>
              <li>Upload your file from NESA Schools Online—or simply copy &amp; paste the table straight from Schools Online or Excel.</li>
              <li>Click <strong>Preview Parsed Data</strong> &rarr; <strong>Apply to Course</strong> to auto-fill Item Analysis, Rankings, and Statistics.</li>
            </ul>
          </div>
        </div>

        <div class="guide-step-card highlight">
          <div class="guide-step-num">4</div>
          <div>
            <h3>Save &amp; Submit Your File to Teams (Important!)</h3>
            <ul>
              <li><strong>Why this step matters:</strong> Your work saves automatically on <em>your</em> computer as you type, so other staff cannot see it until you submit your file.</li>
              <li>Click <strong>Save / Submit Course File</strong> in the toolbar—this downloads one small file (ending in <code>.json</code>, e.g. <code>WWHS_SD1_Society_and_Culture.json</code>).</li>
              <li>Upload that file to <strong>Microsoft Teams &rarr; WWHS Assessment Team &rarr; Shared &rarr; Stage 6 Submissions</strong>.</li>
              <li><em>Switching computers?</em> Click <strong>Load / Combine Course Files</strong> and pick your saved file to keep editing where you left off.</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <div>
            <h3 class="section-title">For the Assessment Team: Combining All Teachers' Courses</h3>
            <p class="section-desc">How to view every course together in the whole-school SD1 overview.</p>
          </div>
          <button type="button" class="btn btn-outline" data-open-school-view="true">Open Assessment Team Hub</button>
        </div>
        <ol style="margin:0; padding-left:20px; font-size:0.9rem;">
          <li style="margin-bottom:6px;">Download the teachers' saved course files from <strong>Teams &rarr; Shared &rarr; Stage 6 Submissions</strong> onto your computer.</li>
          <li style="margin-bottom:6px;">Open <strong>Assessment Team Hub</strong> (top-right) and click <strong>Combine Teacher Course Files</strong>.</li>
          <li style="margin-bottom:6px;">Highlight <strong>all</strong> teachers' saved files at once and click <strong>Open</strong>—every course will appear together with school-wide Top 3 Band growth and shared priority themes.</li>
          <li>Need a document copy of any course? Open that course and click <strong>Print / Save PDF</strong>.</li>
        </ol>
      </div>
    `;
  }

  // ==================== MASTER RENDER ====================
  function renderCourseSelectors() {
    const courseSel = document.getElementById("courseSelector");
    if (courseSel) {
      courseSel.innerHTML = state.courses.map(c => {
        const label = `${c.courseName} (${c.hscYear})${c.teacher ? " — " + c.teacher : ""}`;
        return `<option value="${esc(c.id)}" ${c.id === state.activeCourseId ? "selected" : ""}>${esc(label)}</option>`;
      }).join("");
    }

    const catalogNames = COURSES_CATALOG.map(c => c.name);
    const course = getActiveCourse();
    const metaCourseSel = document.getElementById("metaCourseName");
    if (metaCourseSel && course) {
      metaCourseSel.innerHTML = renderSelectOptions(catalogNames, course.courseName, "-- Select Course --");
    }

    const newCourseSel = document.getElementById("newCourseSelect");
    if (newCourseSel) {
      newCourseSel.innerHTML = catalogNames.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("") +
        `<option value="__custom__">Other / Custom Stage 6 Course...</option>`;
    }
  }

  function renderMetaFields(course) {
    if (!course) return;
    document.getElementById("metaTeacher").value = course.teacher || "";
    document.getElementById("metaHscYear").value = course.hscYear || "2026";
    document.getElementById("metaCohortSize").value = course.cohortSize || "";
    document.getElementById("metaBaselineTop3").value = course.baselineTop3Pct || "";
    document.getElementById("metaTargetTop3").value = course.targetTop3Pct || "";

    // Render 5 SD1 Criteria Strip
    const strip = document.getElementById("sd1CriteriaStrip");
    strip.innerHTML = SD1_CRITERIA.map(crit => {
      const linkedStatuses = crit.linkedTabs
        .filter(t => t !== "overview")
        .map(t => getTabStatus(course, t).code);
      const doneCount = linkedStatuses.filter(s => s === "complete").length;
      return `
        <div class="sd1-criterion-card" data-jump-tab="${crit.linkedTabs[0]}" title="${esc(crit.description)}">
          <div class="sd1-num">${crit.number}</div>
          <div>
            <div class="sd1-crit-title">${esc(crit.title)}</div>
            <div class="sd1-crit-status">${doneCount}/${linkedStatuses.length} checkpoints complete</div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderTabs(course) {
    const tabDefs = [
      { id: "overview", label: "Overview & SD1 Growth", sub: "Predicted vs. Measured" },
      { id: "y11-checkin", label: "1. Y11 Check-in", sub: "HSC Predictions" },
      { id: "pre-prelim", label: "2. Pre-Y11 Exam", sub: "Optional Expectations" },
      { id: "post-prelim", label: "3. Post-Y11 Exam", sub: "Reflection & Priorities" },
      { id: "pre-trial", label: "4. Pre-Trial Exam", sub: "Optional Expectations" },
      { id: "post-trial", label: "5. Post-Trial Exam", sub: "Analysis & Priorities" },
      { id: "post-hsc", label: "6. Post-HSC (RAP)", sub: "Results & What Next" }
    ];

    const nav = document.getElementById("stageTabs");
    nav.innerHTML = tabDefs.map(t => {
      const st = getTabStatus(course, t.id);
      const isActive = state.activeTab === t.id;
      return `
        <button type="button" class="stage-tab ${isActive ? "active" : ""}" data-tab="${t.id}" role="tab" aria-selected="${isActive}">
          <div class="stage-tab-top">
            <span class="stage-tab-label">${esc(t.label)}</span>
            <span class="badge badge-${st.code}">${esc(st.label)}</span>
          </div>
          <span class="stage-tab-sub">${esc(t.sub)}</span>
        </button>
      `;
    }).join("");
  }

  function renderActiveTabContent(course) {
    const host = document.getElementById("tabContentHost");
    if (!course) {
      host.innerHTML = `<div class="section-card"><p>No course selected. Click <strong>+ New Course</strong> to begin.</p></div>`;
      return;
    }

    switch (state.activeTab) {
      case "overview": host.innerHTML = renderOverviewTab(course); break;
      case "y11-checkin": host.innerHTML = renderY11CheckinTab(course); break;
      case "pre-prelim": host.innerHTML = renderPreExamTab(course, "prelim"); break;
      case "post-prelim": host.innerHTML = renderPostExamTab(course, "prelim"); break;
      case "pre-trial": host.innerHTML = renderPreExamTab(course, "trial"); break;
      case "post-trial": host.innerHTML = renderPostExamTab(course, "trial"); break;
      case "post-hsc": host.innerHTML = renderPostHscTab(course); break;
      default: host.innerHTML = renderOverviewTab(course);
    }
  }

  function renderApp() {
    const courseView = document.getElementById("courseWorkspaceView");
    const schoolView = document.getElementById("schoolHubView");
    const guideView = document.getElementById("guideView");
    document.getElementById("btnViewCourse").classList.toggle("active", state.scope === "course");
    document.getElementById("btnViewSchool").classList.toggle("active", state.scope === "school");
    const guideBtn = document.getElementById("btnViewGuide");
    if (guideBtn) guideBtn.classList.toggle("active", state.scope === "guide");

    if (state.scope === "guide") {
      courseView.classList.add("hidden");
      schoolView.classList.add("hidden");
      if (guideView) guideView.classList.remove("hidden");
      const guideHost = document.getElementById("guideHost");
      if (guideHost) guideHost.innerHTML = renderGuideView();
      return;
    }

    if (guideView) guideView.classList.add("hidden");

    if (state.scope === "school") {
      courseView.classList.add("hidden");
      schoolView.classList.remove("hidden");
      document.getElementById("schoolHubHost").innerHTML = renderSchoolHub();
      return;
    }

    schoolView.classList.add("hidden");
    courseView.classList.remove("hidden");
    renderCourseSelectors();
    const course = getActiveCourse();
    if (course) {
      renderMetaFields(course);
      renderTabs(course);
      renderActiveTabContent(course);
    }
  }

  // ==================== DEEP PATH BINDING ====================
  function resolveTagArray(course, path) {
    // Handles both "y11Checkin.strengths.Higher" -> y11Checkin.strengthsHigher
    // and direct array paths like "prePrelim.wellPreparedTopics"
    const parts = path.split(".");
    const last = parts[parts.length - 1];
    if (last === "Higher" || last === "Middle" || last === "Lower") {
      const sec = course[parts[0]];
      const prop = parts[1] + last;
      return { obj: sec, prop };
    }
    let obj = course;
    for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    return { obj, prop: last };
  }

  function setByBindPath(course, bindPath, value) {
    const parts = bindPath.split(".");
    // Check tiered note pattern e.g. "y11Checkin.strengths.HigherNote"
    const last = parts[parts.length - 1];
    if (/^(Higher|Middle|Lower)Note$/.test(last)) {
      const obj = course[parts[0]];
      obj[parts[1] + last] = value;
      return;
    }
    // Check tag-picker note pattern e.g. "prePrelim.wellPreparedTopicsNote" -> wellPreparedNote
    if (last === "wellPreparedTopicsNote") { course[parts[0]].wellPreparedNote = value; return; }
    if (last === "notWellPreparedTopicsNote") { course[parts[0]].notWellPreparedNote = value; return; }
    if (last === "highContentAreasNote") { course[parts[0]].highContentNote = value; return; }
    if (last === "expectedContentAreasNote") { course[parts[0]].expectedContentNote = value; return; }
    if (last === "lowContentAreasNote") { course[parts[0]].lowContentNote = value; return; }
    if (last === "prelimConsiderationsNote") { course.postHsc.whatNext.prelimNote = value; return; }
    if (last === "juniorConsiderationsNote") { course.postHsc.whatNext.juniorNote = value; return; }

    if (parts[0] === "completedTabs") {
      course.completedTabs = course.completedTabs || {};
      course.completedTabs[parts[1]] = value;
      return;
    }

    let obj = course;
    for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    obj[last] = value;
  }

  // ==================== EVENT HANDLERS ====================
  function bindEvents() {
    // Scope switcher
    document.getElementById("btnViewCourse").addEventListener("click", () => {
      state.scope = "course";
      renderApp();
    });
    document.getElementById("btnViewSchool").addEventListener("click", () => {
      state.scope = "school";
      renderApp();
    });
    const guideBtn = document.getElementById("btnViewGuide");
    if (guideBtn) {
      guideBtn.addEventListener("click", () => {
        state.scope = "guide";
        renderApp();
      });
    }
    const guideHost = document.getElementById("guideHost");
    if (guideHost) {
      guideHost.addEventListener("click", e => {
        if (e.target.closest("[data-open-course-view]")) {
          state.scope = "course";
          renderApp();
        } else if (e.target.closest("[data-open-school-view]")) {
          state.scope = "school";
          renderApp();
        }
      });
    }

    // Course selector
    document.getElementById("courseSelector").addEventListener("change", e => {
      state.activeCourseId = e.target.value;
      saveState(true);
      renderApp();
    });

    // Meta fields
    document.getElementById("metaCourseName").addEventListener("change", e => {
      const course = getActiveCourse();
      if (!course) return;
      course.courseName = e.target.value;
      const cat = COURSES_CATALOG.find(c => c.name === course.courseName);
      if (cat) {
        course.faculty = cat.faculty;
        course.postHsc.componentsApplicable = cat.hasComponentsReport;
      }
      saveState();
      renderApp();
    });

    const metaInputs = [
      ["metaTeacher", "teacher"],
      ["metaHscYear", "hscYear"],
      ["metaCohortSize", "cohortSize"],
      ["metaBaselineTop3", "baselineTop3Pct"],
      ["metaTargetTop3", "targetTop3Pct"]
    ];
    metaInputs.forEach(([elId, prop]) => {
      const el = document.getElementById(elId);
      el.addEventListener("input", () => {
        const course = getActiveCourse();
        if (!course) return;
        course[prop] = el.value;
        saveState();
        if (elId === "metaCohortSize" || elId === "metaBaselineTop3" || elId === "metaTargetTop3") {
          renderTabs(course);
        }
      });
      el.addEventListener("change", () => {
        const course = getActiveCourse();
        if (!course) return;
        course[prop] = el.value;
        saveState();
        renderCourseSelectors();
        renderMetaFields(course);
      });
    });

    // Stage tab clicks & SD1 criterion jump
    document.getElementById("stageTabs").addEventListener("click", e => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      saveState(true);
      const course = getActiveCourse();
      renderTabs(course);
      renderActiveTabContent(course);
    });

    document.getElementById("courseWorkspaceView").addEventListener("click", e => {
      if (e.target.closest("[data-open-guide]")) {
        state.scope = "guide";
        renderApp();
        return;
      }
      const jump = e.target.closest("[data-jump-tab]");
      if (jump) {
        state.activeTab = jump.dataset.jumpTab;
        saveState(true);
        const course = getActiveCourse();
        renderTabs(course);
        renderActiveTabContent(course);
        return;
      }

      const course = getActiveCourse();
      if (!course) return;

      const actEl = e.target.closest("[data-action]");
      if (!actEl) return;
      const action = actEl.dataset.action;

      if (action === "open-rap-modal") {
        openRapModal();
      } else if (action === "remove-tag") {
        const { obj, prop } = resolveTagArray(course, actEl.dataset.path);
        obj[prop].splice(Number(actEl.dataset.index), 1);
        saveState();
        renderTabs(course);
        renderMetaFields(course);
        renderActiveTabContent(course);
      } else if (action === "add-trend") {
        course[actEl.dataset.base].questionTypeTrends.push({ type: "", status: "", note: "" });
        saveState();
        renderActiveTabContent(course);
      } else if (action === "remove-trend") {
        course[actEl.dataset.base].questionTypeTrends.splice(Number(actEl.dataset.index), 1);
        saveState();
        renderActiveTabContent(course);
      } else if (action === "add-item") {
        course.postHsc.itemAnalysis.push({ q: "", marks: "", state: "", school: "", content: "", outcomes: "" });
        saveState();
        renderActiveTabContent(course);
      } else if (action === "clean-unselected-items") {
        course.postHsc.itemAnalysis = (course.postHsc.itemAnalysis || []).filter(r =>
          hasVal(r.school) && (!hasVal(r.schoolCount) || Number(r.schoolCount) > 0)
        );
        saveState(true);
        renderActiveTabContent(course);
      } else if (action === "remove-item") {
        course.postHsc.itemAnalysis.splice(Number(actEl.dataset.index), 1);
        saveState();
        renderActiveTabContent(course);
      } else if (action === "add-comp") {
        course.postHsc.components.push({ name: "", weighting: "", schoolMean: "" });
        saveState();
        renderActiveTabContent(course);
      } else if (action === "remove-comp") {
        course.postHsc.components.splice(Number(actEl.dataset.index), 1);
        saveState();
        renderActiveTabContent(course);
      }
    });

    // Dynamic form input handling inside tabContentHost (preserving focus during typing!)
    const tabHost = document.getElementById("tabContentHost");
    tabHost.addEventListener("input", e => {
      const course = getActiveCourse();
      if (!course) return;
      const el = e.target;

      if (el.dataset.bind) {
        setByBindPath(course, el.dataset.bind, el.value);
        // Auto-calc School/State variance when examMean & stateMean edited
        if (el.dataset.bind === "postHsc.groupStats.examMean" || el.dataset.bind === "postHsc.groupStats.stateMean") {
          const gs = course.postHsc.groupStats;
          if (hasVal(gs.examMean) && hasVal(gs.stateMean)) {
            const diff = Number(gs.examMean) - Number(gs.stateMean);
            gs.variance = (diff >= 0 ? "+" : "") + diff.toFixed(2).replace(/\.00$/, "");
          }
        }
        saveState();
      } else if (el.dataset.itemField) {
        const idx = Number(el.dataset.index);
        const field = el.dataset.itemField;
        course.postHsc.itemAnalysis[idx][field] = el.value;
        // Live update diff pill without full re-render so typing remains smooth
        if (field === "state" || field === "school") {
          const tr = el.closest("tr");
          const row = course.postHsc.itemAnalysis[idx];
          const pill = tr.querySelector(".diff-pill");
          const hasBoth = hasVal(row.state) && hasVal(row.school);
          tr.classList.remove("row-below-state", "row-above-state");
          if (hasBoth) {
            const diff = Number(row.school) - Number(row.state);
            tr.classList.add(diff < 0 ? "row-below-state" : "row-above-state");
            pill.className = "diff-pill " + (diff < 0 ? "diff-neg" : "diff-pos");
            pill.textContent = (diff >= 0 ? "+" : "") + diff.toFixed(2);
          } else {
            pill.className = "diff-pill diff-neutral";
            pill.textContent = "—";
          }
        }
        saveState();
      } else if (el.dataset.compField) {
        course.postHsc.components[Number(el.dataset.index)][el.dataset.compField] = el.value;
        saveState();
      } else if (el.dataset.trendField) {
        course[el.dataset.trendBase].questionTypeTrends[Number(el.dataset.index)][el.dataset.trendField] = el.value;
        saveState();
      }
    });

    tabHost.addEventListener("change", e => {
      const course = getActiveCourse();
      if (!course) return;
      const el = e.target;

      if (el.dataset.bindBool) {
        setByBindPath(course, el.dataset.bindBool, el.checked);
        saveState();
        renderTabs(course);
        renderMetaFields(course);
        renderActiveTabContent(course);
        return;
      }

      if (el.dataset.action === "add-tag-select" && el.value) {
        const { obj, prop } = resolveTagArray(course, el.dataset.path);
        if (!obj[prop].includes(el.value)) obj[prop].push(el.value);
        saveState();
        renderTabs(course);
        renderMetaFields(course);
        renderActiveTabContent(course);
        return;
      }

      if (el.dataset.bind || el.dataset.trendField || el.dataset.itemField) {
        saveState();
        renderTabs(course);
        renderMetaFields(course);
        if (el.dataset.bind && (el.dataset.bind.startsWith("y11Checkin.band") || el.dataset.bind.startsWith("postHsc.actualBands") || el.dataset.bind.startsWith("postHsc.principalsRanks"))) {
          renderActiveTabContent(course);
        } else if (el.dataset.itemField === "state" || el.dataset.itemField === "school") {
          renderActiveTabContent(course);
        }
      }
    });

    tabHost.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target.dataset.action === "add-tag-custom") {
        e.preventDefault();
        const val = e.target.value.trim();
        if (!val) return;
        const course = getActiveCourse();
        const { obj, prop } = resolveTagArray(course, e.target.dataset.path);
        if (!obj[prop].includes(val)) obj[prop].push(val);
        saveState();
        renderTabs(course);
        renderMetaFields(course);
        renderActiveTabContent(course);
      }
    });

    // School Hub open course + merge JSON
    document.getElementById("schoolHubHost").addEventListener("click", e => {
      const btn = e.target.closest("[data-open-course]");
      if (btn) {
        state.activeCourseId = btn.dataset.openCourse;
        state.scope = "course";
        state.activeTab = "overview";
        saveState(true);
        renderApp();
      }
    });

    document.getElementById("schoolHubHost").addEventListener("change", e => {
      if (e.target.id === "hubImportJson" && e.target.files && e.target.files.length > 0) {
        importJsonFiles(e.target.files);
        e.target.value = "";
      }
    });

    // Toolbar buttons
    document.getElementById("btnNewCourse").addEventListener("click", () => {
      const teacherInput = document.getElementById("newCourseTeacher");
      if (teacherInput && !teacherInput.value && currentSpUser && currentSpUser.name) {
        teacherInput.value = currentSpUser.name;
      }
      document.getElementById("newCourseModalBackdrop").classList.remove("hidden");
    });

    document.getElementById("btnDuplicateCourse").addEventListener("click", () => {
      const cur = getActiveCourse();
      if (!cur) return;
      const clone = JSON.parse(JSON.stringify(cur));
      delete clone._spItemId;
      clone.id = "course_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      clone.teacher = cur.teacher ? cur.teacher + " (Copy)" : "Copy";
      state.courses.push(clone);
      state.activeCourseId = clone.id;
      saveState(true);
      renderApp();
    });

    document.getElementById("btnDeleteCourse").addEventListener("click", () => {
      if (state.courses.length <= 1) {
        alert("At least one course must remain in the dashboard. Create a new course first before deleting this one.");
        return;
      }
      const cur = getActiveCourse();
      if (!cur) return;
      if (!confirm(`Delete "${cur.courseName} (${cur.hscYear})"? This cannot be undone.`)) return;
      if (SP_SYNC && spConfig.mode !== "local") {
        SP_SYNC.deleteCourse(spConfig, cur).catch(err => console.warn("Remote delete failed:", err));
      }
      state.courses = state.courses.filter(c => c.id !== cur.id);
      state.activeCourseId = state.courses[0].id;
      saveState(true);
      renderApp();
    });

    document.getElementById("btnExportJson").addEventListener("click", () => {
      const cur = getActiveCourse();
      const slug = cur
        ? `${cur.courseName}_${cur.hscYear}_${cur.teacher || "Course"}`.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "")
        : "All_Courses";
      const payload = {
        exportedAt: new Date().toISOString(),
        school: "West Wallsend High School",
        courses: state.courses
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `WWHS_SD1_${slug}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("inputImportJson").addEventListener("change", e => {
      if (e.target.files && e.target.files.length > 0) {
        importJsonFiles(e.target.files);
        e.target.value = "";
      }
    });

    document.getElementById("btnPrintReport").addEventListener("click", () => {
      const course = getActiveCourse();
      if (!course) return;
      buildPrintReport(course);
      window.print();
    });

    // New Course Modal
    document.getElementById("newCourseSelect").addEventListener("change", e => {
      document.getElementById("customCourseNameGroup").classList.toggle("hidden", e.target.value !== "__custom__");
    });

    const closeNewCourse = () => document.getElementById("newCourseModalBackdrop").classList.add("hidden");
    document.getElementById("btnCloseNewCourseModal").addEventListener("click", closeNewCourse);
    document.getElementById("btnCancelNewCourse").addEventListener("click", closeNewCourse);

    document.getElementById("btnConfirmNewCourse").addEventListener("click", () => {
      const sel = document.getElementById("newCourseSelect").value;
      const customName = document.getElementById("newCustomCourseName").value.trim();
      const courseName = sel === "__custom__" ? (customName || "Custom Stage 6 Course") : sel;
      const teacher = document.getElementById("newCourseTeacher").value.trim();
      const hscYear = document.getElementById("newCourseYear").value;
      const cohortSize = document.getElementById("newCourseCohort").value;

      const created = createBlankCourse({ courseName, teacher, hscYear, cohortSize });
      state.courses.push(created);
      state.activeCourseId = created.id;
      state.activeTab = "y11-checkin";
      closeNewCourse();
      saveState(true);
      renderApp();
    });

    // RAP Modal Events
    document.getElementById("btnOpenRapModal").addEventListener("click", openRapModal);
    document.getElementById("btnCloseRapModal").addEventListener("click", closeRapModal);

    document.getElementById("rapFileInput").addEventListener("change", async e => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const course = getActiveCourse();
      if (!course) return;
      const forceType = document.getElementById("rapReportTypeSelect").value;

      if (files.length === 1) {
        const text = await files[0].text();
        document.getElementById("rapPasteArea").value = text;
        previewRapImport();
        return;
      }

      // Multi-file RAP import: parse every selected file independently
      const results = [];
      for (const f of files) {
        const text = await f.text();
        const res = parseRapInput(text, { forceType: "auto", courseName: course.courseName });
        res.fileName = f.name;
        results.push(res);
      }
      pendingRapParsed = results;
      renderRapPreviewList(results, course);
    });

    document.querySelectorAll("[data-sample-rap]").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sampleRap;
        document.getElementById("rapPasteArea").value = SAMPLE_RAP_CSV[key] || "";
        document.getElementById("rapReportTypeSelect").value = key;
        previewRapImport();
      });
    });

    document.getElementById("btnParseRapPreview").addEventListener("click", previewRapImport);
    document.getElementById("btnApplyRapData").addEventListener("click", applyRapImport);

    // SharePoint / Microsoft 365 Sync Modal Events
    const toggleSpFieldGroups = () => {
      const m = document.getElementById("spModeSelect").value;
      document.getElementById("spDirectFields").classList.toggle("hidden", m !== "sharepoint");
      document.getElementById("spFlowFields").classList.toggle("hidden", m !== "powerautomate");
    };
    const readSpModalToConfig = () => ({
      mode: document.getElementById("spModeSelect").value,
      siteUrl: document.getElementById("spSiteUrl").value.trim(),
      listName: document.getElementById("spListName").value.trim() || "Stage6_SD1_Courses",
      flowLoadUrl: document.getElementById("spFlowLoadUrl").value.trim(),
      flowSaveUrl: document.getElementById("spFlowSaveUrl").value.trim(),
      flowDeleteUrl: document.getElementById("spFlowDeleteUrl").value.trim()
    });
    const showSpStatus = (msg, isError = false) => {
      const box = document.getElementById("spStatusBox");
      box.className = isError ? "rap-preview error" : "rap-preview";
      box.classList.remove("hidden");
      box.textContent = msg;
    };

    document.getElementById("btnSpSyncModal").addEventListener("click", () => {
      document.getElementById("spModeSelect").value = spConfig.mode || "local";
      document.getElementById("spSiteUrl").value = spConfig.siteUrl || (SP_SYNC ? SP_SYNC.detectSharePointSiteUrl() : "");
      document.getElementById("spListName").value = spConfig.listName || "Stage6_SD1_Courses";
      document.getElementById("spFlowLoadUrl").value = spConfig.flowLoadUrl || "";
      document.getElementById("spFlowSaveUrl").value = spConfig.flowSaveUrl || "";
      document.getElementById("spFlowDeleteUrl").value = spConfig.flowDeleteUrl || "";
      document.getElementById("spStatusBox").classList.add("hidden");
      toggleSpFieldGroups();
      document.getElementById("spModalBackdrop").classList.remove("hidden");
    });

    document.getElementById("btnCloseSpModal").addEventListener("click", () => {
      document.getElementById("spModalBackdrop").classList.add("hidden");
    });
    document.getElementById("spModeSelect").addEventListener("change", toggleSpFieldGroups);

    document.getElementById("btnSpSaveConfig").addEventListener("click", () => {
      spConfig = readSpModalToConfig();
      if (SP_SYNC) SP_SYNC.saveConfig(spConfig);
      updateSpHeaderUi();
      document.getElementById("spModalBackdrop").classList.add("hidden");
      if (spConfig.mode !== "local") pullFromSharePoint(false);
    });

    document.getElementById("btnSpTestPull").addEventListener("click", async () => {
      if (!SP_SYNC) return;
      const tempCfg = readSpModalToConfig();
      if (tempCfg.mode === "local") {
        showSpStatus("Select 'SharePoint List' or 'Power Automate' mode first to test connection.", true);
        return;
      }
      spConfig = tempCfg;
      SP_SYNC.saveConfig(spConfig);
      updateSpHeaderUi();
      showSpStatus("Connecting and loading courses...");
      try {
        const count = await pullFromSharePoint(true);
        showSpStatus(`Connected! Loaded ${count} course(s) from Microsoft 365.`);
      } catch (err) {
        showSpStatus(err.message || "Connection failed.", true);
      }
    });

    document.getElementById("btnSpPushAll").addEventListener("click", async () => {
      if (!SP_SYNC) return;
      const tempCfg = readSpModalToConfig();
      if (tempCfg.mode === "local") {
        showSpStatus("Select 'SharePoint List' or 'Power Automate' mode first before pushing courses.", true);
        return;
      }
      spConfig = tempCfg;
      SP_SYNC.saveConfig(spConfig);
      updateSpHeaderUi();
      showSpStatus(`Pushing ${state.courses.length} course(s)...`);
      try {
        for (const c of state.courses) {
          await SP_SYNC.saveCourse(spConfig, c);
        }
        saveState(true);
        showSpStatus(`Successfully synced ${state.courses.length} course(s) to SharePoint!`);
      } catch (err) {
        showSpStatus(err.message || "Push failed.", true);
      }
    });

    document.getElementById("btnRefreshSp").addEventListener("click", () => {
      pullFromSharePoint(false);
    });
  }

  async function importJsonFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    let added = 0, updated = 0, failed = 0;

    for (const file of files) {
      try {
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = ev => resolve(ev.target.result);
          reader.onerror = () => reject(new Error("Could not read file"));
          reader.readAsText(file);
        });
        const parsed = JSON.parse(text);
        const incoming = Array.isArray(parsed) ? parsed : (parsed.courses || []);
        if (!Array.isArray(incoming) || incoming.length === 0) {
          failed++;
          continue;
        }
        for (const inc of incoming) {
          if (!inc.id || !inc.courseName) continue;
          inc.completedTabs = inc.completedTabs || {};
          const idx = state.courses.findIndex(c => c.id === inc.id);
          if (idx !== -1) {
            state.courses[idx] = inc;
            updated++;
          } else {
            state.courses.push(inc);
            added++;
          }
        }
      } catch (err) {
        failed++;
      }
    }

    saveState(true);
    renderApp();
    alert(`Merged ${files.length - failed} file(s): ${added} course(s) added, ${updated} course(s) updated.${failed ? ` (${failed} file(s) skipped)` : ""}`);
  }

  // ==================== RAP MODAL LOGIC ====================
  function openRapModal() {
    pendingRapParsed = null;
    document.getElementById("rapPreviewBox").classList.add("hidden");
    document.getElementById("btnApplyRapData").disabled = true;
    document.getElementById("rapModalBackdrop").classList.remove("hidden");
  }

  function closeRapModal() {
    document.getElementById("rapModalBackdrop").classList.add("hidden");
  }

  function formatRapResultSummary(res, course) {
    let detailsHtml = `<strong>${res.fileName ? esc(res.fileName) + ": " : ""}Detected ${esc(res.type)}</strong> &mdash; ${esc(res.summary)}`;
    if (res.type === "itemAnalysis" && res.items.length > 0) {
      detailsHtml += `<div style="margin-top:4px;">Sample: ${res.items.slice(0, 3).map(i => `${esc(i.q)} (State ${esc(i.state)}, School ${esc(i.school)})`).join(" | ")}</div>`;
    } else if (res.type === "principalsList") {
      detailsHtml += `<div style="margin-top:4px;">Bands: B6=${res.bands.band6}, B5=${res.bands.band5}, B4=${res.bands.band4}, B3=${res.bands.band3}, B2=${res.bands.band2}, B1=${res.bands.band1} | Ranks 1–3: ${res.ranks.rank1 + res.ranks.rank2 + res.ranks.rank3}</div>`;
      if (res.matchedStudents === 0 && res.detectedCourses.length > 0) {
        detailsHtml += `<div style="margin-top:4px; color:var(--amber);">Note: Active course is "${esc(course.courseName)}". Detected in file: ${res.detectedCourses.map(esc).join(", ")}.</div>`;
      }
    } else if (res.type === "bandTable") {
      detailsHtml += `<div style="margin-top:4px;">Bands: B6=${res.bands.band6}, B5=${res.bands.band5}, B4=${res.bands.band4}, B3=${res.bands.band3}, B2=${res.bands.band2}, B1=${res.bands.band1}</div>`;
    } else if (res.type === "groupStats") {
      detailsHtml += `<div style="margin-top:4px;">Fields: ${Object.entries(res.stats).map(([k, v]) => `${esc(k)}=${esc(v)}`).join(", ")}</div>`;
    }
    return detailsHtml;
  }

  function renderRapPreviewList(results, course) {
    const box = document.getElementById("rapPreviewBox");
    const applyBtn = document.getElementById("btnApplyRapData");
    const valid = results.filter(r => r.type !== "unknown" && r.type !== "error");

    if (valid.length === 0) {
      box.className = "rap-preview error";
      box.classList.remove("hidden");
      box.innerHTML = results.map(r => `<div>${r.fileName ? `<strong>${esc(r.fileName)}:</strong> ` : ""}${esc(r.summary)}</div>`).join("");
      applyBtn.disabled = true;
      return;
    }

    box.className = "rap-preview";
    box.classList.remove("hidden");
    box.innerHTML = results.map(r => {
      const isBad = r.type === "unknown" || r.type === "error";
      return `<div style="margin-bottom:8px; ${isBad ? "color:var(--red);" : ""}">${isBad ? `<strong>${esc(r.fileName || "Error")}:</strong> ${esc(r.summary)}` : formatRapResultSummary(r, course)}</div>`;
    }).join("");
    applyBtn.disabled = false;
  }

  function previewRapImport() {
    const course = getActiveCourse();
    if (!course) return;
    const rawText = document.getElementById("rapPasteArea").value;
    const forceType = document.getElementById("rapReportTypeSelect").value;
    const box = document.getElementById("rapPreviewBox");
    const applyBtn = document.getElementById("btnApplyRapData");

    if (!rawText.trim()) {
      box.className = "rap-preview error";
      box.classList.remove("hidden");
      box.textContent = "Please upload a file or paste RAP data first.";
      applyBtn.disabled = true;
      return;
    }

    const res = parseRapInput(rawText, { forceType, courseName: course.courseName });
    pendingRapParsed = [res];
    renderRapPreviewList([res], course);
  }

  function applyRapImport() {
    const course = getActiveCourse();
    if (!course || !pendingRapParsed) return;
    const list = Array.isArray(pendingRapParsed) ? pendingRapParsed : [pendingRapParsed];
    const h = course.postHsc;
    h.rapImportLog = h.rapImportLog || [];

    for (const res of list) {
      if (res.type === "unknown" || res.type === "error") continue;
      if (res.type === "itemAnalysis" && res.items.length > 0) {
        h.itemAnalysis = res.items;
      } else if (res.type === "principalsList") {
        Object.entries(res.bands).forEach(([k, v]) => { h.actualBands[k] = String(v); });
        Object.entries(res.ranks).forEach(([k, v]) => { h.principalsRanks[k] = String(v); });
        if (res.matchedStudents > 0 && !hasVal(course.cohortSize)) {
          course.cohortSize = String(res.matchedStudents);
        }
      } else if (res.type === "bandTable") {
        Object.entries(res.bands).forEach(([k, v]) => { h.actualBands[k] = String(v); });
      } else if (res.type === "components" && res.components.length > 0) {
        h.componentsApplicable = true;
        h.components = res.components;
      } else if (res.type === "bandTable") {
      detailsHtml += `<div style="margin-top:4px;">Bands: B6=${res.bands.band6}, B5=${res.bands.band5}, B4=${res.bands.band4}, B3=${res.bands.band3}, B2=${res.bands.band2}, B1=${res.bands.band1}</div>`;
    } else if (res.type === "groupStats") {
        Object.assign(h.groupStats, res.stats);
      }

      h.rapImportLog.push({
        date: new Date().toLocaleDateString("en-AU"),
        reportType: res.type,
        rows: (res.items && res.items.length) || res.matchedStudents || (res.components && res.components.length) || 1
      });
    }

    state.scope = "course";
    state.activeTab = "post-hsc";
    closeRapModal();
    saveState(true);
    renderApp();
  }

  // ==================== PRINT / WORD-STYLE REPORT ====================
  function buildPrintReport(course) {
    const host = document.getElementById("printReportHost");
    const m = calcCourseMetrics(course);
    const fmtTags = arr => (arr && arr.length) ? arr.map(esc).join("; ") : "—";

    host.innerHTML = `
      <h1 class="print-h1">STAGE 6 ANALYSIS — ${esc(course.courseName)} (HSC ${esc(course.hscYear)})</h1>
      <p><strong>Teacher:</strong> ${esc(course.teacher || "—")} &nbsp;|&nbsp; <strong>Cohort:</strong> ${esc(course.cohortSize || "—")} &nbsp;|&nbsp;
         <strong>2022–23 Top 3 Baseline:</strong> ${m.baseline !== null ? m.baseline + "%" : "—"} &nbsp;|&nbsp;
         <strong>Y11 Predicted Top 3:</strong> ${m.predTop3Pct !== null ? m.predTop3Pct.toFixed(1) + "%" : "—"} &nbsp;|&nbsp;
         <strong>Measured HSC Top 3:</strong> ${m.actualTop3Pct !== null ? m.actualTop3Pct.toFixed(1) + "%" : "—"}</p>

      <div class="print-section">
        <h2 class="print-h2">1. Year 11 Check-in: Higher School Certificate Predictions</h2>
        <p><strong>Capable of Bands:</strong> Band 6: ${esc(course.y11Checkin.band6 || "0")} | Band 5: ${esc(course.y11Checkin.band5 || "0")} | Band 4: ${esc(course.y11Checkin.band4 || "0")} (${esc(course.y11Checkin.bandNote)})</p>
        <p><strong>Strengths:</strong> High: ${fmtTags(course.y11Checkin.strengthsHigher)} | Mid: ${fmtTags(course.y11Checkin.strengthsMiddle)} | Low: ${fmtTags(course.y11Checkin.strengthsLower)}</p>
        <p><strong>Weaknesses:</strong> High: ${fmtTags(course.y11Checkin.weaknessesHigher)} | Mid: ${fmtTags(course.y11Checkin.weaknessesMiddle)} | Low: ${fmtTags(course.y11Checkin.weaknessesLower)}</p>
      </div>

      <div class="print-section">
        <h2 class="print-h2">2. Before the Year 11 Exam ${course.prePrelim.markedNA ? "(N/A)" : ""}</h2>
        ${course.prePrelim.markedNA ? "<p>Marked N/A</p>" : `
          <p><strong>Well Prepared Topics:</strong> ${fmtTags(course.prePrelim.wellPreparedTopics)}</p>
          <p><strong>Not Well Prepared Topics:</strong> ${fmtTags(course.prePrelim.notWellPreparedTopics)}</p>
        `}
      </div>

      <div class="print-section">
        <h2 class="print-h2">3. After the Year 11 Exam: Reflection</h2>
        <p><strong>Content High / Expected / Low:</strong> ${fmtTags(course.postPrelim.highContentAreas)} / ${fmtTags(course.postPrelim.expectedContentAreas)} / ${fmtTags(course.postPrelim.lowContentAreas)}</p>
        <p><strong>Top Priorities for HSC:</strong> 1) ${esc(course.postPrelim.priority1 || "—")} &nbsp; 2) ${esc(course.postPrelim.priority2 || "—")} &nbsp; 3) ${esc(course.postPrelim.priority3 || "—")}</p>
      </div>

      <div class="print-section">
        <h2 class="print-h2">4. Before the Trial Exam ${course.preTrial.markedNA ? "(N/A)" : ""}</h2>
        ${course.preTrial.markedNA ? "<p>Marked N/A</p>" : `
          <p><strong>Well Prepared Topics:</strong> ${fmtTags(course.preTrial.wellPreparedTopics)}</p>
          <p><strong>Not Well Prepared Topics:</strong> ${fmtTags(course.preTrial.notWellPreparedTopics)}</p>
        `}
      </div>

      <div class="print-section">
        <h2 class="print-h2">5. After the Trial Exam: Analysis</h2>
        <p><strong>Content High / Expected / Low:</strong> ${fmtTags(course.postTrial.highContentAreas)} / ${fmtTags(course.postTrial.expectedContentAreas)} / ${fmtTags(course.postTrial.lowContentAreas)}</p>
        <p><strong>Top Priorities Before HSC:</strong> 1) ${esc(course.postTrial.priority1 || "—")} &nbsp; 2) ${esc(course.postTrial.priority2 || "—")} &nbsp; 3) ${esc(course.postTrial.priority3 || "—")}</p>
      </div>

      <div class="print-section">
        <h2 class="print-h2">6. After the Higher School Certificate: RAP Results Analysis</h2>
        <p><strong>Principal's Ranks (1st–7th):</strong> Best:${esc(course.postHsc.principalsRanks.rank1 || 0)}, 2nd:${esc(course.postHsc.principalsRanks.rank2 || 0)}, 3rd:${esc(course.postHsc.principalsRanks.rank3 || 0)}, 4th:${esc(course.postHsc.principalsRanks.rank4 || 0)}, 5th:${esc(course.postHsc.principalsRanks.rank5 || 0)}, 6th:${esc(course.postHsc.principalsRanks.rank6 || 0)}, 7th:${esc(course.postHsc.principalsRanks.rank7 || 0)}</p>
        <p><strong>Group Statistics:</strong> School Assess: ${esc(course.postHsc.groupStats.schoolAssessMean || "—")} | Mod Assess: ${esc(course.postHsc.groupStats.modAssessMean || "—")} | Exam Mean: ${esc(course.postHsc.groupStats.examMean || "—")} | State Mean: ${esc(course.postHsc.groupStats.stateMean || "—")} | Variance: ${esc(course.postHsc.groupStats.variance || "—")} | Z: ${esc(course.postHsc.groupStats.zScore || "—")}</p>
        <table class="print-table">
          <thead><tr><th>Q</th><th>Marks</th><th>State</th><th>+/- State</th><th>West Wallsend</th><th>Course Topic</th><th>Content Focus</th></tr></thead>
          <tbody>
            ${(course.postHsc.itemAnalysis || []).map(r => {
              const hasDiff = hasVal(r.state) && hasVal(r.school);
              const diff = hasDiff ? Number(r.school) - Number(r.state) : NaN;
              return `
                <tr class="${hasDiff && diff < 0 ? "print-below" : ""}">
                  <td>${esc(r.q)}</td><td>${esc(r.marks)}</td><td>${esc(r.state)}</td>
                  <td>${hasDiff ? (diff >= 0 ? "+" : "") + diff.toFixed(2) : "—"}</td>
                  <td>${esc(r.school)}</td><td>${esc(r.content)}</td><td>${esc(r.outcomes)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
        <p style="margin-top:8px;"><strong>Stage 4–5 Upskilling Priorities for HSC Success:</strong> 1) ${esc(course.postHsc.whatNext.priority1 || "—")} &nbsp; 2) ${esc(course.postHsc.whatNext.priority2 || "—")} &nbsp; 3) ${esc(course.postHsc.whatNext.priority3 || "—")}</p>
        <p><strong>Preliminary Considerations:</strong> ${fmtTags(course.postHsc.whatNext.prelimConsiderations)} (${esc(course.postHsc.whatNext.prelimNote)})</p>
        <p><strong>Junior High (Stages 4–5) Considerations:</strong> ${fmtTags(course.postHsc.whatNext.juniorConsiderations)} (${esc(course.postHsc.whatNext.juniorNote)})</p>
      </div>
    `;
  }


  // ==================== INIT ====================
  loadState();
  bindEvents();
  updateSpHeaderUi();
  renderApp();
  if (SP_SYNC && spConfig.mode !== "local") {
    pullFromSharePoint(false);
  }
})();
