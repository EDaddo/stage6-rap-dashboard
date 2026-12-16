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
      prelimTopics: [
        "Reading to Write: Transition to English Standard",
        "Module A: Contemporary Possibilities",
        "Module B: Close Study of Literature",
        "Unseen Texts & Writing Skills"
      ],
      hscTopics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Language, Identity and Culture",
        "Module B: Close Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Paper 1 Section II: Extended Response"
      ],
      topics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Language, Identity and Culture",
        "Module B: Close Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Reading to Write: Transition to English Standard",
        "Contemporary Possibilities"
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
      prelimTopics: [
        "Reading to Write: Transition to English Advanced",
        "Module A: Narratives that Shape our World",
        "Module B: Critical Study of Literature",
        "Unseen Texts & Writing Skills"
      ],
      hscTopics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Textual Conversations",
        "Module B: Critical Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Paper 1 Section II: Extended Response"
      ],
      topics: [
        "Common Module: Texts and Human Experiences",
        "Module A: Textual Conversations",
        "Module B: Critical Study of Literature",
        "Module C: The Craft of Writing",
        "Paper 1 Section I: Unseen Texts",
        "Reading to Write: Transition to English Advanced",
        "Narratives that Shape our World"
      ]
    },
    {
      name: "English Studies",
      faculty: "English",
      hasComponentsReport: false,
      prelimTopics: [
        "Mandatory Module: Achieving through English / Reading to Write",
        "Elective Modules",
        "Literacy, Comprehension & Everyday Texts"
      ],
      hscTopics: [
        "Mandatory Module: Texts and Human Experiences (or Narrative & Human Experiences)",
        "Elective Modules",
        "Writing for Purpose & Practical Literacy",
        "Unseen Texts & Comprehension"
      ],
      topics: [
        "Mandatory Module: Texts and Human Experiences",
        "Elective Modules",
        "Writing for Purpose & Comprehension",
        "Preliminary: Achieving through English"
      ]
    },
    {
      name: "Mathematics Standard 2",
      faculty: "Mathematics",
      hasComponentsReport: false,
      prelimTopics: [
        "Algebra (Formulas, Equations & Linear Relationships)",
        "Measurement (Applications, Perimeter, Area, Volume, Rates & Ratios)",
        "Financial Mathematics (Earning & Managing Money)",
        "Statistical Analysis (Data Analysis & Probability)",
        "Networks (Networks & Small Graphs)"
      ],
      hscTopics: [
        "Algebra (Types of Relationships & Non-Linear Modelling)",
        "Measurement (Non-Right-Angled Trigonometry, Rates & Scale)",
        "Financial Mathematics (Investments, Loans & Annuities)",
        "Statistical Analysis (Bivariate Data & The Normal Distribution)",
        "Networks (Network Concepts, Flow & Critical Path Analysis)"
      ],
      topics: [
        "Algebra",
        "Measurement",
        "Financial Mathematics",
        "Statistical Analysis",
        "Networks"
      ]
    },
    {
      name: "Mathematics Standard 1",
      faculty: "Mathematics",
      hasComponentsReport: false,
      prelimTopics: [
        "Algebra (Formulas, Equations & Linear Relationships)",
        "Measurement (Applications, Perimeter, Area, Volume, Rates & Ratios)",
        "Financial Mathematics (Earning & Managing Money)",
        "Statistical Analysis (Data Analysis & Probability)"
      ],
      hscTopics: [
        "Algebra (Types of Relationships)",
        "Measurement (Right-Angled Trigonometry, Rates & Scale)",
        "Financial Mathematics (Investment, Depreciation & Loans)",
        "Statistical Analysis (Further Statistical Analysis)",
        "Networks (Networks & Paths)"
      ],
      topics: [
        "Algebra",
        "Measurement",
        "Financial Mathematics",
        "Statistical Analysis",
        "Networks"
      ]
    },
    {
      name: "Mathematics Advanced",
      faculty: "Mathematics",
      hasComponentsReport: false,
      prelimTopics: [
        "Functions (Working with Functions & Graph Transformations)",
        "Trigonometric Functions (Trigonometry & Measure of Angles)",
        "Calculus (Introduction to Differentiation)",
        "Exponential and Logarithmic Functions",
        "Statistical Analysis (Probability & Discrete Distributions)"
      ],
      hscTopics: [
        "Functions (Graphing Techniques & Modelling)",
        "Trigonometric Functions (Trigonometric Functions & Graphs)",
        "Calculus (Differential Calculus, Integral Calculus & Applications)",
        "Financial Mathematics (Sequences, Series & Financial Modelling)",
        "Statistical Analysis (Descriptive Statistics, Bivariate Data & Random Variables)"
      ],
      topics: [
        "Functions",
        "Trigonometric Functions",
        "Calculus",
        "Exponential & Logarithmic Functions",
        "Financial Mathematics",
        "Statistical Analysis"
      ]
    },
    {
      name: "Mathematics Extension 1",
      faculty: "Mathematics",
      hasComponentsReport: false,
      prelimTopics: [
        "Functions (Further Work with Functions & Polynomials)",
        "Trigonometric Functions (Further Trigonometric Identities & Inverse Trig)",
        "Calculus (Rates of Change)",
        "Combinatorics (Permutations, Combinations & Binomial Theorem)"
      ],
      hscTopics: [
        "Proof (Proof by Mathematical Induction)",
        "Vectors (Introduction to Vectors)",
        "Trigonometric Functions (Trigonometric Equations)",
        "Calculus (Further Calculus Skills & Applications of Calculus)",
        "Statistical Analysis (The Binomial Distribution)"
      ],
      topics: [
        "Functions & Polynomials",
        "Proof by Mathematical Induction",
        "Vectors",
        "Trigonometric Functions",
        "Combinatorics",
        "Further Calculus",
        "Statistical Analysis (Binomial Distribution)"
      ]
    },
    {
      name: "Biology",
      faculty: "Science",
      hasComponentsReport: false,
      prelimTopics: [
        "Module 1: Cells as the Basis of Life",
        "Module 2: Organisation of Living Things",
        "Module 3: Biological Diversity",
        "Module 4: Ecosystem Dynamics",
        "Working Scientifically & Depth Studies"
      ],
      hscTopics: [
        "Module 5: Heredity",
        "Module 6: Genetic Change",
        "Module 7: Infectious Disease",
        "Module 8: Non-infectious Disease and Disorders",
        "Working Scientifically & Depth Studies"
      ],
      topics: [
        "Module 1: Cells as the Basis of Life",
        "Module 2: Organisation of Living Things",
        "Module 3: Biological Diversity",
        "Module 4: Ecosystem Dynamics",
        "Module 5: Heredity",
        "Module 6: Genetic Change",
        "Module 7: Infectious Disease",
        "Module 8: Non-infectious Disease and Disorders",
        "Working Scientifically Skills"
      ]
    },
    {
      name: "Chemistry",
      faculty: "Science",
      hasComponentsReport: false,
      prelimTopics: [
        "Module 1: Properties and Structure of Matter",
        "Module 2: Introduction to Quantitative Chemistry",
        "Module 3: Reactive Chemistry",
        "Module 4: Drivers of Reactions",
        "Working Scientifically & Depth Studies"
      ],
      hscTopics: [
        "Module 5: Equilibrium and Acid Reactions",
        "Module 6: Acid/Base Reactions",
        "Module 7: Organic Chemistry",
        "Module 8: Applying Chemical Ideas",
        "Working Scientifically & Quantitative Analysis"
      ],
      topics: [
        "Module 1: Properties and Structure of Matter",
        "Module 2: Introduction to Quantitative Chemistry",
        "Module 3: Reactive Chemistry",
        "Module 4: Drivers of Reactions",
        "Module 5: Equilibrium and Acid Reactions",
        "Module 6: Acid/Base Reactions",
        "Module 7: Organic Chemistry",
        "Module 8: Applying Chemical Ideas",
        "Working Scientifically & Quantitative Analysis"
      ]
    },
    {
      name: "Physics",
      faculty: "Science",
      hasComponentsReport: false,
      prelimTopics: [
        "Module 1: Kinematics",
        "Module 2: Dynamics",
        "Module 3: Waves and Thermodynamics",
        "Module 4: Electricity and Magnetism",
        "Working Scientifically & Depth Studies"
      ],
      hscTopics: [
        "Module 5: Advanced Mechanics",
        "Module 6: Electromagnetism",
        "Module 7: The Nature of Light",
        "Module 8: From the Universe to the Atom",
        "Working Scientifically & Depth Studies"
      ],
      topics: [
        "Module 1: Kinematics",
        "Module 2: Dynamics",
        "Module 3: Waves and Thermodynamics",
        "Module 4: Electricity and Magnetism",
        "Module 5: Advanced Mechanics",
        "Module 6: Electromagnetism",
        "Module 7: The Nature of Light",
        "Module 8: From the Universe to the Atom",
        "Working Scientifically Skills"
      ]
    },
    {
      name: "Investigating Science",
      faculty: "Science",
      hasComponentsReport: false,
      prelimTopics: [
        "Module 1: Cause and Effect – Observing",
        "Module 2: Cause and Effect – Inferences and Generalisations",
        "Module 3: Scientific Models",
        "Module 4: Theories and Laws",
        "Working Scientifically & Depth Studies"
      ],
      hscTopics: [
        "Module 5: Scientific Investigations",
        "Module 6: Technologies",
        "Module 7: Fact or Fallacy?",
        "Module 8: Science and Society",
        "Working Scientifically & Depth Studies"
      ],
      topics: [
        "Module 1: Cause and Effect – Observing",
        "Module 2: Cause and Effect – Inferences and Generalisations",
        "Module 3: Scientific Models",
        "Module 4: Theories and Laws",
        "Module 5: Scientific Investigations",
        "Module 6: Technologies",
        "Module 7: Fact or Fallacy?",
        "Module 8: Science and Society"
      ]
    },
    {
      name: "Modern History",
      faculty: "HSIE",
      hasComponentsReport: false,
      prelimTopics: [
        "Investigating Modern History (The Nature of Modern History)",
        "Case Studies",
        "The Shaping of the Modern World",
        "Historical Investigation",
        "Source Analysis & Historical Concepts"
      ],
      hscTopics: [
        "Core: Power and Authority in the Modern World 1919–1946",
        "National Studies",
        "Peace and Conflict",
        "Change in the Modern World",
        "Source Analysis & Historiography"
      ],
      topics: [
        "Investigating Modern History",
        "Case Studies",
        "The Shaping of the Modern World",
        "Core: Power and Authority in the Modern World 1919–1946",
        "National Studies",
        "Peace and Conflict",
        "Change in the Modern World",
        "Source Analysis"
      ]
    },
    {
      name: "Ancient History",
      faculty: "HSIE",
      hasComponentsReport: false,
      prelimTopics: [
        "Investigating Ancient History (The Nature of Ancient History)",
        "Case Studies",
        "Features of Ancient Societies",
        "Historical Investigation",
        "Source Analysis & Archaeological Evidence"
      ],
      hscTopics: [
        "Core: Cities of Vesuvius – Pompeii and Herculaneum",
        "Ancient Societies",
        "Personalities in their Times",
        "Historical Periods",
        "Source Analysis"
      ],
      topics: [
        "Investigating Ancient History",
        "Case Studies",
        "Features of Ancient Societies",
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
      prelimTopics: [
        "Nature of Business",
        "Business Management",
        "Business Planning",
        "Business Report Writing & Case Studies"
      ],
      hscTopics: [
        "Operations",
        "Marketing",
        "Finance",
        "Human Resources",
        "Business Report Writing & Case Studies"
      ],
      topics: [
        "Nature of Business",
        "Business Management",
        "Business Planning",
        "Operations",
        "Marketing",
        "Finance",
        "Human Resources",
        "Business Report Writing & Case Studies"
      ]
    },
    {
      name: "Legal Studies",
      faculty: "HSIE",
      hasComponentsReport: false,
      prelimTopics: [
        "Part I: The Legal System",
        "Part II: The Individual and the Law",
        "Part III: Law in Practice",
        "Legal Research, Cases & Legislation"
      ],
      hscTopics: [
        "Core: Crime",
        "Core: Human Rights",
        "Options",
        "Legal Essay & Case/Legislation Integration"
      ],
      topics: [
        "Part I: The Legal System",
        "Part II: The Individual and the Law",
        "Part III: Law in Practice",
        "Core: Crime",
        "Core: Human Rights",
        "Options",
        "Legal Essay & Case/Legislation Integration"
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
        "Social & Cultural Literacy / Research Methodologies"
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
      name: "Health and Movement Science",
      faculty: "PDHPE",
      hasComponentsReport: false,
      prelimTopics: [
        "Focus Area 1: Health for Individuals and Communities",
        "Focus Area 2: The Body and Mind in Motion",
        "Collaborative Investigation",
        "Depth Studies"
      ],
      hscTopics: [
        "Focus Area 3: Health in an Australian and Global Context",
        "Focus Area 4: Training for Improved Performance",
        "Depth Studies"
      ],
      topics: [
        "Focus Area 1: Health for Individuals and Communities",
        "Focus Area 2: The Body and Mind in Motion",
        "Collaborative Investigation",
        "Focus Area 3: Health in an Australian and Global Context",
        "Focus Area 4: Training for Improved Performance",
        "Depth Studies"
      ]
    },
    {
      name: "PDHPE",
      faculty: "PDHPE",
      hasComponentsReport: false,
      prelimTopics: [
        "Core 1: Better Health for Individuals",
        "Core 2: The Body in Motion",
        "Preliminary Options"
      ],
      hscTopics: [
        "Core 1: Health Priorities in Australia",
        "Core 2: Factors Affecting Performance",
        "HSC Options"
      ],
      topics: [
        "Core 1: Better Health for Individuals",
        "Core 2: The Body in Motion",
        "Core 1: Health Priorities in Australia",
        "Core 2: Factors Affecting Performance",
        "Options"
      ]
    },
    {
      name: "Community and Family Studies (CAFS)",
      faculty: "PDHPE",
      hasComponentsReport: false,
      prelimTopics: [
        "Core: Resource Management",
        "Core: Individuals and Groups",
        "Core: Families and Communities"
      ],
      hscTopics: [
        "Core: Research Methodology (IRP)",
        "Core: Groups in Context",
        "Core: Parenting and Caring",
        "Option Module"
      ],
      topics: [
        "Resource Management",
        "Individuals and Groups",
        "Families and Communities",
        "Core: Research Methodology (IRP)",
        "Core: Groups in Context",
        "Core: Parenting and Caring",
        "Option Module"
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
      prelimTopics: [
        "Artmaking (Expressive Forms & VAPD)",
        "Art Criticism and Art History",
        "Practice, Conceptual Framework & The Frames"
      ],
      hscTopics: [
        "Artmaking: Body of Work",
        "Art Criticism & Art History: Section I (Unseen Plates)",
        "Art Criticism & Art History: Section II (Extended Response)",
        "Practice, Conceptual Framework & The Frames"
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
      prelimTopics: [
        "Improvisation, Playbuilding and Acting",
        "Elements of Production in Performance",
        "Theatrical Traditions and Performance Styles",
        "Play Script Interpretation & Logbook"
      ],
      hscTopics: [
        "Core: Australian Drama and Theatre",
        "Studies in Drama and Theatre",
        "Group Performance",
        "Individual Project"
      ],
      topics: [
        "Improvisation, Playbuilding and Acting",
        "Elements of Production in Performance",
        "Theatrical Traditions and Performance Styles",
        "Australian Drama and Theatre",
        "Studies in Drama and Theatre",
        "Group Performance",
        "Individual Project"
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
      prelimTopics: [
        "Concepts of Music",
        "Aural Skills",
        "Performance",
        "Composition",
        "Musicology"
      ],
      hscTopics: [
        "Aural Skills (Written Exam)",
        "Core Performance",
        "Elective Topics (Performance / Composition / Musicology)",
        "Concepts of Music"
      ],
      topics: [
        "Concepts of Music",
        "Aural Skills",
        "Core Performance",
        "Elective: Performance / Composition / Musicology"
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
      prelimTopics: [
        "Industry Study",
        "Design, Management and Communication",
        "Production & Industry Related Manufacturing Technologies",
        "Preliminary Project & Folio"
      ],
      hscTopics: [
        "Major Project & Management Folio",
        "Section I: Industry Specific Content",
        "Section II: Industry Study"
      ],
      topics: [
        "Industry Study",
        "Design, Management and Communication",
        "Major Project & Management Folio",
        "Section I: Industry Specific Content",
        "Section II: Industry Study"
      ]
    },
    {
      name: "Food Technology",
      faculty: "TAS",
      hasComponentsReport: false,
      prelimTopics: [
        "Food Availability and Selection",
        "Food Quality",
        "Nutrition",
        "Practical Food Preparation & Experimentation"
      ],
      hscTopics: [
        "The Australian Food Industry",
        "Food Manufacture",
        "Food Product Development",
        "Contemporary Nutrition Issues"
      ],
      topics: [
        "Food Availability and Selection",
        "Food Quality",
        "Nutrition",
        "The Australian Food Industry",
        "Food Manufacture",
        "Food Product Development",
        "Contemporary Nutrition Issues"
      ]
    },
    {
      name: "Design and Technology",
      faculty: "TAS",
      hasComponentsReport: false,
      prelimTopics: [
        "Design Theory and Practice",
        "Design Processes & Factors Affecting Design",
        "Communication, Research & CAD",
        "Preliminary Design Projects & Folios"
      ],
      hscTopics: [
        "Major Design Project (MDP) & Folio",
        "Innovation and Emerging Technologies",
        "Case Study of Innovation",
        "Written Examination (Short Answer & Extended Response)"
      ],
      topics: [
        "Design Theory and Practice",
        "Designing and Producing",
        "Major Design Project & Folio",
        "Innovation and Emerging Technologies",
        "Case Study of Innovation"
      ]
    },
    {
      name: "Engineering Studies",
      faculty: "TAS",
      hasComponentsReport: false,
      prelimTopics: [
        "Module 1: Engineering Fundamentals",
        "Module 2: Engineered Products",
        "Module 3: Braking Systems",
        "Module 4: Biomedical Engineering",
        "Engineering Mechanics, Materials & Graphics"
      ],
      hscTopics: [
        "Module 1: Civil Structures",
        "Module 2: Personal and Public Transport",
        "Module 3: Aeronautical Engineering",
        "Module 4: Telecommunications Engineering",
        "Engineering Mechanics, Materials & Technical Drawing"
      ],
      topics: [
        "Engineering Fundamentals",
        "Engineered Products",
        "Braking Systems",
        "Biomedical Engineering",
        "Civil Structures",
        "Personal and Public Transport",
        "Aeronautical Engineering",
        "Telecommunications Engineering"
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
