// Curated NSW NESA Stage 6 Courses, Dropdown Option Banks, and Sample Data
// Designed for West Wallsend High School — Assessment Team (Strategic Direction 1)

window.RAP_DATA = (function () {
  const SD1_CRITERIA = [
    {
      id: "know-course",
      number: 1,
      title: "Know Your Course",
      description: "Map syllabus outcomes, modules, exam specifications, and component weightings across Preliminary and HSC.",
      linkedTabs: ["pre-prelim", "post-prelim", "pre-trial", "post-hsc"]
    },
    {
      id: "know-students",
      number: 2,
      title: "Know Your Students",
      description: "Identify Higher, Middle, and Lower achiever strengths, weaknesses, and target band capabilities early.",
      linkedTabs: ["y11-checkin", "pre-prelim", "pre-trial"]
    },
    {
      id: "balance-assessment",
      number: 3,
      title: "Balance Assessment",
      description: "Align internal assessment tasks, marking guidelines, and moderation practices with HSC standards.",
      linkedTabs: ["post-prelim", "post-trial", "post-hsc"]
    },
    {
      id: "track-growth",
      number: 4,
      title: "Track Growth",
      description: "Compare Year 11 predictions against Trial and HSC measured performance and 2022–2023 Top 3 Band baselines.",
      linkedTabs: ["overview", "y11-checkin", "post-trial", "post-hsc"]
    },
    {
      id: "shift-culture",
      number: 5,
      title: "Shift the Culture",
      description: "Translate data into explicit instruction, targeted feedback, and Stage 4–6 vertical improvement priorities.",
      linkedTabs: ["post-prelim", "post-trial", "post-hsc"]
    }
  ];

  const COURSES_CATALOG = [
    {
      name: "English Standard",
      faculty: "English",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Common Module: Texts and Human Experiences", weighting: 20 },
        { name: "Module A: Language, Identity and Culture", weighting: 20 },
        { name: "Module B: Close Study of Literature", weighting: 20 },
        { name: "Module C: The Craft of Writing", weighting: 20 },
        { name: "Unseen Texts / Comprehension", weighting: 20 }
      ],
      topics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Language, Identity and Culture",
        "Module B: Close Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Paper 1 Section II: Extended Response",
        "Preliminary: Reading to Write",
        "Preliminary: Contemporary Possibilities",
        "Preliminary: Close Study of Literature"
      ]
    },
    {
      name: "English Advanced",
      faculty: "English",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Common Module: Texts and Human Experiences", weighting: 20 },
        { name: "Module A: Textual Conversations", weighting: 20 },
        { name: "Module B: Critical Study of Literature", weighting: 20 },
        { name: "Module C: The Craft of Writing", weighting: 20 },
        { name: "Unseen Texts / Comprehension", weighting: 20 }
      ],
      topics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Textual Conversations",
        "Module B: Critical Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Preliminary: Reading to Write",
        "Preliminary: Narratives that Shape our World",
        "Preliminary: Critical Study of Literature"
      ]
    },
    {
      name: "English Studies",
      faculty: "English",
      hasComponentsReport: false,
      topics: [
        "Mandatory Module: Texts and Human Experiences",
        "Elective Modules",
        "Writing Skills & Comprehension",
        "Preliminary: Achieving through English"
      ]
    },
    {
      name: "Mathematics Standard 2",
      faculty: "Mathematics",
      hasComponentsReport: false,
      topics: [
        "Algebra (MS-A4)",
        "Measurement (MS-M6, MS-M7)",
        "Financial Mathematics (MS-F4, MS-F5)",
        "Statistical Analysis (MS-S4, MS-S5)",
        "Networks (MS-N2, MS-N3)",
        "Preliminary: Algebra & Formulae",
        "Preliminary: Measurement & Energy",
        "Preliminary: Financial Mathematics",
        "Preliminary: Statistical Analysis"
      ]
    },
    {
      name: "Mathematics Standard 1",
      faculty: "Mathematics",
      hasComponentsReport: false,
      topics: [
        "Algebra (MS-A3)",
        "Measurement (MS-M3, MS-M4, MS-M5)",
        "Financial Mathematics (MS-F2, MS-F3)",
        "Statistical Analysis (MS-S3)",
        "Networks (MS-N1)"
      ]
    },
    {
      name: "Mathematics Advanced",
      faculty: "Mathematics",
      hasComponentsReport: false,
      topics: [
        "Functions (MA-F2)",
        "Trigonometric Functions (MA-T3)",
        "Calculus: Differential (MA-C2, MA-C3)",
        "Calculus: Integral (MA-C4)",
        "Financial Mathematics (MA-M1)",
        "Statistical Analysis (MA-S2, MA-S3)",
        "Preliminary: Functions & Trigonometry",
        "Preliminary: Intro to Differentiation & Exponentials"
      ]
    },
    {
      name: "Mathematics Extension 1",
      faculty: "Mathematics",
      hasComponentsReport: false,
      topics: [
        "Proof by Mathematical Induction (ME-P1)",
        "Vectors (ME-V1)",
        "Trigonometric Equations (ME-T3)",
        "Further Calculus (ME-C2, ME-C3)",
        "Binomial Distributions (ME-S1)"
      ]
    },
    {
      name: "Biology",
      faculty: "Science",
      hasComponentsReport: false,
      topics: [
        "Module 5: Heredity",
        "Module 6: Genetic Change",
        "Module 7: Infectious Disease",
        "Module 8: Non-infectious Disease and Disorders",
        "Working Scientifically Skills",
        "Preliminary Module 1: Cells as the Basis of Life",
        "Preliminary Module 2: Organisation of Living Things",
        "Preliminary Module 3: Biological Diversity",
        "Preliminary Module 4: Ecosystem Dynamics"
      ]
    },
    {
      name: "Chemistry",
      faculty: "Science",
      hasComponentsReport: false,
      topics: [
        "Module 5: Equilibrium and Acid Reactions",
        "Module 6: Acid/Base Reactions",
        "Module 7: Organic Chemistry",
        "Module 8: Applying Chemical Ideas",
        "Working Scientifically & Quantitative Analysis",
        "Preliminary Module 1: Properties and Structure of Matter",
        "Preliminary Module 2: Intro to Quantitative Chemistry",
        "Preliminary Module 3: Reactive Chemistry",
        "Preliminary Module 4: Drivers of Reactions"
      ]
    },
    {
      name: "Physics",
      faculty: "Science",
      hasComponentsReport: false,
      topics: [
        "Module 5: Advanced Mechanics",
        "Module 6: Electromagnetism",
        "Module 7: The Nature of Light",
        "Module 8: From the Universe to the Atom",
        "Working Scientifically Skills",
        "Preliminary Module 1–4: Kinematics, Dynamics, Waves, Electricity"
      ]
    },
    {
      name: "Investigating Science",
      faculty: "Science",
      hasComponentsReport: false,
      topics: [
        "Module 5: Scientific Investigations",
        "Module 6: Technologies",
        "Module 7: Fact or Fallacy?",
        "Module 8: Science and Society",
        "Preliminary Module 1–4: Cause & Effect, Models, Theories"
      ]
    },
    {
      name: "Modern History",
      faculty: "HSIE",
      hasComponentsReport: false,
      topics: [
        "Core: Power and Authority in the Modern World 1919–1946",
        "National Studies",
        "Peace and Conflict",
        "Change in the Modern World",
        "Source Analysis & Historiography",
        "Preliminary: Investigating Modern History & Case Studies"
      ]
    },
    {
      name: "Ancient History",
      faculty: "HSIE",
      hasComponentsReport: false,
      topics: [
        "Core: Cities of Vesuvius – Pompeii and Herculaneum",
        "Ancient Societies",
        "Personalities in their Times",
        "Historical Periods",
        "Source Analysis"
      ]
    },
    {
      name: "Business Studies",
      faculty: "HSIE",
      hasComponentsReport: false,
      topics: [
        "Operations",
        "Marketing",
        "Finance",
        "Human Resources",
        "Business Report Writing & Case Studies",
        "Preliminary: Nature of Business, Management, Planning"
      ]
    },
    {
      name: "Legal Studies",
      faculty: "HSIE",
      hasComponentsReport: false,
      topics: [
        "Core: Crime",
        "Core: Human Rights",
        "Options (Consumers, Family, World Order, Shelter, Workplace)",
        "Legal Essay & Case/Legislation Integration",
        "Preliminary: The Legal System, The Individual & the Law"
      ]
    },
    {
      name: "Society and Culture",
      faculty: "HSIE",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Social and Cultural Continuity and Change", weighting: 30 },
        { name: "Depth Study 1", weighting: 20 },
        { name: "Depth Study 2", weighting: 20 },
        { name: "Personal Interest Project (PIP)", weighting: 30 }
      ],
      prelimTopics: [
        "The Social and Cultural World",
        "Personal Identity",
        "Intercultural Communication"
      ],
      hscTopics: [
        "Core: Social and Cultural Continuity and Change",
        "Depth Study 1",
        "Depth Study 2",
        "Personal Interest Project (PIP)",
        "Preliminary Foundations: Social & Cultural World / Identity / Communication"
      ],
      topics: [
        "The Social and Cultural World",
        "Personal Identity",
        "Intercultural Communication",
        "Core: Social and Cultural Continuity and Change",
        "Depth Study 1",
        "Depth Study 2",
        "Personal Interest Project (PIP)"
      ]
    },
    {
      name: "PDHPE",
      faculty: "PDHPE",
      hasComponentsReport: false,
      topics: [
        "Core 1: Health Priorities in Australia",
        "Core 2: Factors Affecting Performance",
        "Option: Improving Performance",
        "Option: Sports Medicine",
        "Option: Health of Young People",
        "Preliminary Core 1: Better Health for Individuals",
        "Preliminary Core 2: The Body in Motion"
      ]
    },
    {
      name: "Community and Family Studies (CAFS)",
      faculty: "PDHPE",
      hasComponentsReport: false,
      topics: [
        "Core: Research Methodology (IRP)",
        "Core: Groups in Context",
        "Core: Parenting and Caring",
        "Option: Social Impact of Technology / Individuals and Work",
        "Preliminary: Resource Management, Individuals and Groups, Families"
      ]
    },
    {
      name: "Visual Arts",
      faculty: "CAPA",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Artmaking (Body of Work)", weighting: 50 },
        { name: "Art Criticism and Art History (Written Exam)", weighting: 50 }
      ],
      topics: [
        "Body of Work (Artmaking)",
        "Section I: Unseen Plates (Frames & Conceptual Framework)",
        "Section II: Extended Response (Practice, Conceptual Framework, Frames)",
        "Preliminary: Artmaking & Critical/Historical Studies"
      ]
    },
    {
      name: "Drama",
      faculty: "CAPA",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Group Performance", weighting: 30 },
        { name: "Individual Project", weighting: 30 },
        { name: "Written Examination (Australian Drama & Studies in Drama)", weighting: 40 }
      ],
      topics: [
        "Australian Drama and Theatre",
        "Studies in Drama and Theatre",
        "Group Performance",
        "Individual Project",
        "Preliminary: Improvisation, Playbuilding, Elements of Production"
      ]
    },
    {
      name: "Music 1",
      faculty: "CAPA",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Core Performance", weighting: 10 },
        { name: "Elective 1 / 2 / 3 (Performance, Composition, Musicology)", weighting: 60 },
        { name: "Aural Skills (Written Exam)", weighting: 30 }
      ],
      topics: [
        "Aural Skills (Concepts of Music)",
        "Core Performance",
        "Elective: Performance / Composition / Musicology",
        "Preliminary: Concepts of Music & Repertoire"
      ]
    },
    {
      name: "Industrial Technology",
      faculty: "TAS",
      hasComponentsReport: true,
      defaultComponents: [
        { name: "Major Project & Management Folio", weighting: 60 },
        { name: "Written Examination (Industry Study & Technical)", weighting: 40 }
      ],
      topics: [
        "Major Project & Management Folio",
        "Section I: Industry Specific Content",
        "Section II: Industry Study",
        "Preliminary: Industry Study, Design & Practical Skills"
      ]
    },
    {
      name: "Food Technology",
      faculty: "TAS",
      hasComponentsReport: false,
      topics: [
        "The Australian Food Industry",
        "Food Manufacture",
        "Food Product Development",
        "Contemporary Nutrition Issues",
        "Preliminary: Food Availability, Food Quality, Nutrition"
      ]
    },
    {
      name: "Design and Technology",
      faculty: "TAS",
      hasComponentsReport: false,
      topics: [
        "Major Design Project & Folio",
        "Innovation and Emerging Technologies",
        "Written Examination (Short Answer & Extended Response)",
        "Preliminary: Designing and Producing"
      ]
    }
  ];

  const DROPDOWN_OPTIONS = {
    strengths: [
      "Strong recall of foundational syllabus content",
      "Accurate use of subject-specific terminology / metalanguage",
      "Effective deconstruction of NESA key verbs (analyse, evaluate, assess)",
      "Well-structured extended responses with sustained thesis/argument",
      "Strong integration of relevant examples, evidence, quotes, or case studies",
      "Accurate interpretation of stimulus, graphs, tables, or sources",
      "Consistent performance on multiple-choice questions",
      "Clear multi-step working out and mathematical/scientific reasoning",
      "Strong practical / major work execution and folio documentation",
      "Effective time management under timed exam conditions",
      "High engagement with teacher feedback and drafting cycles",
      "Consistent completion of classwork and revision tasks"
    ],
    weaknesses: [
      "Misreading or failing to address NESA directive verbs (explain vs evaluate)",
      "Superficial or descriptive responses lacking critical analysis/judgement",
      "Limited use of syllabus terminology / metalanguage",
      "Insufficient or poorly integrated evidence, quotes, data, or case studies",
      "Weak extended response structure / sustaining argument across paragraphs",
      "Struggling with unfamiliar stimulus, unseen texts, or multi-part data",
      "Careless errors on multiple-choice distractors or reading the question stem",
      "Incomplete working out, unit errors, or formula selection issues",
      "Poor time allocation — rushing or leaving final questions incomplete",
      "Gaps in foundational / Preliminary syllabus knowledge",
      "Difficulty transferring class knowledge to unfamiliar exam contexts",
      "Low revision consistency / exam anxiety or low stamina"
    ],
    questionSummary: [
      "Multiple-choice questions (recall & recognition)",
      "Multiple-choice questions (application & stimulus)",
      "Short-answer 1–3 mark definition/identify questions",
      "Short-answer 4–6 mark explain/analyse questions",
      "Extended response / essay questions (8–20 marks)",
      "Data, graph, table, or source interpretation questions",
      "Unseen text / stimulus comprehension questions",
      "Quantitative calculation / multi-step problem solving",
      "Practical / performance / folio components",
      "Questions requiring synthesis across multiple modules"
    ],
    questionTypes: [
      "Multiple Choice",
      "Short Answer (1–3 marks)",
      "Medium / Structured Response (4–6 marks)",
      "Extended Response / Essay (8–20 marks)",
      "Source / Stimulus / Unseen Text Analysis",
      "Calculation / Quantitative / Working Out",
      "Practical / Performance / Major Work"
    ],
    trendStatus: [
      "Strong Positive Trend",
      "Above Expected",
      "As Expected",
      "Below Expected",
      "Area of Concern"
    ],
    priorities: [
      "Explicit instruction of NESA directive verbs & marking criteria",
      "Scaffolded extended writing (TEEEC / exemplars & annotated Band 5–6 samples)",
      "Consistent faculty moderation & standards-referenced marking practices",
      "Timely formative feedback cycles with explicit Learning Intentions & Success Criteria",
      "Targeted Band 4 → Band 5/6 extension workshops for middle/higher achievers",
      "Foundational literacy, vocabulary & metalanguage explicit teaching",
      "Exam technique & timed pacing drills (marks-per-minute strategy)",
      "Spaced retrieval practice & cumulative revision of earlier modules",
      "Stimulus, source, and data-interpretation deconstruction routines",
      "Early intervention & scaffolding for lower achievers",
      "Re-balancing internal assessment tasks to mirror HSC exam rigour",
      "Curriculum sequencing / elective or text review for stronger engagement"
    ],
    postHscStage45Priorities: [
      "Stage 4–5 explicit instruction of TEEEC extended writing scaffold",
      "Stage 4–5 vertical progression of NESA directive verbs & marking criteria",
      "Stage 4–5 explicit teaching of subject-specific metalanguage & academic literacy",
      "Stage 4–5 stimulus, source & data-interpretation skill progression",
      "Stage 4–5 formative feedback & standards-referenced moderation practices",
      "Stage 4–5 timed writing stamina & unseen exam technique routines",
      "Stage 4–5 retrieval practice & retention of foundational concepts for Stage 6",
      "Stage 4–5 mathematical reasoning, units & multi-step working out",
      "Stage 5-to-Preliminary bridge tasks aligning assessment rigour with Stage 6",
      "Differentiated Stage 4–5 extension toward critical analysis & Band 5–6 thinking"
    ],
    assessmentPredictor: [
      "Yes — strongly aligned (school marks reliably predict HSC exam marks)",
      "Moderately aligned (minor variance across some student bands)",
      "Slightly over-predicting (school marks higher than HSC exam performance)",
      "Significantly over-predicting (school tasks lack HSC exam rigour)",
      "Slightly under-predicting (students outperformed internal marks in HSC)",
      "Significantly under-predicting (internal assessment too harsh/misaligned)"
    ],
    higherSchoolMarksSatisfaction: [
      "Yes — school assessment marks align well with HSC exam marks",
      "Mostly satisfied — minor calibration needed in 1–2 tasks",
      "Concern: internal marks are inflated relative to moderated/HSC exam marks",
      "Concern: internal marks are deflated relative to HSC exam marks",
      "Requires moderation review across teaching team"
    ],
    whatNextTags: [
      "Explicit teaching of NESA verbs and marking rubrics",
      "Regular cross-marking and assessment moderation",
      "Structured extended response scaffolding & Band 6 exemplars",
      "Frequent timed low-stakes exam practice",
      "Strengthening Preliminary foundational concepts before Year 12",
      "Stage 4–5 alignment of academic vocabulary and analytical writing",
      "Adjusting assessment task types, weightings, or unseen exam conditions",
      "Targeted small-group feedback & conferencing",
      "Reviewing text / option / elective selections",
      "Embedding data and stimulus interpretation across all units"
    ],
    rankConclusions: [
      "Course performed strongly relative to students' other HSC subjects (majority Top 3)",
      "Course performed consistently with students' overall academic profile",
      "Mixed performance — higher achievers ranked well, middle/lower cohort trailed",
      "Course ranked lower than students' other subjects — requires focus on HSC exam preparation",
      "Small cohort / unique student pattern — individual case analysis needed"
    ]
  };

  function createBlankCourse(overrides = {}) {
    const courseName = overrides.courseName || "Society and Culture";
    const catalogMatch = COURSES_CATALOG.find(c => c.name === courseName);
    const hasComp = catalogMatch ? catalogMatch.hasComponentsReport : false;
    const defaultComponents = (catalogMatch && catalogMatch.defaultComponents)
      ? catalogMatch.defaultComponents.map(c => ({ name: c.name, weighting: c.weighting, schoolMean: "" }))
      : [
          { name: "", weighting: "", schoolMean: "" },
          { name: "", weighting: "", schoolMean: "" },
          { name: "", weighting: "", schoolMean: "" },
          { name: "", weighting: "", schoolMean: "" }
        ];

    return {
      id: overrides.id || ("course_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7)),
      courseName,
      faculty: overrides.faculty || (catalogMatch ? catalogMatch.faculty : "Other"),
      teacher: overrides.teacher || "",
      hscYear: overrides.hscYear || "2026",
      cohortSize: overrides.cohortSize || "",
      baselineTop3Pct: overrides.baselineTop3Pct !== undefined ? overrides.baselineTop3Pct : "48",
      targetTop3Pct: overrides.targetTop3Pct !== undefined ? overrides.targetTop3Pct : "60",
      updatedAt: new Date().toISOString(),
      completedTabs: {
        "y11-checkin": false,
        "pre-prelim": false,
        "post-prelim": false,
        "pre-trial": false,
        "post-trial": false,
        "post-hsc": false
      },

      // Tab 1: Year 11 Check-in
      y11Checkin: {
        band6: "",
        band5: "",
        band4: "",
        bandNote: "",
        strengthsHigher: [],
        strengthsHigherNote: "",
        strengthsMiddle: [],
        strengthsMiddleNote: "",
        strengthsLower: [],
        strengthsLowerNote: "",
        weaknessesHigher: [],
        weaknessesHigherNote: "",
        weaknessesMiddle: [],
        weaknessesMiddleNote: "",
        weaknessesLower: [],
        weaknessesLowerNote: ""
      },

      // Tab 2: Before Year 11 Exam (optional)
      prePrelim: {
        markedNA: false,
        strengthsHigher: [],
        strengthsHigherNote: "",
        strengthsMiddle: [],
        strengthsMiddleNote: "",
        strengthsLower: [],
        strengthsLowerNote: "",
        weaknessesHigher: [],
        weaknessesHigherNote: "",
        weaknessesMiddle: [],
        weaknessesMiddleNote: "",
        weaknessesLower: [],
        weaknessesLowerNote: "",
        wellPreparedTopics: [],
        wellPreparedNote: "",
        notWellPreparedTopics: [],
        notWellPreparedNote: ""
      },

      // Tab 3: After Year 11 Exam: Reflection
      postPrelim: {
        answeredWellHigher: [],
        answeredWellHigherNote: "",
        answeredWellMiddle: [],
        answeredWellMiddleNote: "",
        answeredWellLower: [],
        answeredWellLowerNote: "",
        notAnsweredWellHigher: [],
        notAnsweredWellHigherNote: "",
        notAnsweredWellMiddle: [],
        notAnsweredWellMiddleNote: "",
        notAnsweredWellLower: [],
        notAnsweredWellLowerNote: "",
        highContentAreas: [],
        highContentNote: "",
        expectedContentAreas: [],
        expectedContentNote: "",
        lowContentAreas: [],
        lowContentNote: "",
        questionTypeTrends: [
          { type: "Multiple Choice", status: "", note: "" },
          { type: "Short Answer (1–3 marks)", status: "", note: "" },
          { type: "Extended Response / Essay (8–20 marks)", status: "", note: "" }
        ],
        priority1: "",
        priority1Note: "",
        priority2: "",
        priority2Note: "",
        priority3: "",
        priority3Note: ""
      },

      // Tab 4: Before Trial Exam (optional)
      preTrial: {
        markedNA: false,
        strengthsHigher: [],
        strengthsHigherNote: "",
        strengthsMiddle: [],
        strengthsMiddleNote: "",
        strengthsLower: [],
        strengthsLowerNote: "",
        weaknessesHigher: [],
        weaknessesHigherNote: "",
        weaknessesMiddle: [],
        weaknessesMiddleNote: "",
        weaknessesLower: [],
        weaknessesLowerNote: "",
        wellPreparedTopics: [],
        wellPreparedNote: "",
        notWellPreparedTopics: [],
        notWellPreparedNote: ""
      },

      // Tab 5: After Trial Exam: Analysis
      postTrial: {
        answeredWellHigher: [],
        answeredWellHigherNote: "",
        answeredWellMiddle: [],
        answeredWellMiddleNote: "",
        answeredWellLower: [],
        answeredWellLowerNote: "",
        notAnsweredWellHigher: [],
        notAnsweredWellHigherNote: "",
        notAnsweredWellMiddle: [],
        notAnsweredWellMiddleNote: "",
        notAnsweredWellLower: [],
        notAnsweredWellLowerNote: "",
        highContentAreas: [],
        highContentNote: "",
        expectedContentAreas: [],
        expectedContentNote: "",
        lowContentAreas: [],
        lowContentNote: "",
        questionTypeTrends: [
          { type: "Multiple Choice", status: "", note: "" },
          { type: "Short Answer (1–3 marks)", status: "", note: "" },
          { type: "Extended Response / Essay (8–20 marks)", status: "", note: "" }
        ],
        priority1: "",
        priority1Note: "",
        priority2: "",
        priority2Note: "",
        priority3: "",
        priority3Note: ""
      },

      // Tab 6: After HSC: Results Analysis
      postHsc: {
        actualBands: {
          band6: "",
          band5: "",
          band4: "",
          band3: "",
          band2: "",
          band1: ""
        },
        principalsRanks: {
          rank1: "",
          rank2: "",
          rank3: "",
          rank4: "",
          rank5: "",
          rank6: "",
          rank7: ""
        },
        rankConclusionTag: "",
        rankConclusionNote: "",
        itemAnalysis: [
          { q: "Q1–Q10 (MC)", marks: "10", state: "", school: "", content: "", outcomes: "" },
          { q: "Q11", marks: "4", state: "", school: "", content: "", outcomes: "" },
          { q: "Q12", marks: "6", state: "", school: "", content: "", outcomes: "" },
          { q: "Q13", marks: "20", state: "", school: "", content: "", outcomes: "" }
        ],
        itemAnalysisConclusion: "",
        componentsApplicable: hasComp,
        components: defaultComponents,
        componentsConclusion: "",
        groupStats: {
          schoolAssessMean: "",
          schoolAssessSD: "",
          modAssessMean: "",
          modAssessSD: "",
          examMean: "",
          examSD: "",
          stateMean: "",
          stateSD: "",
          variance: "",
          zScore: "",
          conclusions: ""
        },
        assessmentProgram: {
          goodPredictor: "",
          goodPredictorNote: "",
          happyWithMarks: "",
          happyWithMarksNote: ""
        },
        whatNext: {
          maintained: [],
          maintainedNote: "",
          incremental: [],
          incrementalNote: "",
          significant: [],
          significantNote: "",
          priority1: "",
          priority1Note: "",
          priority2: "",
          priority2Note: "",
          priority3: "",
          priority3Note: "",
          prelimConsiderations: [],
          prelimNote: "",
          juniorConsiderations: [],
          juniorNote: ""
        },
        rapImportLog: []
      }
    };
  }

  function createSampleCourse() {
    const course = createBlankCourse({
      id: "sac_y11_2026_daddo",
      courseName: "Society and Culture",
      faculty: "HSIE",
      teacher: "Mrs Emily Daddo",
      hscYear: "2027",
      cohortSize: "",
      baselineTop3Pct: "48",
      targetTop3Pct: "60"
    });

    course.completedTabs = {
      "y11-checkin": false,
      "pre-prelim": false,
      "post-prelim": false,
      "pre-trial": false,
      "post-trial": false,
      "post-hsc": false
    };

    return course;
  }

  // Sample NESA RAP CSV strings for the "Try Sample RAP Import" feature
  const SAMPLE_RAP_CSV = {
    itemAnalysis: `Question,Max Mark,State Mean,West Wallsend Mean,Difference,Content,Syllabus Outcomes
Q1-Q5 (MC),5,4.10,4.35,+0.25,Module 5: Heredity,BIO12-12
Q6-Q10 (MC),5,3.80,3.60,-0.20,Module 6: Genetic Change,BIO12-13
Q21,4,2.85,3.10,+0.25,DNA Replication & Polypeptide Synthesis,BIO12-12
Q22,6,3.70,3.25,-0.45,Mutagens and Biotechnology,BIO12-13
Q23,7,4.20,4.55,+0.35,Epidemiology & Koch's Postulates,BIO12-14
Q24,8,4.60,4.15,-0.45,Immune Response & Prevention,BIO12-14
Q25,9,5.10,5.45,+0.35,Non-infectious Disease Data Analysis,BIO12-15`,
    principalsList: `Student,Course,Assessment Mark,Exam Mark,HSC Mark,Band
Student 01,Biology,88,89,89,5
Student 01,English Advanced,84,82,83,5
Student 01,Mathematics Advanced,91,92,92,6
Student 02,Biology,93,91,92,6
Student 02,Chemistry,87,85,86,5
Student 02,English Standard,79,78,79,4
Student 03,Biology,76,74,75,4
Student 03,PDHPE,81,79,80,5
Student 03,Mathematics Standard 2,72,70,71,4
Student 04,Biology,82,84,83,5
Student 04,English Standard,74,73,74,4
Student 04,Business Studies,79,77,78,4
Student 05,Biology,68,65,67,3
Student 05,CAFS,75,74,75,4
Student 05,English Standard,66,64,65,3`,
    groupStats: `Metric,Value
School Assessment Mean,78.4
School Assessment SD,9.6
Moderated Assessment Mean,77.1
Moderated Assessment SD,9.4
Examination Mean,76.8
Examination SD,10.1
State Mean,74.2
State SD,11.0
School/State Variance,+2.6
Z-Score,+0.24`
  };

  return {
    SD1_CRITERIA,
    COURSES_CATALOG,
    DROPDOWN_OPTIONS,
    SAMPLE_RAP_CSV,
    createBlankCourse,
    createSampleCourse
  };
})();
