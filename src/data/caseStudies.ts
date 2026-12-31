export interface NarrativeBeat {
  step: "01" | "02" | "03" | "04";
  label: "THE PROBLEM" | "THE SOLUTION" | "THE ENGINEERING" | "OUTCOME & ROLE";
  headline: string;
  body: string;
  bullets?: string[];
}

export interface ProjectCaseStudy {
  id: string;
  accentHex: string;
  statusTag: string;
  statusKind: "live" | "research" | "concept";
  beats: [NarrativeBeat, NarrativeBeat, NarrativeBeat, NarrativeBeat];
  problemStatement: string;
  motivation: string;
  solutionSummary: string;
  architecturePipeline: string[];
  algorithmsAndTech: string[];
  myContribution: string;
  datasetsOrBenchmarks?: string;
  verifiedOutcome: string;
  challengesAndLimitations: string[];
  liveUrl?: string;
  repoUrl?: string;
  note: string;
}

export const CASE_STUDIES: Record<string, ProjectCaseStudy> = {
  queuefree: {
    id: "queuefree",
    accentHex: "#FF3B1D",
    statusTag: "INCORPORATED · LIVE",
    statusKind: "live",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "Why should waiting for care mean wasting hours?",
        body: "Patients in Indian clinics and OPDs wait in overcrowded rooms with zero visibility into when their turn will arrive.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "The queue goes digital — no app required.",
        body: "Patients scan a QR code to join, track live queue position from a mobile browser, receive alerts, and arrive closer to their consultation.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "Built for low bandwidth and real clinics.",
        body: "Multi-tenant token synchronization, deterministic ETA modeling, emergency prioritization, and simple single-tap dashboards.",
        bullets: ["Deterministic ETA & Sync", "Emergency Prioritization", "Offline Resilience · Multi-Tenant"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Founder & CTO · QueueFree Technologies",
        body: "Incorporated July 2026 in Nagapattinam, Tamil Nadu. Leading technical architecture, engineering development, and system reliability.",
      },
    ],
    problemStatement:
      "Outpatient departments (OPDs) and clinics across India rely on paper tokens or manual calling, causing unpredictable wait times, congested waiting areas, missed turns, and high stress for both patients and staff.",
    motivation:
      "Build practical healthcare infrastructure that works immediately for everyday clinics and low-end smartphones without forcing patients to download yet another app.",
    solutionSummary:
      "QueueFree provides QR-based check-in, live browser queue tracking, SMS/WhatsApp/QR notifications, emergency prioritization, receptionist token generation, and single-tap doctor calling boards — localized in English, Tamil, and Hindi.",
    architecturePipeline: [
      "QR Check-In / Receptionist Token Issue",
      "Real-Time Multi-Tenant Queue State Sync",
      "Deterministic Wait-Time Estimation (ETA)",
      "Emergency Prioritization & Alert Dispatch",
      "Single-Tap Doctor Calling & Offline Fallback",
    ],
    algorithmsAndTech: [
      "Multi-Tenant Healthcare SaaS Architecture",
      "Deterministic ETA Modeling",
      "Real-Time Queue Synchronization",
      "Emergency Prioritization Logic",
      "Role-Based Access Control (RBAC)",
      "Offline Resilience · ABDM / ABHA Readiness",
      "English, Tamil & Hindi Localization",
    ],
    myContribution:
      "As Founder & CTO of QueueFree Technologies Private Limited, I lead the product's technical architecture, end-to-end engineering development, workflow design, and reliability decisions.",
    verifiedOutcome:
      "Incorporated as QueueFree Technologies Private Limited (July 2026) with live web presence at queuefreehealth.com.",
    challengesAndLimitations: [
      "Clinic staff adoption requires minimal training and zero-friction UX.",
      "Unreliable cellular connectivity demands resilient offline/low-bandwidth sync.",
      "3D OPD walkthrough in this portfolio is an illustrative miniature representation of the token flow, not live clinic telemetry.",
    ],
    liveUrl: "https://queuefreehealth.com",
    note: "Verified company status: Incorporated (July 2026). No unverified customer counts or wait-time reduction percentages are claimed.",
  },

  parityx: {
    id: "parityx",
    accentHex: "#34D399",
    statusTag: "RESEARCH & PROTOTYPE",
    statusKind: "research",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "Silent translation errors distort exams.",
        body: "Translating technical or mathematical exam papers across languages can drop constraints or alter operators like ≥ into >.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Parallel verification before distribution.",
        body: "ParityX compares source and translated exam documents side by side, highlighting semantic drift and mathematical discrepancies for reviewers.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "LaBSE + Hungarian alignment + SymPy.",
        body: "10 deterministic invariant rules, algebraic equivalence checks, and a mechanical re-validation loop for AI-suggested fixes.",
        bullets: ["LaBSE & Hungarian Alignment", "SymPy Equivalence Checks", "173 Automated Tests (README)"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Verified against local PARITYX repo.",
        body: "README documents 102 backend, 62 ML engine, 9 frontend tests, plus an 8-case unseen benchmark blocking 5/5 critical drifts.",
      },
    ],
    problemStatement:
      "Multilingual examination papers (English Master ↔ Tamil Target) risk fatal grading discrepancies, negated constraints, or altered mathematical symbols (e.g., ≥ becoming >) before official printing and distribution.",
    motivation:
      "Build a trustworthy verification gate where AI can suggest a correction, deterministic verification checks it, a human authority decides, and a SHA-256 hash chain preserves the audit evidence.",
    solutionSummary:
      "ParityX aligns English and Tamil exam papers using NFC Unicode normalization, LaBSE embeddings, and 1-to-1 Hungarian assignment, then runs 10 deterministic invariant rules including SymPy algebraic equivalence and a Gemini advisory loop with mechanical re-validation.",
    architecturePipeline: [
      "PDF/DOCX Ingestion & NFC Unicode Normalization",
      "Question/Option Segmentation & LaBSE + Hungarian 1-to-1 Alignment",
      "10 Deterministic Invariants & SymPy Algebraic Equivalence",
      "Gemini Advisory Explanation + Mechanical Re-Validation Loop",
      "Human Sign-Off Console & HMAC-SHA256 Hash-Chain Digest",
    ],
    algorithmsAndTech: [
      "LaBSE Cross-Lingual Embeddings",
      "1-to-1 Hungarian Alignment",
      "SymPy Algebraic Equivalence",
      "10 Deterministic Invariant Rules",
      "Gemini Advisory + Re-Validation Loop",
      "HMAC-SHA256 Audit Chain · FastAPI · Next.js",
    ],
    myContribution:
      "Designed and implemented the multi-service verification pipeline, alignment heuristics, invariant engine, reviewer UI, and concurrency/integrity test suite.",
    datasetsOrBenchmarks:
      "Local PARITYX README reports: 102/102 backend tests, 62/62 ML engine tests, 9/9 frontend Vitest tests, 8/8 curated unseen benchmark cases (5/5 critical drifts blocked), and 6/6 separate-process concurrency checks.",
    verifiedOutcome:
      "Verified directly from local PARITYX/README.md (173/173 total automated tests documented across backend, ML engine, and frontend; one older summary heading in README lists 169). Cloud KMS signing & 150-pair double-blind expert benchmark are documented as pending.",
    challengesAndLimitations: [
      "Automated tests verify mechanical correctness and software contracts, not asymptotic real-world translation accuracy.",
      "Cloud KMS asymmetric signing and GCS retention remain pending institutional provisioning.",
      "Displayed exam documents in the 3D scene are illustrative samples demonstrating equation-drift detection.",
    ],
    note: "Grounded in local PARITYX/README.md. AI suggestions never bypass deterministic release gates or human sign-off.",
  },

  loantrack: {
    id: "loantrack",
    accentHex: "#38BDF8",
    statusTag: "APPLIED AI PROTOTYPE",
    statusKind: "research",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "Hard to verify how loan funds are spent.",
        body: "Manual post-disbursement invoice audits are slow and miss mismatched purchases or duplicate receipts submitted across claims.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Evidence-based utilisation review.",
        body: "LoanTrack extracts invoice fields, matches items against sanctioned loan purposes, and flags duplicates for transparent audit review.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "PP-OCRv5 + hybrid matching + dedup.",
        body: "Optical field extraction feeds hybrid sanctioned-purpose matching and duplicate receipt detection.",
        bullets: ["PP-OCRv5 Extraction", "Hybrid Purpose Matching", "Duplicate Detection F1: 0.9091*"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Auditable post-disbursement AI pipeline.",
        body: "Built to support faster, transparent human review. *F1 score is previously reported — repository verification pending.",
      },
    ],
    problemStatement:
      "After loans are disbursed for specific purposes (such as equipment or working capital), lenders must verify receipts and invoices manually — a process prone to bottlenecks, errors, and undetected duplicate claims.",
    motivation:
      "Assist compliance teams with structured evidence extraction and transparent risk signals rather than opaque black-box rejection.",
    solutionSummary:
      "LoanTrack / LoanSure ingests invoices and receipts, extracts vendor/amount/item fields via PP-OCRv5, runs hybrid purpose matching against sanctioned terms, and flags duplicate receipts for audit review.",
    architecturePipeline: [
      "Invoice / Receipt Optical Capture (PP-OCRv5)",
      "Document Classification & Region Extraction",
      "Structured Line-Item & Total Parsing",
      "Hybrid Sanctioned-Purpose Matching",
      "Duplicate Detection & Audit-Ready Risk Review",
    ],
    algorithmsAndTech: [
      "PP-OCRv5 Document Extraction",
      "Hybrid Purpose Matching",
      "Duplicate Receipt Detection",
      "Python Classification & Parsing",
      "Auditable Decision-Support Workflow",
    ],
    myContribution:
      "Designed the post-disbursement verification architecture, extraction stages, duplicate detection concept, and audit review UX.",
    datasetsOrBenchmarks: "Previously reported duplicate detection F1: 0.9091 (exact evaluation dataset/split not in this local workspace — verify against LoanTrack repository).",
    verifiedOutcome:
      "Implemented architecture and interactive 3D optical scanner demonstration using an illustrative invoice sample (INV #LT-4821).",
    challengesAndLimitations: [
      "Handwritten, crumpled, or low-light receipts degrade raw OCR field extraction.",
      "Final disbursement compliance approval always requires human verification.",
      "Invoice shown in the 3D scanner scene is strictly illustrative sample data; LoanTrack repo is not present locally for independent test re-run.",
    ],
    repoUrl: "https://github.com/ASHIQ-003/LoanSure",
    note: "Previously reported metric (F1 0.9091) included with evaluation caveat; public repo verified at ASHIQ-003/LoanSure.",
  },

  turbofanguard: {
    id: "turbofanguard",
    accentHex: "#FF3B1D",
    statusTag: "ML RESEARCH · C-MAPSS",
    statusKind: "research",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "Unplanned turbine failure is costly & unsafe.",
        body: "Aircraft engines degrade silently across flight cycles; reactive maintenance risks expensive downtime and operational hazards.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Predict Remaining Useful Life (RUL) early.",
        body: "TurbofanGuard models multi-sensor degradation trajectories to estimate remaining operating cycles before maintenance is required.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "XGBoost + conformal uncertainty on C-MAPSS.",
        body: "Multi-sensor cycle modeling across FD001–FD004 subsets with conformal uncertainty quantification.",
        bullets: ["NASA C-MAPSS FD001–FD004", "XGBoost Regression", "Conformal Uncertainty"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Disciplined predictive maintenance pipeline.",
        body: "Explored feature engineering, degradation modeling, and uncertainty intervals on public aerospace benchmark subsets.",
      },
    ],
    problemStatement:
      "Complex rotating machinery such as turbofan engines exhibits gradual multi-sensor wear. Waiting for threshold alarms leaves insufficient lead time, while replacing components too early wastes operational life.",
    motivation:
      "Apply rigorous time-series ML and conformal uncertainty quantification to real public sensor degradation benchmarks rather than toy tabular datasets.",
    solutionSummary:
      "An experimentation pipeline built around NASA's C-MAPSS FD001–FD004 turbofan degradation subsets using XGBoost regression and conformal uncertainty quantification concepts for RUL estimation.",
    architecturePipeline: [
      "NASA C-MAPSS FD001–FD004 Sensor Cycle Ingestion",
      "Noise Filtering & Sliding-Window Feature Engineering",
      "XGBoost Degradation & RUL Regression",
      "Conformal Uncertainty Quantification",
      "Uncertainty-Aware Maintenance Decision Support",
    ],
    algorithmsAndTech: [
      "Python Time-Series ML",
      "NASA C-MAPSS FD001–FD004",
      "XGBoost",
      "Conformal Uncertainty Quantification",
      "Sliding-Window Feature Engineering",
    ],
    myContribution:
      "Designed and ran the ML experimentation pipeline, data preprocessing, validation discipline, and interactive 3D cutaway visualization of engine stages.",
    datasetsOrBenchmarks: "NASA C-MAPSS (FD001–FD004 subsets) public turbofan degradation benchmark.",
    verifiedOutcome:
      "End-to-end RUL experimentation pipeline and Blender cutaway engine animation mapping sensor concepts to physical stages.",
    challengesAndLimitations: [
      "Operating-condition shifts across C-MAPSS subsets challenge generalization.",
      "The degradation curve and ± RUL visuals in the 3D HUD are explicitly labeled ILLUSTRATIVE — not certified flight-safety outputs.",
      "The Blender cutaway turbine is a stylized visual model, not a CAD-validated propulsion replica.",
    ],
    repoUrl: "https://github.com/ASHIQ-003/ML-Based-Turbofan-Engine-Health-Monitoring-RUL-Prediction",
    note: "Research experimentation using public NASA C-MAPSS benchmarks. All on-screen HUD curves are marked ILLUSTRATIVE.",
  },

  readlips: {
    id: "readlips",
    accentHex: "#60A5FA",
    statusTag: "DEEP LEARNING RESEARCH",
    statusKind: "research",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "What when audio is missing or drowned out?",
        body: "Conventional speech recognition collapses in extreme noise, silent video recordings, or accessibility contexts without usable audio.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Visual-only speech recognition.",
        body: "ReadLipsProject explores decoding spoken sequences solely from silent video frames focused on lip and jaw articulation.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "GRID + MediaPipe + 3D CNN + BiLSTM + CTC.",
        body: "MediaPipe isolates the lip ROI on GRID video frames for spatiotemporal convolutions, BiLSTM context, and CTC decoding.",
        bullets: ["GRID Dataset · MediaPipe", "3D CNN + BiLSTM", "CTC Sequence Decoding"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Hands-on spatiotemporal deep learning.",
        body: "Built to master end-to-end video preprocessing, lip localization, and sequence-to-sequence neural architectures in PyTorch.",
      },
    ],
    problemStatement:
      "Speech recognition systems rely heavily on acoustic signals. In silent video, heavy ambient noise, or assistive communication scenarios, extracting linguistic meaning purely from visual lip movement remains a challenging computer vision problem.",
    motivation:
      "Build and understand a complete visual speech pipeline combining spatial feature extraction with temporal sequence decoding.",
    solutionSummary:
      "A PyTorch deep learning workflow using the GRID corpus and MediaPipe facial landmark detection to isolate the mouth region of interest (ROI), extract spatiotemporal features via a 3D CNN, model context with a BiLSTM, and decode sequences via CTC loss.",
    architecturePipeline: [
      "GRID Corpus Silent Video Ingestion (T-2..T0)",
      "MediaPipe Facial Landmarks & Lip ROI Crop",
      "3D CNN Spatiotemporal Feature Extraction",
      "BiLSTM Bidirectional Temporal Modeling",
      "CTC (Connectionist Temporal Classification) Decoding",
    ],
    algorithmsAndTech: [
      "PyTorch Deep Learning",
      "GRID Dataset",
      "MediaPipe Lip ROI Extraction",
      "3D Convolutional Neural Networks (3D CNN)",
      "Bidirectional LSTM (BiLSTM)",
      "CTC Decoding",
    ],
    myContribution:
      "Implemented the video preprocessing workflow, MediaPipe lip ROI extraction, and spatiotemporal 3D CNN + BiLSTM + CTC modeling architecture.",
    datasetsOrBenchmarks: "GRID audiovisual sentence corpus (visual-only frames).",
    verifiedOutcome:
      "Working deep learning research pipeline and sculpted 3D bust animation demonstrating silent-speech lip tracking and stage-by-stage decoding.",
    challengesAndLimitations: [
      "Viseme ambiguity (sounds that look identical on the lips, e.g., /p/, /b/, /m/) limits visual-only accuracy.",
      "Lighting variations, head pose changes, and camera frame rate strongly impact lip ROI stability.",
      "3D head sculpture is an illustrative visualization, not a biometric scan or live webcam inference feed.",
    ],
    repoUrl: "https://github.com/ASHIQ-003/lip-reading-using-deep-learning",
    note: "Architecture accurately reflects 3D CNN + BiLSTM + CTC (not BiGRU). No fabricated WER/accuracy percentages claimed.",
  },

  foodbiz: {
    id: "foodbiz",
    accentHex: "#FB923C",
    statusTag: "FULL-STACK & REGULATORY AI",
    statusKind: "concept",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "FSSAI rules overwhelm small food founders.",
        body: "First-time food entrepreneurs struggle to determine whether they need Basic Registration, State, or Central FSSAI licensing.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Guided compliance pathways in plain English.",
        body: "FoodBiz AI maps a business's type, scale, and operational traits into clear FSSAI classification steps and checklists.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "FSSAI decision engine & rule branching.",
        body: "Structured decision trees turn dense regulatory rules into deterministic pathways, backed by automated test coverage.",
        bullets: ["FSSAI Decision Engine", "Basic · State · Central Tiers", "60 Passing Tests (Reported)*"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Full-stack decision-support assistant.",
        body: "Built as a Next.js decision-support app. *60 passing tests previously reported — re-verification against repo recommended.",
      },
    ],
    problemStatement:
      "Indian food businesses must navigate tiered FSSAI licensing, labeling, and safety requirements. For small kitchens, cloud kitchens, and home bakers, interpreting official rule documents is confusing and time-consuming.",
    motivation:
      "Translate dense regulatory requirements into a clear, interactive pathway that reduces friction for emerging food entrepreneurs.",
    solutionSummary:
      "FoodBiz AI acts as a compliance assistant that classifies business inputs through structured decision pathways (Basic Registration, State License, Central License) and outputs tailored requirement checklists.",
    architecturePipeline: [
      "Food Business Intake (Category, Scale, Turnover)",
      "Conditional Regulatory Classification Engine",
      "FSSAI Tier Mapping (Basic / State / Central)",
      "Tailored Documentation & Labeling Checklist",
      "Accessible Regulatory Q&A Assistance",
    ],
    algorithmsAndTech: [
      "Decision-Tree Regulatory Logic",
      "NLP / Guided Q&A Flow",
      "Full-Stack Web Application",
      "Structured Compliance Modeling",
    ],
    myContribution:
      "Designed the regulatory decision tree structure, user intake flow, full-stack prototype concept, and miniature cloud-kitchen 3D visualization.",
    verifiedOutcome:
      "Interactive decision-support concept and Blender miniature kitchen diorama illustrating physical business traits mapping to FSSAI tiers.",
    challengesAndLimitations: [
      "Regulatory thresholds and state-level nuances can change and must be verified against official FSSAI portals.",
      "Intended as informational guidance, not formal legal or compliance certification.",
    ],
    note: "Informational decision-support prototype; always confirm licensing directly on official FSSAI portals.",
  },

  organbridge: {
    id: "organbridge",
    accentHex: "#34D399",
    statusTag: "HEALTHCARE SYSTEMS CONCEPT",
    statusKind: "concept",
    beats: [
      {
        step: "01",
        label: "THE PROBLEM",
        headline: "Every minute matters in organ transport.",
        body: "Time-critical organ transfers depend on tightly coordinated hospital handoffs, route timing, and rapid risk awareness.",
      },
      {
        step: "02",
        label: "THE SOLUTION",
        headline: "Corridor timing & risk visibility.",
        body: "OrganBridge models donor-to-recipient transfer corridors, alternate routes, and handoff checkpoints under strict viability windows.",
      },
      {
        step: "03",
        label: "THE ENGINEERING",
        headline: "Route analysis, ETA & early warnings.",
        body: "Models primary/alternate corridors, ETA estimation, and risk prediction inside tight organ viability windows.",
        bullets: ["ETA MAE: 5.75 min (Exp.)*", "Risk Prediction & Alerts", "Handoff Checkpoint Tracking"],
      },
      {
        step: "04",
        label: "OUTCOME & ROLE",
        headline: "Experimental healthcare logistics system.",
        body: "Concept & experimental modeling. *5.75 min ETA MAE is previously reported — verify evaluation dataset & split.",
      },
    ],
    problemStatement:
      "Organ transplantation requires moving viable organs between donor and recipient hospitals inside narrow time windows where traffic delays, unclear handoffs, or fragmented communication introduce serious risk.",
    motivation:
      "Explore how clear spatial visualization and risk-aware decision support can assist dispatch teams during high-pressure transfers.",
    solutionSummary:
      "A system architecture concept visualizing primary and alternate transit corridors between donor and recipient hospitals, surfacing transfer milestones and illustrative time-window risk alerts.",
    architecturePipeline: [
      "Donor Hospital Dispatch & Viability Timer",
      "Primary & Alternate Corridor Route Modeling",
      "Live Transit Position & ETA Tracking Concept",
      "Handoff Checkpoint & Risk Factor Surfacing",
      "Recipient Operating Room Readiness Sync",
    ],
    algorithmsAndTech: [
      "Healthcare Logistics System Architecture",
      "Route & ETA Modeling Concepts",
      "Risk-Factor Visualization",
      "Full-Stack Decision-Support UI",
    ],
    myContribution:
      "Designed the coordination architecture, corridor visualization concept, risk-window framing, and 3D urban transit diorama.",
    verifiedOutcome:
      "System architecture concept and interactive 3D urban hospital corridor simulation with animated transport tracking.",
    challengesAndLimitations: [
      "Real-world deployment would require integration with certified medical dispatch networks, live traffic APIs, and hospital authorities.",
      "The 3D city, route times, and ambulance simulation are strictly illustrative conceptual visuals.",
    ],
    note: "Healthcare logistics architecture concept — not deployed in live clinical dispatch.",
  },
};
