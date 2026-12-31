export type ArchiveCategory =
  | "All"
  | "AI / ML"
  | "LLM & Agents"
  | "Cybersecurity"
  | "Full-Stack"
  | "Systems"
  | "Research";

export interface ArchiveProject {
  id: string;
  title: string;
  domain: string;
  category: Exclude<ArchiveCategory, "All">;
  categories: Exclude<ArchiveCategory, "All">[];
  summary: string;
  highlights: string[];
  stack: string[];
  status: string;
  visibility: "Public" | "Private" | "Live Product" | "Case Study";
  previewImage?: string;
  githubUrl?: string;
  liveUrl?: string;
  caseStudyId?: string;
  flagship?: boolean;
  featuredArchive?: boolean;
  architecture?: string[];
  contribution?: string;
}

export const ARCHIVE_CATEGORIES: ArchiveCategory[] = [
  "All",
  "AI / ML",
  "LLM & Agents",
  "Cybersecurity",
  "Full-Stack",
  "Systems",
  "Research",
];

export const ENGINEERING_ARCHIVE: ArchiveProject[] = [
  // === 7 Flagship Cinematic Showcases ===
  {
    id: "queuefree",
    title: "QueueFree Technologies",
    domain: "Healthcare SaaS · Startup",
    category: "Full-Stack",
    categories: ["Full-Stack", "Systems"],
    summary:
      "Incorporated digital OPD queue management platform with QR check-in, deterministic ETA, emergency prioritization, and offline resilience.",
    highlights: ["Multi-Tenant SaaS", "EN · TA · HI", "ABDM Ready"],
    stack: ["Next.js", "TypeScript", "Real-Time Sync", "RBAC"],
    status: "Incorporated · Live",
    visibility: "Live Product",
    previewImage: "/previews/queuefree.webp",
    liveUrl: "https://queuefreehealth.com",
    caseStudyId: "queuefree",
    flagship: true,
  },
  {
    id: "parityx",
    title: "ParityX",
    domain: "Document Intelligence · NLP",
    category: "AI / ML",
    categories: ["AI / ML", "Research", "Full-Stack"],
    summary:
      "Bilingual exam QA engine combining LaBSE embeddings, Hungarian alignment, SymPy equivalence, and 173 passing tests (local README).",
    highlights: ["173/173 Tests (README)", "SymPy + LaBSE", "SHA-256 Trail"],
    stack: ["Python", "FastAPI", "LaBSE", "SymPy", "Next.js"],
    status: "Local Verified",
    visibility: "Case Study",
    previewImage: "/previews/parityx.webp",
    caseStudyId: "parityx",
    flagship: true,
  },
  {
    id: "loantrack",
    title: "LoanTrack / LoanSure",
    domain: "FinTech AI · Verification",
    category: "AI / ML",
    categories: ["AI / ML", "Full-Stack"],
    summary:
      "Post-disbursement invoice verification using PP-OCRv5 extraction, hybrid purpose matching, and duplicate receipt detection.",
    highlights: ["PP-OCRv5", "Purpose Matching", "F1 0.9091*"],
    stack: ["Python", "PP-OCRv5", "Classification", "Audit UX"],
    status: "Public Repo",
    visibility: "Public",
    previewImage: "/previews/loantrack.webp",
    githubUrl: "https://github.com/ASHIQ-003/LoanSure",
    caseStudyId: "loantrack",
    flagship: true,
  },
  {
    id: "turbofanguard",
    title: "TurbofanGuard",
    domain: "Predictive Maintenance",
    category: "Research",
    categories: ["AI / ML", "Research"],
    summary:
      "Remaining Useful Life (RUL) experimentation across NASA C-MAPSS FD001–FD004 using XGBoost and conformal uncertainty quantification.",
    highlights: ["FD001–FD004", "XGBoost", "Conformal UQ"],
    stack: ["Python", "XGBoost", "Time-Series ML", "NASA C-MAPSS"],
    status: "Public Research Repo",
    visibility: "Public",
    previewImage: "/previews/turbofanguard.webp",
    githubUrl: "https://github.com/ASHIQ-003/ML-Based-Turbofan-Engine-Health-Monitoring-RUL-Prediction",
    caseStudyId: "turbofanguard",
    flagship: true,
  },
  {
    id: "readlips",
    title: "ReadLipsProject",
    domain: "Computer Vision · Deep Learning",
    category: "Research",
    categories: ["AI / ML", "Research"],
    summary:
      "Visual-only speech recognition exploring MediaPipe lip ROI extraction and a 3D CNN + BiLSTM + CTC pipeline on the GRID corpus.",
    highlights: ["GRID Corpus", "MediaPipe ROI", "3D CNN + BiLSTM + CTC"],
    stack: ["PyTorch", "MediaPipe", "3D CNN", "BiLSTM", "CTC"],
    status: "Public Research Repo",
    visibility: "Public",
    previewImage: "/previews/readlips.webp",
    githubUrl: "https://github.com/ASHIQ-003/lip-reading-using-deep-learning",
    caseStudyId: "readlips",
    flagship: true,
  },
  {
    id: "foodbiz",
    title: "FoodBiz AI",
    domain: "Regulatory AI · Full-Stack",
    category: "Full-Stack",
    categories: ["Full-Stack", "AI / ML"],
    summary:
      "Guided FSSAI compliance decision engine classifying food businesses into Basic, State, or Central licensing tiers.",
    highlights: ["Decision Engine", "Checklist UX", "60 Tests*"],
    stack: ["Next.js", "TypeScript", "Decision Trees", "NLP"],
    status: "Prototype",
    visibility: "Case Study",
    previewImage: "/previews/foodbiz.webp",
    caseStudyId: "foodbiz",
    flagship: true,
  },
  {
    id: "organbridge",
    title: "OrganBridge",
    domain: "Healthcare Logistics",
    category: "AI / ML",
    categories: ["AI / ML", "Full-Stack", "Research"],
    summary:
      "System concept modeling time-critical organ transfer corridors, alternate routes, viability windows, and experimental ETA/risk alerts.",
    highlights: ["Route Corridors", "ETA MAE 5.75m*", "Risk Alerts"],
    stack: ["Healthcare Systems", "Route Analysis", "Full-Stack"],
    status: "Experimental Concept",
    visibility: "Case Study",
    previewImage: "/previews/organbridge.webp",
    caseStudyId: "organbridge",
    flagship: true,
  },

  // === Featured Archive & Additional Projects ===
  {
    id: "ai-defense-grid",
    title: "AI Defense Grid",
    domain: "Cybersecurity · WAF & SOC",
    category: "Cybersecurity",
    categories: ["Cybersecurity", "Systems", "AI / ML"],
    summary:
      "Web application firewall and security operations center with real-time threat detection, weighted rule scoring, autonomous IP blocking, and rate limiting.",
    highlights: ["WAF + SOC", "Weighted Scoring", "Auto IP Blocking"],
    stack: ["Reverse Proxy", "Rate Limiting", "Threat Detection", "Analytics"],
    status: "Public Repo",
    visibility: "Public",
    githubUrl: "https://github.com/ASHIQ-003/ai_security_system",
    featuredArchive: true,
    architecture: [
      "Reverse Proxy & Rate-Limiting Gateway",
      "Weighted Rule-Based Threat Scoring Engine",
      "Autonomous IP Blocking & Containment",
      "Real-Time Security Operations Analytics",
    ],
    contribution:
      "Designed and implemented the WAF/SOC architecture, rule scoring logic, and real-time threat monitoring dashboard.",
  },
  {
    id: "ai-os",
    title: "AI OS",
    domain: "Agentic Systems · Rust",
    category: "LLM & Agents",
    categories: ["LLM & Agents", "Systems", "AI / ML"],
    summary:
      "Autonomous agent runtime and OS-style interface orchestrating Planner, Executor, Critic, and Mutator agents over an event-driven Rust backend.",
    highlights: ["Rust Backend", "Multi-Agent Loop", "WebSockets"],
    stack: ["Rust", "WebSocket", "Event-Driven", "Agent Runtime"],
    status: "Public Repo",
    visibility: "Public",
    githubUrl: "https://github.com/ASHIQ-003/ai-os",
    featuredArchive: true,
    architecture: [
      "Event-Driven Rust Kernel & WebSocket Bus",
      "Planner Agent → Task Graph Decomposition",
      "Executor & Tool-Invocation Runtime",
      "Critic & Mutator Adaptive Feedback Loop",
    ],
    contribution:
      "Built the autonomous agent orchestration architecture, Rust backend runtime, and OS-style interactive interface.",
  },
  {
    id: "lora-vs-dora",
    title: "LoRA vs DoRA Study",
    domain: "LLM Fine-Tuning Research",
    category: "LLM & Agents",
    categories: ["LLM & Agents", "Research", "AI / ML"],
    summary:
      "Comparative fine-tuning pilot study of Gemma 4 E4B-IT on GSM8K across 12 primary configurations, multiple ranks, and random seeds.",
    highlights: ["Gemma 4 E4B-IT", "GSM8K", "12 Configs"],
    stack: ["PyTorch", "LoRA", "DoRA", "GSM8K", "Eval Pipeline"],
    status: "Research Study",
    visibility: "Public",
    githubUrl: "https://github.com/ASHIQ-003/LoRA-vs-DoRA-Fine-Tuning-Study-on-Gemma-4-E4B-IT",
    featuredArchive: true,
    architecture: [
      "Gemma 4 E4B-IT Base Model Setup",
      "GSM8K Mathematical Reasoning Benchmark",
      "12 Primary Configurations (LoRA vs DoRA, Multi-Rank & Seeds)",
      "Reproducible Evaluation & Comparison Pipeline",
    ],
    contribution:
      "Designed the comparative pilot experiment matrix, training configs, and reproducible evaluation pipeline.",
  },
  {
    id: "huda",
    title: "HUDA — The Guidance",
    domain: "Offline-First PWA",
    category: "Full-Stack",
    categories: ["Full-Stack"],
    summary:
      "Zero-framework Islamic PWA featuring Qur'an reader (EN/TA), MediaSession audio, gyroscope Qiblah compass, haptic Tasbih, and Service Worker offline caching.",
    highlights: ["Offline PWA", "Qiblah Gyroscope", "MediaSession Audio"],
    stack: ["HTML5", "CSS3", "Vanilla JS", "Service Worker", "Web APIs"],
    status: "Public · Local Verified",
    visibility: "Public",
    githubUrl: "https://github.com/ASHIQ-003/HUDA",
  },
  {
    id: "vm-monitoring",
    title: "VM Resource Monitoring",
    domain: "Infrastructure & Telemetry",
    category: "Systems",
    categories: ["Systems", "Full-Stack"],
    summary:
      "Real-time multi-VM monitoring platform with Python psutil agents, Flask + SQLite (WAL) ingestion, hashed per-agent API keys, stale detection, and React dashboard.",
    highlights: ["SQLite WAL", "15s Heartbeat", "Auto-Resolved Alerts"],
    stack: ["Python", "psutil", "Flask", "SQLite WAL", "React", "Recharts"],
    status: "Local Verified",
    visibility: "Private",
  },
  {
    id: "crisisbeacon",
    title: "CrisisBeacon",
    domain: "Emergency Coordination",
    category: "Full-Stack",
    categories: ["Full-Stack", "Systems"],
    summary:
      "Real-time emergency response coordination platform featuring QR-based incident reporting, automated staff assignment, triage, and Socket.io alerts.",
    highlights: ["QR Reporting", "Socket.io Live", "Staff Triage"],
    stack: ["React", "Node.js", "Socket.io", "Real-Time"],
    status: "Private Repo",
    visibility: "Private",
  },
  {
    id: "nova-backend",
    title: "NOVA Backend",
    domain: "Agentic Orchestration",
    category: "LLM & Agents",
    categories: ["LLM & Agents", "Systems"],
    summary:
      "Conversational AI backend focused on intelligent agent orchestration, tool routing, and structured multi-turn response handling.",
    highlights: ["Agent Backend", "Orchestration", "API Design"],
    stack: ["Python", "LLMs", "Backend APIs"],
    status: "Scoped / Private",
    visibility: "Private",
  },
  {
    id: "cinematic-portfolio",
    title: "This Cinematic Portfolio",
    domain: "Creative WebGL Engineering",
    category: "Systems",
    categories: ["Systems", "Full-Stack"],
    summary:
      "Custom Blender 5.3.1 → meshopt glTF → Three.js interactive film with 7 dedicated 3D assets, GPU particle portrait, Lenis/GSAP choreography, and shareable case studies.",
    highlights: ["7 Blender GLBs", "Custom GLSL", "907 KB Assets"],
    stack: ["Next.js", "Three.js", "GLSL", "Blender bpy", "GSAP", "Lenis"],
    status: "Release Candidate",
    visibility: "Case Study",
    previewImage: "/previews/turbofanguard.webp",
  },
];
