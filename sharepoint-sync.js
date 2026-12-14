// SharePoint Online List & Power Automate Sync Adapter
// Works 100% inside Microsoft 365 using the signed-in teacher's SharePoint session
// (or optional Power Automate HTTP endpoints) with zero external servers.

window.SP_SYNC = (function () {
  const CFG_KEY = "wwhs_stage6_sp_config_v1";

  function loadConfig() {
    const detected = detectSharePointSiteUrl();
    const defaults = {
      mode: detected ? "sharepoint" : "local", // "local" | "sharepoint" | "powerautomate"
      siteUrl: detected || "",
      listName: "Stage6_SD1_Courses",
      flowLoadUrl: "",
      flowSaveUrl: "",
      flowDeleteUrl: ""
    };
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, defaults, parsed, {
          siteUrl: parsed.siteUrl || defaults.siteUrl
        });
      }
    } catch (e) {}
    return defaults;
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }

  function detectSharePointSiteUrl() {
    if (typeof window === "undefined" || !window.location) return "";
    if (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl) {
      return window._spPageContextInfo.webAbsoluteUrl.replace(/\/+$/, "");
    }
    const { protocol, origin, pathname } = window.location;
    if (protocol !== "https:" && protocol !== "http:") return "";
    const host = (window.location.hostname || "").toLowerCase();
    if (!host.includes("sharepoint.com") && !host.includes("sharepoint")) return "";

    // Strip library/page segments to find the SharePoint subsite/site root
    const markers = [
      "/SiteAssets/",
      "/SitePages/",
      "/Shared%20Documents/",
      "/Shared Documents/",
      "/Documents/",
      "/Lists/"
    ];
    for (const m of markers) {
      const idx = pathname.indexOf(m);
      if (idx !== -1) {
        return origin + pathname.slice(0, idx);
      }
    }
    // Root site fallback
    const segs = pathname.split("/").filter(Boolean);
    if (segs.length >= 2 && (segs[0] === "sites" || segs[0] === "teams")) {
      return origin + "/" + segs[0] + "/" + segs[1];
    }
    return origin;
  }

  function cleanSiteUrl(url) {
    return String(url || "").trim().replace(/\/+$/, "");
  }

  function escapeODataString(s) {
    return String(s || "").replace(/'/g, "''");
  }

  async function getRequestDigest(siteUrl) {
    const res = await fetch(`${cleanSiteUrl(siteUrl)}/_api/contextinfo`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Accept": "application/json;odata=nometadata"
      }
    });
    if (!res.ok) {
      throw new Error(`SharePoint auth/digest error (${res.status}). Ensure you are signed in and accessing from the SharePoint site.`);
    }
    const data = await res.json();
    const digest = data.FormDigestValue ||
      (data.d && data.d.GetContextWebInformation && data.d.GetContextWebInformation.FormDigestValue);
    if (!digest) throw new Error("Could not obtain SharePoint FormDigestValue.");
    return digest;
  }

  async function getCurrentUser(cfg) {
    if (cfg.mode !== "sharepoint" || !cfg.siteUrl) return null;
    try {
      const res = await fetch(`${cleanSiteUrl(cfg.siteUrl)}/_api/web/currentuser?$select=Title,Email`, {
        method: "GET",
        credentials: "same-origin",
        headers: { "Accept": "application/json;odata=nometadata" }
      });
      if (!res.ok) return null;
      const data = await res.json();
      return { name: data.Title || "", email: data.Email || "" };
    } catch (e) {
      return null;
    }
  }

  function parseSharePointCourseRow(row) {
    let rawJson = row.CourseJson || "";
    // Guard against SharePoint Rich Text wrapping HTML around JSON if misconfigured
    if (/<[^>]+>/.test(rawJson)) {
      rawJson = rawJson
        .replace(/<[^>]+>/g, "")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .trim();
    }
    const parsed = JSON.parse(rawJson);
    parsed._spItemId = row.Id;
    parsed.completedTabs = parsed.completedTabs || {};
    return parsed;
  }

  async function loadCourses(cfg) {
    if (cfg.mode === "powerautomate") {
      if (!cfg.flowLoadUrl) throw new Error("Power Automate Load URL is not configured.");
      const res = await fetch(cfg.flowLoadUrl, { method: "GET" });
      if (!res.ok) throw new Error(`Power Automate load failed (${res.status}).`);
      const data = await res.json();
      const rows = Array.isArray(data) ? data : (data.value || data.courses || []);
      const courses = [];
      for (const r of rows) {
        try {
          if (r.CourseJson) courses.push(parseSharePointCourseRow(r));
          else if (r.id && r.courseName) courses.push(r);
        } catch (e) {
          console.warn("Skipped malformed course row:", r, e);
        }
      }
      return courses;
    }

    if (cfg.mode === "sharepoint") {
      const site = cleanSiteUrl(cfg.siteUrl);
      if (!site) throw new Error("SharePoint Site URL is required.");
      const list = escapeODataString(cfg.listName || "Stage6_SD1_Courses");
      const url = `${site}/_api/web/lists/getbytitle('${list}')/items?$select=Id,Title,CourseId,CourseName,Teacher,HSCYear,CourseJson,Modified&$top=500`;
      const res = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        headers: { "Accept": "application/json;odata=nometadata" }
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(`Could not read SharePoint list "${cfg.listName}" (${res.status}). ${msg.slice(0, 140)}`);
      }
      const data = await res.json();
      const rows = data.value || (data.d && data.d.results) || [];
      const courses = [];
      for (const r of rows) {
        try {
          if (r.CourseJson) courses.push(parseSharePointCourseRow(r));
        } catch (e) {
          console.warn("Skipped malformed SharePoint row ID=" + r.Id, e);
        }
      }
      return courses;
    }

    return null;
  }

  async function saveCourse(cfg, course) {
    const cleanCourse = JSON.parse(JSON.stringify(course));
    const spId = cleanCourse._spItemId;
    delete cleanCourse._spItemId;

    const payload = {
      Title: `${cleanCourse.courseName} (${cleanCourse.hscYear || ""})${cleanCourse.teacher ? " — " + cleanCourse.teacher : ""}`,
      CourseId: cleanCourse.id,
      CourseName: cleanCourse.courseName || "",
      Teacher: cleanCourse.teacher || "",
      HSCYear: String(cleanCourse.hscYear || ""),
      CourseJson: JSON.stringify(cleanCourse)
    };

    if (cfg.mode === "powerautomate") {
      if (!cfg.flowSaveUrl) throw new Error("Power Automate Save URL is not configured.");
      const res = await fetch(cfg.flowSaveUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Power Automate save failed (${res.status}).`);
      return course;
    }

    if (cfg.mode === "sharepoint") {
      const site = cleanSiteUrl(cfg.siteUrl);
      const list = escapeODataString(cfg.listName || "Stage6_SD1_Courses");
      const digest = await getRequestDigest(site);

      let targetId = spId;
      if (!targetId) {
        // Check if an item with this CourseId already exists to prevent duplicates
        const findUrl = `${site}/_api/web/lists/getbytitle('${list}')/items?$select=Id&$filter=CourseId eq '${escapeODataString(cleanCourse.id)}'&$top=1`;
        const findRes = await fetch(findUrl, {
          method: "GET",
          credentials: "same-origin",
          headers: { "Accept": "application/json;odata=nometadata" }
        });
        if (findRes.ok) {
          const found = await findRes.json();
          const rows = found.value || [];
          if (rows.length > 0) targetId = rows[0].Id;
        }
      }

      if (targetId) {
        const updUrl = `${site}/_api/web/lists/getbytitle('${list}')/items(${targetId})`;
        const res = await fetch(updUrl, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Accept": "application/json;odata=nometadata",
            "Content-Type": "application/json;odata=nometadata",
            "X-RequestDigest": digest,
            "X-HTTP-Method": "MERGE",
            "IF-MATCH": "*"
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`SharePoint update failed (${res.status}).`);
        course._spItemId = targetId;
      } else {
        const addUrl = `${site}/_api/web/lists/getbytitle('${list}')/items`;
        const res = await fetch(addUrl, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Accept": "application/json;odata=nometadata",
            "Content-Type": "application/json;odata=nometadata",
            "X-RequestDigest": digest
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`SharePoint insert failed (${res.status}).`);
        const created = await res.json();
        if (created && created.Id) course._spItemId = created.Id;
      }
      return course;
    }

    return course;
  }

  async function deleteCourse(cfg, course) {
    if (cfg.mode === "powerautomate") {
      if (!cfg.flowDeleteUrl) return;
      await fetch(cfg.flowDeleteUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ CourseId: course.id })
      });
      return;
    }

    if (cfg.mode === "sharepoint" && course._spItemId) {
      const site = cleanSiteUrl(cfg.siteUrl);
      const list = escapeODataString(cfg.listName || "Stage6_SD1_Courses");
      const digest = await getRequestDigest(site);
      const delUrl = `${site}/_api/web/lists/getbytitle('${list}')/items(${course._spItemId})`;
      const res = await fetch(delUrl, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Accept": "application/json;odata=nometadata",
          "X-RequestDigest": digest,
          "X-HTTP-Method": "DELETE",
          "IF-MATCH": "*"
        }
      });
      if (!res.ok) throw new Error(`SharePoint delete failed (${res.status}).`);
    }
  }

  return {
    loadConfig,
    saveConfig,
    detectSharePointSiteUrl,
    getCurrentUser,
    loadCourses,
    saveCourse,
    deleteCourse
  };
})();
