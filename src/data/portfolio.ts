export interface ProjectItem {
  id: string;
  index: string;
  category: string;
  titlePrimary: string;
  titleSecondary?: string;
  subtitle: string;
  description: string;
  highlights: string[];
  stack: string[];
  visualType:
    | "queuefree"
    | "parityx"
    | "loantrack"
    | "turbofanguard"
    | "readlips"
    | "foodbiz"
    | "organbridge";
  liveUrl?: string;
  repoUrl?: string;
  featured?: boolean;
  statusLabel?: string;
}

export interface CapabilityItem {
  index: string;
  title: string;
  description: string;
  tags: string[];
}

export interface ExperienceItem {
  period: string;
  role: string;
  org: string;
  detail: string;
  type: "Founder" | "Education" | "Experience" | "Recognition";
  pendingConfirmation?: boolean;
}

export const PORTFOLIO = {
  identity: {
    firstName: "ASHIQ",
    shortName: "ASHIQ RAHMAN",
    fullName: "Ashiq Rahman S",
    tagline: "FOUNDER. ENGINEER. INNOVATOR.",
    heroSubtitle: "Founder & CTO · AI/ML Engineer",
    heroWordmark: "PORTFOLIO",
    email: "sashiqrahman003@gmail.com",
    location: "Chennai / Nagapattinam, India",
    availability: "AVAILABLE FOR COLLABORATION & ADVISORY",
    focusSummary: "Applied AI/ML · Document Intelligence · Healthcare SaaS",
    github: "https://github.com/ASHIQ-003",
    linkedin: "https://www.linkedin.com/in/ashiq-rahman-s-48a550314",
    company: "QueueFree Technologies Private Limited",
    companyUrl: "https://queuefreehealth.com",
  },

  nav: [
    { id: "home", label: "HOME" },
    { id: "about", label: "ABOUT" },
    { id: "capabilities", label: "CAPABILITIES" },
    { id: "projects", label: "PROJECTS" },
    { id: "play", label: "PLAY" },
    { id: "contact", label: "CONTACT" },
  ],

  intro: {
    eyebrow: "ABOUT ME",
    heading: "Intro",
    statement:
      "I build intelligent systems that solve meaningful real-world problems—from hospital queue infrastructure powering outpatient care to document intelligence, predictive maintenance, and deep learning vision pipelines. As Founder & CTO of QueueFree Technologies, I focus on engineering products that survive real users, imperfect data, and production constraints.",
  },

  stack: {
    eyebrow: "THE STACK",
    rowOne: [
      "Python",
      "TypeScript",
      "PyTorch",
      "Next.js",
      "FastAPI",
      "Deep Learning",
      "Computer Vision",
      "NLP",
      "Document AI",
      "Scikit-Learn",
      "SQL",
      "React",
    ],
    rowTwo: [
      "Three.js",
      "GLSL Shaders",
      "Node.js",
      "Tailwind CSS",
      "REST APIs",
      "Time-Series ML",
      "Data Pipelines",
      "OCR & Extraction",
      "System Design",
      "Git",
      "Cloud Deploy",
      "GSAP",
    ],
  },

  capabilities: {
    eyebrow: "WHAT I BUILD",
    headingLines: ["WHAT I", "BUILD"],
    items: [
      {
        index: "01",
        title: "HEALTHCARE SAAS & REAL-TIME INFRASTRUCTURE",
        description:
          "Live digital queue management, appointment orchestration, low-bandwidth mobile tracking, and ABDM-compatible workflows engineered for Indian OPDs and clinics.",
        tags: ["QueueFree", "Real-Time Sync", "Offline Resilience", "Multi-Language"],
      },
      {
        index: "02",
        title: "APPLIED MACHINE LEARNING & PREDICTIVE ANALYTICS",
        description:
          "Sensor degradation modeling, remaining useful life estimation, evaluation pipelines, and uncertainty-aware ML built on real industrial datasets like NASA C-MAPSS.",
        tags: ["NASA C-MAPSS", "Time-Series", "Uncertainty", "Evaluation"],
      },
      {
        index: "03",
        title: "DOCUMENT INTELLIGENCE & VERIFICATION SYSTEMS",
        description:
          "Automated extraction, multilingual semantic alignment, mathematical consistency checks, purpose matching, and discrepancy detection across complex high-stakes records.",
        tags: ["ParityX", "LoanTrack", "Semantic Alignment", "Risk Review"],
      },
      {
        index: "04",
        title: "DEEP LEARNING, VISION & SEQUENCE MODELING",
        description:
          "Visual-only speech recognition and spatiotemporal neural architectures handling video preprocessing, lip ROI extraction, and sequence prediction.",
        tags: ["ReadLipsProject", "Video Preprocessing", "Spatiotemporal NN"],
      },
      {
        index: "05",
        title: "FULL-STACK ENGINEERING & DECISION-SUPPORT AI",
        description:
          "End-to-end production web applications, regulatory intelligence assistants, and logistics coordination systems built with TypeScript, Next.js, and Python.",
        tags: ["FoodBiz AI", "OrganBridge", "Next.js", "Python"],
      },
    ] satisfies CapabilityItem[],
  },

  projectsSection: {
    eyebrow: "SELECTED WORK · PRODUCTION & RESEARCH SYSTEMS",
    headingLines: ["FEATURED", "ENGINEERING"],
  },

  projects: [
    {
      id: "queuefree",
      index: "01 / 07",
      category: "FLAGSHIP STARTUP · HEALTHCARE SAAS",
      titlePrimary: "QUEUEFREE",
      titleSecondary: "Technologies",
      subtitle: "Digital queue management & OPD flow infrastructure for Indian healthcare.",
      description:
        "Built and incorporated QueueFree Technologies Private Limited (July 2026) to eliminate overcrowded clinic and hospital waiting rooms. Patients track live queue positions and wait times straight from a mobile browser with no app download required, supported by SMS, QR, and WhatsApp alerts, single-tap doctor and receptionist dashboards, Tamil/Hindi/English localization, ABDM/ABHA readiness, and low-bandwidth offline resilience.",
      highlights: [
        "No-app live mobile queue tracking via QR & browser",
        "Receptionist token generation + single-tap doctor calling",
        "English, Tamil & Hindi support with offline resilience",
      ],
      stack: ["Healthcare SaaS", "Real-Time Queueing", "ABDM / ABHA", "Founder & CTO"],
      visualType: "queuefree",
      liveUrl: "https://queuefreehealth.com",
      featured: true,
      statusLabel: "INCORPORATED · LIVE",
    },
    {
      id: "parityx",
      index: "02 / 07",
      category: "DOCUMENT INTELLIGENCE · VERIFICATION",
      titlePrimary: "PARITYX",
      subtitle: "Multilingual examination translation verification system.",
      description:
        "Automated document intelligence workflow designed to compare translated examination papers against source versions. Combines semantic alignment, mathematical notation verification, and discrepancy flagging so reviewers can pinpoint meaning drift, omitted constraints, or altered equations before distribution.",
      highlights: [
        "Parallel source-to-target segment alignment",
        "Mathematical expression & symbol parity verification",
        "Human-in-the-loop discrepancy flagging view",
      ],
      stack: ["Document AI", "Semantic Alignment", "NLP", "Python"],
      visualType: "parityx",
    },
    {
      id: "loantrack",
      index: "03 / 07",
      category: "FINTECH AI · DECISION SUPPORT",
      titlePrimary: "LOANTRACK",
      titleSecondary: "/ LoanSure",
      subtitle: "Evidence-based loan utilisation verification and risk review system.",
      description:
        "Verification pipeline engineered to review post-disbursement loan evidence with structured precision. Handles document extraction, classification, purpose matching against sanctioned terms, duplicate detection, and transparent risk-review signals for faster, auditable decision support.",
      highlights: [
        "Automated invoice & receipt extraction + classification",
        "Sanctioned-purpose matching & duplicate flagging",
        "Structured risk-review audit trail",
      ],
      stack: ["OCR & Extraction", "Classification", "Risk Review", "Python"],
      visualType: "loantrack",
    },
    {
      id: "turbofanguard",
      index: "04 / 07",
      category: "PREDICTIVE MAINTENANCE · TIME-SERIES ML",
      titlePrimary: "TURBOFANGUARD",
      subtitle: "Remaining useful life estimation using NASA C-MAPSS turbofan datasets.",
      description:
        "Machine learning experimentation pipeline exploring multi-sensor degradation patterns in aircraft turbofan engines. Focuses on disciplined validation, RUL prediction modeling, and uncertainty quantification to support proactive maintenance decisions rather than reactive failures.",
      highlights: [
        "Trained & evaluated on NASA C-MAPSS sensor benchmarks",
        "Degradation trajectory modeling across engine cycles",
        "Uncertainty-aware remaining useful life estimation",
      ],
      stack: ["NASA C-MAPSS", "Time-Series ML", "Uncertainty", "Python"],
      visualType: "turbofanguard",
    },
    {
      id: "readlips",
      index: "05 / 07",
      category: "DEEP LEARNING · COMPUTER VISION",
      titlePrimary: "READLIPS",
      titleSecondary: "Project",
      subtitle: "Visual-only speech recognition using spatiotemporal deep learning.",
      description:
        "Explores decoding spoken sequences solely from silent video frames. Integrates video preprocessing, mouth region-of-interest extraction, spatiotemporal feature modeling, and sequence prediction to transcribe speech patterns without relying on audio signals.",
      highlights: [
        "Video frame normalization & lip ROI localization",
        "Spatiotemporal feature extraction architecture",
        "Visual-only sequence decoding pipeline",
      ],
      stack: ["Deep Learning", "Computer Vision", "Sequence Models", "PyTorch"],
      visualType: "readlips",
    },
    {
      id: "foodbiz",
      index: "06 / 07",
      category: "REGULATORY AI · COMPLIANCE ASSISTANT",
      titlePrimary: "FOODBIZ AI",
      subtitle: "FSSAI regulatory intelligence & compliance assistance for Indian food businesses.",
      description:
        "Decision-support assistant designed to help food entrepreneurs navigate complex Indian FSSAI licensing, labeling, and operational compliance requirements. Structures regulatory pathways into actionable checklists and clear rule lookups.",
      highlights: [
        "Structured FSSAI compliance pathway mapping",
        "Business-type licensing & checklist guidance",
        "Accessible regulatory Q&A flow",
      ],
      stack: ["Regulatory AI", "Decision Trees", "Full-Stack", "NLP"],
      visualType: "foodbiz",
    },
    {
      id: "organbridge",
      index: "07 / 07",
      category: "HEALTHCARE LOGISTICS · DECISION SUPPORT",
      titlePrimary: "ORGANBRIDGE",
      subtitle: "Intelligent organ transportation coordination and risk decision-support system.",
      description:
        "System architecture concept supporting time-critical organ transport coordination between donor and recipient hospitals. Visualizes transfer corridor timing, handoff checkpoints, and operational risk factors to assist dispatch teams under tight viability windows.",
      highlights: [
        "Time-window aware corridor visualization",
        "Donor-to-recipient hospital handoff modeling",
        "Transport risk factor surfacing",
      ],
      stack: ["Healthcare Systems", "Logistics AI", "Decision Support", "Full-Stack"],
      visualType: "organbridge",
    },
  ] satisfies ProjectItem[],

  journey: {
    eyebrow: "EDUCATION & JOURNEY",
    heading: "Built in public, shipped with discipline.",
    items: [
      {
        period: "JUL 2026 — PRESENT",
        role: "Founder & CTO",
        org: "QueueFree Technologies Private Limited",
        detail:
          "Co-founded and incorporated digital OPD queue management & appointment infrastructure for Indian clinics and hospitals. Registered in Nagapattinam, Tamil Nadu.",
        type: "Founder",
      },
      {
        period: "2024 — 2028",
        role: "B.Tech CSE — Artificial Intelligence & Data Science",
        org: "Hindustan Institute of Technology and Science, Chennai",
        detail:
          "Undergraduate focus on machine learning, deep learning, data systems, and applied software engineering.",
        type: "Education",
      },
      {
        period: "JUN — JUL 2025",
        role: "Software / Engineering Intern",
        org: "Amiecart Technologies",
        detail: "Industry internship experience across applied product development.",
        type: "Experience",
        pendingConfirmation: true,
      },
      {
        period: "2026",
        role: "Finalist — MedVision Ideathon 2026",
        org: "SRM University",
        detail: "Healthcare innovation & AI problem-solving finalist.",
        type: "Recognition",
        pendingConfirmation: true,
      },
      {
        period: "2025 — 2026",
        role: "Synk-F Ideathon & Industry Institution Summit 7.0",
        org: "KCG College of Technology & Ecosystem Events",
        detail: "Active participation in technical ideathons and industry-academia summits.",
        type: "Recognition",
        pendingConfirmation: true,
      },
    ] satisfies ExperienceItem[],
  },

  playground: {
    eyebrow: "INTERACTIVE MINI-GAME",
    heading: "BREAK IT IF YOU CAN",
    subtitle: "Some blocks break clean. Clear the typography with the vermilion paddle.",
    phrase: "AI THAT SHIPS",
    tagLeft: "DESTRUCTIBLE DOT-MATRIX CANVAS",
    hint: "Drag, move mouse, or use ← / → keys",
  },

  contact: {
    eyebrow: "AVAILABLE FOR COLLABORATION & ADVISORY",
    headingLines: ["LET'S BUILD", "WHAT'S", "NEXT."],
    description:
      "Interested in applied AI engineering, healthcare SaaS infrastructure, or building ambitious technical products from zero to one? Let's talk.",
    primaryCta: "Start a conversation",
    secondaryCta: "Copy email",
    copiedLabel: "Email copied",
    copyright: "© 2026 Ashiq Rahman S. All rights reserved.",
  },
} as const;
