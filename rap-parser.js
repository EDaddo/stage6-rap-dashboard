// NESA Schools Online Results Analysis Package (RAP) Parser
// Supports CSV, TSV (Excel / browser copy-paste), HTML-based .xls tables, and key-value text.

window.RAP_PARSER = (function () {
  function stripHtml(str) {
    return String(str || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&ndash;|&mdash;/gi, "-")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseHtmlTables(htmlText) {
    const tables = [];
    const tableMatches = htmlText.match(/<table[\s\S]*?<\/table>/gi) || [];
    for (const t of tableMatches) {
      const rows = [];
      const trMatches = t.match(/<tr[\s\S]*?<\/tr>/gi) || [];
      for (const tr of trMatches) {
        const cells = [];
        const cellMatches = tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || [];
        for (const c of cellMatches) {
          cells.push(stripHtml(c));
        }
        if (cells.some(c => c !== "")) rows.push(cells);
      }
      if (rows.length > 0) tables.push(rows);
    }
    return tables;
  }

  function detectDelimiter(lines) {
    const sample = lines.slice(0, 8).join("\n");
    const tabCount = (sample.match(/\t/g) || []).length;
    const commaCount = (sample.match(/,/g) || []).length;
    const semiCount = (sample.match(/;/g) || []).length;
    if (tabCount >= commaCount && tabCount >= semiCount && tabCount > 0) return "\t";
    if (semiCount > commaCount && semiCount > 0) return ";";
    return ",";
  }

  function splitDelimitedLine(line, delimiter) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseTableFromText(rawText) {
    const text = String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    if (!text) return [];

    // Check if HTML table export (common in Schools Online .xls downloads)
    if (/<table[\s\S]*?>/i.test(text)) {
      const htmlTables = parseHtmlTables(text);
      if (htmlTables.length > 0) {
        // Pick largest table by cell count
        htmlTables.sort((a, b) => (b.length * (b[0]?.length || 0)) - (a.length * (a[0]?.length || 0)));
        return htmlTables[0];
      }
    }

    const lines = text.split("\n").map(l => l.trimEnd()).filter(l => l.trim() !== "");
    if (lines.length === 0) return [];
    const delimiter = detectDelimiter(lines);
    return lines.map(line => splitDelimitedLine(line, delimiter));
  }

  function cleanNum(val) {
    if (val === null || val === undefined) return NaN;
    const s = String(val).replace(/[%$,\s]/g, "").replace(/[−–—]/g, "-");
    if (s === "" || s === "-" || s.toLowerCase() === "n/a") return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function normalizeHeader(h) {
    return String(h || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function findHeaderRow(rows, keywords) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const rowText = rows[i].map(normalizeHeader).join(" | ");
      let score = 0;
      for (const kw of keywords) {
        if (rowText.includes(kw)) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestScore >= 2 ? bestIdx : 0;
  }

  function detectReportType(rows, rawText) {
    const sampleText = rows.slice(0, 15).map(r => r.map(normalizeHeader).join(" ")).join(" ") + " " + normalizeHeader(rawText.slice(0, 600));
    const hasGroupStats = /\b(moderated|school assessment|examination mean|z score|zscore|school state variance)\b/.test(sampleText);
    const hasStudent = /\b(student|candidate|pupil)\b/.test(sampleText) && /\b(band|hsc mark|course|subject)\b/.test(sampleText);
    const hasItem = /\b(question|item|q no)\b/.test(sampleText) && /\b(state|max|marks?)\b/.test(sampleText) ||
                    (/\bstate mean\b/.test(sampleText) && /\bwest wallsend|class mean\b/.test(sampleText)) ||
                    (/\bq\b/.test(rows[0] ? rows[0].map(normalizeHeader).join(" ") : "") && /\bstate\b/.test(sampleText));
    const hasComponent = /\b(component|weighting|syllabus weighting)\b/.test(sampleText) && /\b(mean|contribution)\b/.test(sampleText);

    if (hasGroupStats && !hasItem) return "groupStats";
    if (hasItem) return "itemAnalysis";
    if (hasStudent) return "principalsList";
    if (hasComponent) return "components";
    if (hasGroupStats) return "groupStats";

    // Fallback heuristics by column headers
    if (rows[0] && rows[0].length >= 4 && rows.slice(1).some(r => !Number.isNaN(cleanNum(r[1])) && !Number.isNaN(cleanNum(r[2])))) {
      return "itemAnalysis";
    }
    return "unknown";
  }

  function parseItemAnalysis(rows) {
    const hdrIdx = findHeaderRow(rows, ["question", "item", "q", "mark", "max", "state", "school", "west wallsend", "diff", "content", "outcome"]);
    const headers = rows[hdrIdx].map(normalizeHeader);

    const findCol = (preds, excludePred) => {
      for (const p of preds) {
        const idx = headers.findIndex(h => h.includes(p) && (!excludePred || !excludePred(h)));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    let qIdx = findCol(["question", "item", "q no", "q"]);
    let marksIdx = findCol(["max mark", "marks available", "marks", "max", "value"]);
    let stateIdx = findCol(["state mean", "state"], h => h.includes("or") || h.includes("diff") || h.includes("var"));
    let schoolIdx = findCol(["west wallsend", "school mean", "class mean", "group mean", "school"]);
    let contentIdx = findCol(["content", "topic", "module", "area"]);
    let outcomeIdx = findCol(["outcome", "syllabus"]);

    // Fallback positional mapping if headers are non-standard
    if (qIdx === -1) qIdx = 0;
    if (marksIdx === -1 && headers.length >= 2) marksIdx = 1;
    if (stateIdx === -1 && headers.length >= 3) stateIdx = 2;
    if (schoolIdx === -1) {
      // Check if col 3 is diff or school
      const col3 = headers[3] || "";
      if ((col3.includes("diff") || col3.includes("or")) && headers.length >= 5) {
        schoolIdx = 4;
      } else if (headers.length >= 4) {
        schoolIdx = 3;
      }
    }

    const items = [];
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => !c)) continue;
      const qVal = (r[qIdx] || "").trim();
      if (!qVal || /^(total|mean|average|summary)/i.test(qVal)) continue;

      const marks = marksIdx >= 0 ? cleanNum(r[marksIdx]) : NaN;
      const state = stateIdx >= 0 ? cleanNum(r[stateIdx]) : NaN;
      const school = schoolIdx >= 0 ? cleanNum(r[schoolIdx]) : NaN;
      if (Number.isNaN(state) && Number.isNaN(school) && Number.isNaN(marks)) continue;

      items.push({
        q: qVal,
        marks: Number.isNaN(marks) ? "" : String(marks),
        state: Number.isNaN(state) ? "" : state.toFixed(2).replace(/\.00$/, ""),
        school: Number.isNaN(school) ? "" : school.toFixed(2).replace(/\.00$/, ""),
        content: contentIdx >= 0 ? (r[contentIdx] || "").trim() : "",
        outcomes: outcomeIdx >= 0 ? (r[outcomeIdx] || "").trim() : ""
      });
    }

    return {
      type: "itemAnalysis",
      items,
      summary: `Parsed ${items.length} exam item${items.length === 1 ? "" : "s"} (State vs. West Wallsend means).`
    };
  }

  function courseNamesMatch(a, b) {
    const norm = s => normalizeHeader(s).replace(/\b(hsc|preliminary|stage 6|2 unit|course)\b/g, "").replace(/\s+/g, " ").trim();
    const na = norm(a);
    const nb = norm(b);
    if (!na || !nb) return false;
    return na === nb || na.includes(nb) || nb.includes(na);
  }

  function markToBand(mark) {
    if (Number.isNaN(mark)) return null;
    if (mark >= 90) return 6;
    if (mark >= 80) return 5;
    if (mark >= 70) return 4;
    if (mark >= 60) return 3;
    if (mark >= 50) return 2;
    return 1;
  }

  function parsePrincipalsList(rows, targetCourseName) {
    const hdrIdx = findHeaderRow(rows, ["student", "candidate", "course", "subject", "hsc mark", "exam mark", "assessment", "band", "rank"]);
    const headers = rows[hdrIdx].map(normalizeHeader);

    const findCol = (preds) => {
      for (const p of preds) {
        const idx = headers.findIndex(h => h.includes(p));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const studentIdx = findCol(["student", "candidate", "name", "id"]);
    const courseIdx = findCol(["course", "subject"]);
    const hscMarkIdx = findCol(["hsc mark", "final mark", "total mark", "mark"]);
    const bandIdx = findCol(["band", "performance band"]);
    const rankIdx = findCol(["rank"]);

    const records = [];
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => !c)) continue;
      const student = studentIdx >= 0 ? (r[studentIdx] || "").trim() : `Row ${i}`;
      const course = courseIdx >= 0 ? (r[courseIdx] || "").trim() : (targetCourseName || "");
      const mark = hscMarkIdx >= 0 ? cleanNum(r[hscMarkIdx]) : NaN;
      let band = bandIdx >= 0 ? parseInt(String(r[bandIdx]).replace(/[^0-9]/g, ""), 10) : NaN;
      if (Number.isNaN(band) && !Number.isNaN(mark)) {
        band = markToBand(mark);
      }
      const explicitRank = rankIdx >= 0 ? parseInt(String(r[rankIdx]).replace(/[^0-9]/g, ""), 10) : NaN;
      if (!student && Number.isNaN(mark) && Number.isNaN(band)) continue;
      records.push({ student, course, mark, band, explicitRank });
    }

    // Group by student to compute where targetCourseName ranked among each student's courses
    const byStudent = new Map();
    for (const rec of records) {
      const key = rec.student || "Unknown";
      if (!byStudent.has(key)) byStudent.set(key, []);
      byStudent.get(key).push(rec);
    }

    const bands = { band6: 0, band5: 0, band4: 0, band3: 0, band2: 0, band1: 0 };
    const ranks = { rank1: 0, rank2: 0, rank3: 0, rank4: 0, rank5: 0, rank6: 0, rank7: 0 };
    let matchedStudents = 0;
    let totalMark = 0;
    let markCount = 0;
    const detectedCourses = new Set();

    for (const [, list] of byStudent.entries()) {
      list.forEach(x => { if (x.course) detectedCourses.add(x.course); });
      // Sort student's courses descending by HSC mark (or band)
      const sorted = [...list].sort((a, b) => {
        const am = Number.isNaN(a.mark) ? (a.band || 0) * 10 : a.mark;
        const bm = Number.isNaN(b.mark) ? (b.band || 0) * 10 : b.mark;
        return bm - am;
      });

      const targetIdx = targetCourseName
        ? sorted.findIndex(x => courseNamesMatch(x.course, targetCourseName))
        : (sorted.length === 1 ? 0 : -1);

      if (targetIdx !== -1) {
        const targetRec = sorted[targetIdx];
        matchedStudents++;
        if (targetRec.band >= 1 && targetRec.band <= 6) {
          bands["band" + targetRec.band]++;
        }
        if (!Number.isNaN(targetRec.mark)) {
          totalMark += targetRec.mark;
          markCount++;
        }
        const rankNum = !Number.isNaN(targetRec.explicitRank)
          ? targetRec.explicitRank
          : (sorted.length > 1 ? targetIdx + 1 : NaN);
        if (rankNum >= 1 && rankNum <= 7) {
          ranks["rank" + rankNum]++;
        }
      }
    }

    return {
      type: "principalsList",
      matchedStudents,
      totalRows: records.length,
      detectedCourses: Array.from(detectedCourses),
      bands,
      ranks,
      meanMark: markCount > 0 ? (totalMark / markCount).toFixed(1) : "",
      summary: matchedStudents > 0
        ? `Matched ${matchedStudents} student(s) in "${targetCourseName}". Auto-calculated Band distribution & Best-to-7th Course Rankings.`
        : `Parsed ${records.length} student rows, but none matched "${targetCourseName}". Detected courses: ${Array.from(detectedCourses).join(", ") || "none"}.`
    };
  }

  function parseComponents(rows) {
    const hdrIdx = findHeaderRow(rows, ["component", "assessment", "weighting", "syllabus", "school", "mean", "contribution"]);
    const headers = rows[hdrIdx].map(normalizeHeader);

    const findCol = (preds) => {
      for (const p of preds) {
        const idx = headers.findIndex(h => h.includes(p));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const nameIdx = findCol(["component", "assessment", "task", "name"]);
    const weightIdx = findCol(["weight", "syllabus"]);
    const meanIdx = findCol(["school mean", "mean", "contribution", "mark"]);

    const components = [];
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => !c)) continue;
      const name = nameIdx >= 0 ? (r[nameIdx] || "").trim() : (r[0] || "").trim();
      if (!name || /^(total|summary)/i.test(name)) continue;
      const weighting = weightIdx >= 0 ? cleanNum(r[weightIdx]) : cleanNum(r[1]);
      const mean = meanIdx >= 0 ? cleanNum(r[meanIdx]) : cleanNum(r[2]);
      components.push({
        name,
        weighting: Number.isNaN(weighting) ? "" : weighting,
        schoolMean: Number.isNaN(mean) ? "" : String(mean)
      });
    }

    return {
      type: "components",
      components,
      summary: `Parsed ${components.length} mandatory assessment component(s).`
    };
  }

  function parseGroupStats(rows, rawText) {
    const stats = {};
    const pairs = [];
    for (const r of rows) {
      if (r.length >= 2) {
        pairs.push([normalizeHeader(r[0]), r[1]]);
      }
    }

    // Also scan raw text lines for "Label: Value"
    String(rawText || "").split(/\r?\n/).forEach(line => {
      const m = line.match(/^\s*([A-Za-z0-9\/\s\-()]+?)\s*[:=\t]\s*([+\-−]?\d+(?:\.\d+)?)\s*$/);
      if (m) pairs.push([normalizeHeader(m[1]), m[2]]);
    });

    const assign = (key, val) => {
      const n = cleanNum(val);
      if (!Number.isNaN(n)) {
        stats[key] = (key === "variance" || key === "zScore") && n > 0 ? `+${n}` : String(n);
      }
    };

    for (const [label, val] of pairs) {
      if (label.includes("school assessment") && label.includes("sd")) assign("schoolAssessSD", val);
      else if (label.includes("school assessment")) assign("schoolAssessMean", val);
      else if (label.includes("moderated") && label.includes("sd")) assign("modAssessSD", val);
      else if (label.includes("moderated")) assign("modAssessMean", val);
      else if ((label.includes("exam") || label.includes("examination")) && label.includes("sd")) assign("examSD", val);
      else if (label.includes("exam") || label.includes("examination")) assign("examMean", val);
      else if (label.includes("state") && label.includes("sd")) assign("stateSD", val);
      else if (label.includes("state mean") || label === "state") assign("stateMean", val);
      else if (label.includes("variance")) assign("variance", val);
      else if (label.includes("z score") || label.includes("zscore")) assign("zScore", val);
    }

    // Auto-calculate variance if examMean & stateMean present and variance missing
    if (!stats.variance && stats.examMean && stats.stateMean) {
      const diff = Number(stats.examMean) - Number(stats.stateMean);
      stats.variance = (diff > 0 ? "+" : "") + diff.toFixed(2).replace(/\.00$/, "");
    }

    const foundCount = Object.keys(stats).length;
    return {
      type: "groupStats",
      stats,
      summary: `Extracted ${foundCount} School Group Statistics metric(s).`
    };
  }

  function parseRapInput(rawText, options = {}) {
    const rows = parseTableFromText(rawText);
    const forcedType = options.forceType && options.forceType !== "auto" ? options.forceType : null;
    const type = forcedType || detectReportType(rows, rawText);

    if (type === "itemAnalysis") return parseItemAnalysis(rows);
    if (type === "principalsList") return parsePrincipalsList(rows, options.courseName || "");
    if (type === "components") return parseComponents(rows);
    if (type === "groupStats") return parseGroupStats(rows, rawText);

    return {
      type: "unknown",
      rowsPreview: rows.slice(0, 5),
      summary: "Could not auto-detect the RAP report type. Try selecting the report type manually from the dropdown."
    };
  }

  return {
    parseTableFromText,
    parseRapInput,
    detectReportType
  };
})();
