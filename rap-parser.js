// NESA Schools Online Results Analysis Package (RAP) Parser
// Supports CSV, TSV (Excel / browser copy-paste), HTML-based .xls tables,
// wide/horizontal & row-based Group Statistics, grouped Principal's Results Lists, and key-value text.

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

  function isBinarySpreadsheet(rawText) {
    const s = String(rawText || "");
    return s.startsWith("PK\x03\x04") || s.startsWith("PK") && /xl\/worksheets|\[Content_Types\]\.xml/.test(s.slice(0, 600)) || /\x00/.test(s.slice(0, 400));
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
    const sample = lines.slice(0, 12).join("\n");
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

    if (/<table[\s\S]*?>/i.test(text)) {
      const htmlTables = parseHtmlTables(text);
      if (htmlTables.length > 0) {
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
    for (let i = 0; i < Math.min(rows.length, 20); i++) {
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
    const sampleText = rows.slice(0, 20).map(r => r.map(normalizeHeader).join(" ")).join(" ") + " " + normalizeHeader(rawText.slice(0, 900));
    const hasQuestionWord = /\b(question|item|q no)\b/.test(sampleText) ||
                            rows.slice(0, 10).some(r => r.some(c => normalizeHeader(c) === "q"));
    const hasStudent = (/\b(student|student id|surname|first name|candidate|pupil)\b/.test(sampleText) && !hasQuestionWord) ||
                       (/\bcourse\b/.test(sampleText) && /\bband\b/.test(sampleText) && /\bhsc mark\b/.test(sampleText)) ||
                       /\bprincipals? results? list\b/.test(sampleText);
    const hasGroupStats = !hasStudent && /\b(group statistics|moderated.*mean|school assessment.*mean|examination mean|exam mean|z score|zscore|school state variance|state sd|school sd)\b/.test(sampleText);
    const hasBandTable = !hasStudent && /\bband 6\b/.test(sampleText) && /\bband 5\b/.test(sampleText) && /\bband 4\b/.test(sampleText);
    const hasItem = hasQuestionWord && /\b(state|max|marks?|school|west wallsend)\b/.test(sampleText);
    const hasComponent = !hasStudent && /\b(component|weighting|syllabus weighting|contribution)\b/.test(sampleText) && /\b(mean|weight|component|contribution)\b/.test(sampleText);

    if (hasItem) return "itemAnalysis";
    if (hasStudent) return "principalsList";
    if (hasGroupStats) return "groupStats";
    if (hasBandTable) return "bandTable";
    if (hasComponent) return "components";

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
    let stateIdx = findCol(["state mean", "state"], h => h.includes("or") || h.includes("diff") || h.includes("var") || h.includes("count") || h.includes("student"));
    let schoolIdx = findCol(["west wallsend", "school mean", "class mean", "group mean", "school"], h => h.includes("count") || h.includes("student") || h.includes("candidate"));
    let countIdx = findCol(["school count", "no of students", "number of students", "school candidates", "candidates", "students", "school n", "count"], h => h.includes("state"));
    let contentIdx = findCol(["content", "question description", "item description", "description", "desc", "focus", "subheading", "heading", "criteria", "title", "topic", "module", "area"]);
    let outcomeIdx = findCol(["outcome", "syllabus"]);

    if (qIdx === -1) qIdx = 0;
    if (marksIdx === -1 && headers.length >= 2) marksIdx = 1;
    if (stateIdx === -1 && headers.length >= 3) stateIdx = 2;
    if (schoolIdx === -1) {
      const col3 = headers[3] || "";
      if ((col3.includes("diff") || col3.includes("or")) && headers.length >= 5) {
        schoolIdx = 4;
      } else if (headers.length >= 4) {
        schoolIdx = 3;
      }
    }

    const items = [];
    let skippedUnselected = 0;
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => !c)) continue;
      const qVal = (r[qIdx] || "").trim();
      if (!qVal || /^(total|mean|average|summary)/i.test(qVal)) continue;

      const marks = marksIdx >= 0 ? cleanNum(r[marksIdx]) : NaN;
      const state = stateIdx >= 0 ? cleanNum(r[stateIdx]) : NaN;
      const school = schoolIdx >= 0 ? cleanNum(r[schoolIdx]) : NaN;
      const schoolCount = countIdx >= 0 ? cleanNum(r[countIdx]) : NaN;

      // Skip questions not selected/attempted by West Wallsend students
      if (countIdx >= 0 && (Number.isNaN(schoolCount) || schoolCount <= 0)) {
        skippedUnselected++;
        continue;
      }
      if (Number.isNaN(school)) {
        skippedUnselected++;
        continue;
      }
      if (Number.isNaN(state) && Number.isNaN(school) && Number.isNaN(marks)) continue;

      items.push({
        q: qVal,
        marks: Number.isNaN(marks) ? "" : String(marks),
        state: Number.isNaN(state) ? "" : state.toFixed(2).replace(/\.00$/, ""),
        school: Number.isNaN(school) ? "" : school.toFixed(2).replace(/\.00$/, ""),
        schoolCount: Number.isNaN(schoolCount) ? "" : String(schoolCount),
        content: contentIdx >= 0 ? (r[contentIdx] || "").trim() : "",
        outcomes: outcomeIdx >= 0 ? (r[outcomeIdx] || "").trim() : ""
      });
    }

    return {
      type: "itemAnalysis",
      items,
      skippedUnselected,
      summary: `Parsed ${items.length} exam item${items.length === 1 ? "" : "s"} attempted by West Wallsend${skippedUnselected ? ` (removed ${skippedUnselected} unselected item${skippedUnselected === 1 ? "" : "s"} with no school count/score)` : ""}.`
    };
  }

  function courseNamesMatch(a, b) {
    const norm = s => normalizeHeader(s)
      .replace(/^\d{4,6}\s+/, "") // strip NESA course number prefix e.g. 15360
      .replace(/\b(hsc|preliminary|stage 6|2 unit|2u|1 unit|1u|course)\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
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

  function parseBandCell(cellText) {
    const s = String(cellText || "").trim().toUpperCase();
    if (!s || s === "-" || /^N\/?A$/i.test(s)) return NaN;
    const extMatch = s.match(/\b(E[1-4])\b/);
    if (extMatch) return { E4: 6, E3: 5, E2: 4, E1: 3 }[extMatch[1]];
    const m = s.match(/\b(?:BAND|B)?\s*([1-6])\b/);
    return m ? parseInt(m[1], 10) : NaN;
  }

  function extractMarkAndBand(cellText) {
    const s = String(cellText || "").trim();
    if (!s || s === "-" || /^n\/?a$/i.test(s)) return { mark: NaN, band: NaN };
    // Check explicit band formats like "Band 5", "B5", "E4", or "84 (Band 5)" / "84 / 5"
    let band = NaN;
    const extMatch = s.match(/\b(E[1-4])\b/i);
    if (extMatch) {
      band = { E4: 6, E3: 5, E2: 4, E1: 3 }[extMatch[1].toUpperCase()];
    } else {
      const bandLabelMatch = s.match(/\b(?:band|b)\s*([1-6])\b/i) || s.match(/\/\s*([1-6])\s*$/) || s.match(/\(\s*([1-6])\s*\)/);
      if (bandLabelMatch) band = parseInt(bandLabelMatch[1], 10);
    }
    const leadNumMatch = s.match(/^([+\-]?\d+(?:\.\d+)?)/);
    const mark = leadNumMatch ? Number(leadNumMatch[1]) : cleanNum(s);
    if (Number.isNaN(band) && !Number.isNaN(mark) && mark >= 0 && mark <= 100) {
      band = markToBand(mark);
    }
    return { mark, band };
  }

  function parsePrincipalsList(rows, targetCourseName) {
    const hdrIdx = findHeaderRow(rows, ["student", "candidate", "name", "course", "subject", "hsc mark", "exam mark", "assessment", "band", "rank", "result"]);
    const rawHeaders = rows[hdrIdx] || [];
    const headers = rawHeaders.map(normalizeHeader);

    const findCol = (preds, excludePred) => {
      for (const p of preds) {
        const idx = headers.findIndex(h => h.includes(p) && (!excludePred || !excludePred(h)));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const studentIdx = findCol(["student id", "student name", "student", "candidate", "surname", "name", "pupil", "student number", "id"]);
    const exactCourseIdx = headers.findIndex(h => h === "course" || h === "course name" || h === "subject");
    const courseIdx = exactCourseIdx !== -1
      ? exactCourseIdx
      : findCol(["course name", "course", "subject"], h => h.includes("id") || h.includes("code") || h.includes("no") || h.includes("number"));
    const hscMarkIdx = findCol(["hsc mark", "final mark", "total mark", "hsc", "result", "score", "aligned", "mark"], h => h.includes("assess") || h.includes("exam") || h.includes("mod") || h.includes("rank"));
    const examMarkIdx = findCol(["exam mark", "examination mark", "exam"]);
    const bandIdx = findCol(["performance band", "band"], h => h.includes("notional"));
    const notionalBandIdx = findCol(["notional band"]);
    const rankIdx = findCol(["course rank", "rank"]);

    const records = [];
    // Detect WIDE matrix format: Student column exists, NO single Course column, and >= 2 other columns act as course names
    const isWideMatrix = courseIdx === -1 && rawHeaders.length >= 3 && studentIdx !== -1;

    if (isWideMatrix) {
      const skipCols = new Set([studentIdx]);
      headers.forEach((h, idx) => {
        if (!h || /^(student|candidate|number|id|total|average|mean|atar|units|gender|roll)/.test(h)) {
          skipCols.add(idx);
        }
      });

      for (let i = hdrIdx + 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r || r.every(c => !c)) continue;
        const student = (r[studentIdx] || "").trim() || `Row ${i}`;
        if (/^(total|mean|average|cohort|summary|state)/i.test(student)) continue;

        for (let c = 0; c < rawHeaders.length; c++) {
          if (skipCols.has(c)) continue;
          const courseName = (rawHeaders[c] || "").trim();
          const cell = (r[c] || "").trim();
          if (!courseName || !cell) continue;
          const { mark, band } = extractMarkAndBand(cell);
          if (Number.isNaN(mark) && Number.isNaN(band)) continue;
          records.push({ student, course: courseName, mark, band, explicitRank: NaN });
        }
      }
    } else {
      let lastStudent = "";
      for (let i = hdrIdx + 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r || r.every(c => !c)) continue;

        let student = studentIdx >= 0 ? (r[studentIdx] || "").trim() : "";
        const course = courseIdx >= 0 ? (r[courseIdx] || "").trim() : (targetCourseName || "");
        let mark = hscMarkIdx >= 0 ? extractMarkAndBand(r[hscMarkIdx]).mark : NaN;
        if (Number.isNaN(mark) && examMarkIdx >= 0) mark = extractMarkAndBand(r[examMarkIdx]).mark;

        let band = NaN;
        if (bandIdx >= 0) band = parseBandCell(r[bandIdx]);
        if (Number.isNaN(band) && notionalBandIdx >= 0) band = parseBandCell(r[notionalBandIdx]);
        if (Number.isNaN(band) && !Number.isNaN(mark)) band = markToBand(mark);

        const explicitRank = rankIdx >= 0 ? parseInt(String(r[rankIdx]).replace(/[^0-9]/g, ""), 10) : NaN;

        if (/^(total|mean|average|cohort|summary|state)/i.test(student || course)) continue;

        if (student) {
          lastStudent = student;
        } else if (course && lastStudent && (!Number.isNaN(mark) || !Number.isNaN(band))) {
          student = lastStudent;
        } else if (!student && (!Number.isNaN(mark) || !Number.isNaN(band))) {
          student = `Row ${i}`;
        }

        if (!course && Number.isNaN(mark) && Number.isNaN(band)) continue;
        if (Number.isNaN(mark) && Number.isNaN(band)) continue;

        records.push({ student, course, mark, band, explicitRank });
      }
    }

    const detectedCourses = new Set();
    records.forEach(x => { if (x.course) detectedCourses.add(x.course); });
    const onlyOneCourseInFile = detectedCourses.size === 1;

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

    for (const [, list] of byStudent.entries()) {
      const sorted = [...list].sort((a, b) => {
        const am = Number.isNaN(a.mark) ? (a.band || 0) * 10 : a.mark;
        const bm = Number.isNaN(b.mark) ? (b.band || 0) * 10 : b.mark;
        return bm - am;
      });

      const targetIdx = targetCourseName && !onlyOneCourseInFile
        ? sorted.findIndex(x => courseNamesMatch(x.course, targetCourseName))
        : (onlyOneCourseInFile ? 0 : (sorted.length === 1 ? 0 : -1));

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
      detectedHeaders: rawHeaders.filter(Boolean),
      bands,
      ranks,
      meanMark: markCount > 0 ? (totalMark / markCount).toFixed(1) : "",
      summary: matchedStudents > 0
        ? `Matched ${matchedStudents} student(s) for "${targetCourseName || Array.from(detectedCourses)[0]}". Auto-calculated Band distribution & Course Rankings.`
        : `Parsed ${records.length} rows, but none matched "${targetCourseName}". Detected courses: ${Array.from(detectedCourses).join(", ") || "none"}. Headers seen: [${rawHeaders.filter(Boolean).slice(0, 8).join(" | ")}]`
    };
  }

  function parseBandTable(rows, targetCourseName) {
    const hdrIdx = findHeaderRow(rows, ["course", "band 6", "band 5", "band 4", "band 3", "band 2", "band 1", "number", "school"]);
    const headers = (rows[hdrIdx] || []).map(normalizeHeader);
    const bands = { band6: 0, band5: 0, band4: 0, band3: 0, band2: 0, band1: 0 };

    // Layout 1: Columns are Band 6, Band 5, Band 4, Band 3, Band 2, Band 1
    const bandCols = {};
    [6, 5, 4, 3, 2, 1].forEach(b => {
      const idx = headers.findIndex(h => h === `band ${b}` || h === `b${b}` || h.includes(`band ${b}`));
      if (idx !== -1) bandCols[b] = idx;
    });

    if (Object.keys(bandCols).length >= 3 && rows.length > hdrIdx + 1) {
      const courseCol = headers.findIndex(h => h.includes("course") || h.includes("subject"));
      let targetRow = rows[hdrIdx + 1];
      if (courseCol !== -1 && targetCourseName) {
        const matched = rows.slice(hdrIdx + 1).find(r => courseNamesMatch(r[courseCol], targetCourseName));
        if (matched) targetRow = matched;
      }
      if (targetRow) {
        Object.entries(bandCols).forEach(([b, colIdx]) => {
          const val = cleanNum(targetRow[colIdx]);
          if (!Number.isNaN(val)) bands["band" + b] = Math.round(val);
        });
      }
    } else {
      // Layout 2: Rows are Band 6 .. Band 1, column is School Count / Number
      const countCol = headers.findIndex(h => h.includes("school") || h.includes("number") || h.includes("count") || h.includes("student"));
      const colIdx = countCol !== -1 ? countCol : 1;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const lbl = normalizeHeader(r[0]);
        for (let b = 1; b <= 6; b++) {
          if (lbl === `band ${b}` || lbl === `b${b}`) {
            const val = cleanNum(r[colIdx]);
            if (!Number.isNaN(val)) bands["band" + b] = Math.round(val);
          }
        }
      }
    }

    const total = Object.values(bands).reduce((s, n) => s + n, 0);
    return {
      type: "bandTable",
      bands,
      total,
      summary: `Extracted Band 1–6 distribution (${total} total student results).`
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
    const meanIdx = findCol(["school mean", "contribution", "mean", "mark"]);

    const components = [];
    for (let i = hdrIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every(c => !c)) continue;
      const name = nameIdx >= 0 ? (r[nameIdx] || "").trim() : (r[0] || "").trim();
      if (!name || /^(total|summary)/i.test(name)) continue;
      const weighting = weightIdx >= 0 ? cleanNum(r[weightIdx]) : cleanNum(r[1]);
      const mean = meanIdx >= 0 ? cleanNum(r[meanIdx]) : cleanNum(r[2]);
      if (Number.isNaN(weighting) && Number.isNaN(mean)) continue;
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

  function parseGroupStats(rows, rawText, targetCourseName) {
    const stats = {};
    const assign = (key, val) => {
      const n = cleanNum(val);
      if (!Number.isNaN(n)) {
        stats[key] = (key === "variance" || key === "zScore") && n > 0 ? `+${n}` : String(n);
      }
    };

    // 1. Check horizontal wide table (e.g. Course | School Assess Mean | School Assess SD | Mod Assess Mean | ... )
    const hdrIdx = findHeaderRow(rows, ["course", "school assessment", "moderated", "exam", "examination", "state mean", "variance", "z score", "mean", "sd"]);
    const headers = (rows[hdrIdx] || []).map(normalizeHeader);
    const hasWideHeaders = headers.some(h => h.includes("moderated") || h.includes("school assessment") || h.includes("examination") || h.includes("state mean") || h.includes("z score"));

    if (hasWideHeaders && rows.length > hdrIdx + 1) {
      const courseCol = headers.findIndex(h => h.includes("course") || h.includes("subject"));
      let dataRow = rows[hdrIdx + 1];
      if (courseCol !== -1 && targetCourseName) {
        const matchedRow = rows.slice(hdrIdx + 1).find(r => courseNamesMatch(r[courseCol], targetCourseName));
        if (matchedRow) dataRow = matchedRow;
      }

      headers.forEach((h, idx) => {
        const val = dataRow ? dataRow[idx] : "";
        if (!val) return;
        if (h.includes("school assessment") && h.includes("sd")) assign("schoolAssessSD", val);
        else if (h.includes("school assessment")) assign("schoolAssessMean", val);
        else if (h.includes("moderated") && h.includes("sd")) assign("modAssessSD", val);
        else if (h.includes("moderated")) assign("modAssessMean", val);
        else if ((h.includes("exam") || h.includes("examination")) && h.includes("sd")) assign("examSD", val);
        else if (h.includes("exam") || h.includes("examination")) assign("examMean", val);
        else if (h.includes("state") && h.includes("sd")) assign("stateSD", val);
        else if (h.includes("state mean") || h === "state") assign("stateMean", val);
        else if (h.includes("variance")) assign("variance", val);
        else if (h.includes("z score") || h.includes("zscore")) assign("zScore", val);
      });

      // Also check row-based table where col 0 is measure (e.g. "Examination Mark") & columns are School Mean | School SD | State Mean | State SD
      const schMeanCol = headers.findIndex(h => h.includes("school mean") || h === "school" || h === "mean");
      const schSdCol = headers.findIndex(h => h.includes("school sd") || h === "sd" || h.includes("std dev"));
      const stMeanCol = headers.findIndex(h => h.includes("state mean") || h === "state");
      const stSdCol = headers.findIndex(h => h.includes("state sd"));
      if (schMeanCol !== -1) {
        for (let i = hdrIdx + 1; i < rows.length; i++) {
          const r = rows[i];
          const label = normalizeHeader(r[0]);
          if (label.includes("school assessment")) {
            assign("schoolAssessMean", r[schMeanCol]);
            if (schSdCol !== -1) assign("schoolAssessSD", r[schSdCol]);
          } else if (label.includes("moderated")) {
            assign("modAssessMean", r[schMeanCol]);
            if (schSdCol !== -1) assign("modAssessSD", r[schSdCol]);
          } else if (label.includes("exam")) {
            assign("examMean", r[schMeanCol]);
            if (schSdCol !== -1) assign("examSD", r[schSdCol]);
            if (stMeanCol !== -1) assign("stateMean", r[stMeanCol]);
            if (stSdCol !== -1) assign("stateSD", r[stSdCol]);
          }
        }
      }
    }

    // 2. Fallback: 2-column key-value rows or "Label: Value" text lines
    if (Object.keys(stats).length === 0) {
      const pairs = [];
      for (const r of rows) {
        if (r.length >= 2) pairs.push([normalizeHeader(r[0]), r[1]]);
      }
      String(rawText || "").split(/\r?\n/).forEach(line => {
        const m = line.match(/^\s*([A-Za-z0-9\/\s\-()]+?)\s*[:=\t]\s*([+\-−]?\d+(?:\.\d+)?)\s*$/);
        if (m) pairs.push([normalizeHeader(m[1]), m[2]]);
      });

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
    }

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
    if (isBinarySpreadsheet(rawText)) {
      return {
        type: "error",
        summary: "This file is an Excel (.xlsx) binary workbook. Open it in Excel, select the table cells (Cmd+A, Cmd+C), and paste directly into the text box below—or Save As CSV (.csv)."
      };
    }

    const rows = parseTableFromText(rawText);
    const forcedType = options.forceType && options.forceType !== "auto" ? options.forceType : null;
    const type = forcedType || detectReportType(rows, rawText);

    if (type === "itemAnalysis") return parseItemAnalysis(rows);
    if (type === "principalsList") return parsePrincipalsList(rows, options.courseName || "");
    if (type === "bandTable") return parseBandTable(rows, options.courseName || "");
    if (type === "components") return parseComponents(rows);
    if (type === "groupStats") return parseGroupStats(rows, rawText, options.courseName || "");

    return {
      type: "unknown",
      rowsPreview: rows.slice(0, 5),
      summary: "Could not auto-detect the RAP report type. Try selecting the report type manually from the dropdown or pasting just the table rows."
    };
  }

  return {
    parseTableFromText,
    parseRapInput,
    detectReportType
  };
})();
