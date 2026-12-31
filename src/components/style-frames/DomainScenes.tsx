"use client";

import { useEffect, useRef } from "react";

/**
 * 4. PARITYX — Spatial Bilingual Document Planes + Semantic Alignment Splines
 */
export function ParityXSpatialScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden p-6 sm:p-10">
      <svg viewBox="0 0 900 420" className="h-full w-full max-w-5xl" aria-label="ParityX spatial bilingual document alignment">
        <defs>
          <linearGradient id="px-beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {/* Left Angled Document Plane (English Source) */}
        <g transform="translate(60,40)">
          <polygon points="0,20 270,0 270,320 0,340" fill="#09090b" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <text x="24" y="42" fill="#71717a" fontSize="11" fontFamily="monospace">SOURCE PAPER · EN</text>
          <rect x="24" y="72" width="220" height="44" rx="3" fill="rgba(16,185,129,0.12)" stroke="rgba(16,185,129,0.45)" />
          <text x="36" y="98" fill="#e4e4e7" fontSize="12" fontFamily="monospace">Q12. Evaluate ∫ eˣ dx</text>
          <rect x="24" y="142" width="220" height="44" rx="3" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.18)" />
          <text x="36" y="168" fill="#e4e4e7" fontSize="12" fontFamily="monospace">Eq: f(x) = ∑ xⁿ / n!</text>
          <rect x="24" y="212" width="220" height="44" rx="3" fill="rgba(255,59,29,0.14)" stroke="rgba(255,59,29,0.75)" />
          <text x="36" y="238" fill="#ff6b52" fontSize="11.5" fontFamily="monospace">Bound: strictly exclusive</text>
        </g>

        {/* Right Angled Document Plane (Translated Target) */}
        <g transform="translate(570,40)">
          <polygon points="0,0 270,20 270,340 0,320" fill="#09090b" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <text x="24" y="42" fill="#71717a" fontSize="11" fontFamily="monospace">TRANSLATED · TARGET</text>
          <rect x="24" y="72" width="220" height="44" rx="3" fill="rgba(16,185,129,0.12)" stroke="rgba(16,185,129,0.45)" />
          <text x="36" y="98" fill="#6ee7b7" fontSize="12" fontFamily="monospace">✓ Semantic Parity</text>
          <rect x="24" y="142" width="220" height="44" rx="3" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.18)" />
          <text x="36" y="168" fill="#e4e4e7" fontSize="12" fontFamily="monospace">✓ Symbolic Math AST</text>
          <rect x="24" y="212" width="220" height="44" rx="3" fill="rgba(255,59,29,0.18)" stroke="#ff3b1d" />
          <text x="36" y="238" fill="#ff563a" fontSize="11.5" fontFamily="monospace">! Constraint Omitted</text>
        </g>

        {/* Curved Semantic Alignment Splines Connecting Layers */}
        <path d="M 330 134 C 420 134, 480 134, 570 134" fill="none" stroke="url(#px-beam)" strokeWidth="1.8" />
        <path d="M 330 204 C 420 204, 480 204, 570 204" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d="M 330 274 C 420 274, 480 274, 570 274" fill="none" stroke="#ff3b1d" strokeWidth="2.4" />
        <circle cx="450" cy="274" r="7" fill="#000000" stroke="#ff3b1d" strokeWidth="2.5" />
        <text x="450" y="302" textAnchor="middle" fill="#ff563a" fontSize="10" fontFamily="monospace">DISCREPANCY DETECTED</text>
      </svg>
    </div>
  );
}

/**
 * 5. LOANTRACK — Exploded 3D Isometric Invoice Disassembly
 */
export function LoanTrackExplodedScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden p-4 sm:p-8">
      <svg viewBox="0 0 880 440" className="h-full w-full max-w-4xl" aria-label="LoanTrack exploded invoice OCR and verification layers">
        {/* Layer 1 (Bottom): Raw Scanned Invoice Sheet */}
        <g transform="translate(150,275)">
          <polygon points="0,45 290,0 580,45 290,90" fill="#0b0b0e" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <text x="290" y="50" textAnchor="middle" fill="#a1a1aa" fontSize="12" fontFamily="monospace">
            LAYER 01 · RAW DISBURSEMENT INVOICE ARTIFACT
          </text>
        </g>

        {/* Vertical Extraction Rays */}
        {[240, 440, 640].map((x) => (
          <line key={x} x1={x} y1="305" x2={x} y2="115" stroke="rgba(255,59,29,0.28)" strokeDasharray="3 4" />
        ))}

        {/* Layer 2 (Middle): Extracted OCR Bounding Regions */}
        <g transform="translate(150,165)">
          <polygon points="0,45 290,0 580,45 290,90" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" />
          <rect x="120" y="34" width="110" height="22" rx="2" fill="rgba(255,59,29,0.2)" stroke="#ff3b1d" />
          <text x="175" y="49" textAnchor="middle" fill="#ffffff" fontSize="10" fontFamily="monospace">VENDOR OCR</text>
          <rect x="245" y="34" width="100" height="22" rx="2" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.5)" />
          <text x="295" y="49" textAnchor="middle" fill="#ffffff" fontSize="10" fontFamily="monospace">AMOUNT</text>
          <rect x="360" y="34" width="110" height="22" rx="2" fill="rgba(16,185,129,0.16)" stroke="#10b981" />
          <text x="415" y="49" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontFamily="monospace">PURPOSE TAG</text>
        </g>

        {/* Layer 3 (Top): Verification & Duplicate Audit Gate */}
        <g transform="translate(150,55)">
          <polygon points="0,45 290,0 580,45 290,90" fill="rgba(255,59,29,0.08)" stroke="#ff3b1d" strokeWidth="1.5" />
          <text x="290" y="50" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
            LAYER 03 · PURPOSE MATCH + DUPLICATE HASH AUDIT GATE
          </text>
        </g>
      </svg>
    </div>
  );
}

/**
 * 6. READLIPS — Animated 68-Point Facial/Lip Landmark Mesh & Sequence Decoder
 */
export function ReadLipsSpatialScene() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let inView = false;
    let rafId = 0;
    const obs = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
    });
    obs.observe(canvas);

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect?.width ?? 900));
      const h = Math.max(300, Math.floor(rect?.height ?? 440));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const start = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!inView || document.hidden) return;
      const t = (now - start) / 1000;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.34;
      const cy = h * 0.52;
      const sc = Math.min(w, h) * 0.36;

      // Facial contour landmark mesh
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      const jawPts: [number, number][] = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * 0.12 + (i / 12) * Math.PI * 0.76;
        jawPts.push([cx + Math.cos(a) * sc * 0.78, cy - sc * 0.1 + Math.sin(a) * sc * 0.95]);
      }
      ctx.beginPath();
      jawPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      // Animated vermilion Lip ROI landmarks (16 points forming speaking mouth aperture)
      const open = 0.12 + Math.abs(Math.sin(t * 2.6)) * 0.22;
      const lipPts: [number, number][] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        lipPts.push([cx + Math.cos(a) * sc * 0.32, cy + sc * 0.34 + Math.sin(a) * sc * open]);
      }
      ctx.strokeStyle = "#ff3b1d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      lipPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.stroke();

      lipPts.forEach(([x, y]) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Temporal Feature Bars & Sequence Prediction on Right
      const rx = w * 0.56;
      const rw = w * 0.34;
      ctx.font = "500 10px monospace";
      ctx.fillStyle = "#71717a";
      ctx.fillText("SPATIOTEMPORAL FEATURE ACTIVATION", rx, h * 0.28);

      for (let c = 0; c < 14; c++) {
        const barH = (0.25 + 0.7 * Math.abs(Math.sin(t * 3.1 + c * 0.6))) * 74;
        ctx.fillStyle = c === Math.floor((t * 4) % 14) ? "#ff3b1d" : "rgba(255,255,255,0.28)";
        ctx.fillRect(rx + c * (rw / 14), h * 0.54 - barH, rw / 18, barH);
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillText("VISUAL SEQUENCE DECODING → [ T O K E N S ]", rx, h * 0.68);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" aria-label="ReadLips facial landmark and temporal feature pipeline" />;
}

/**
 * 7. ORGANBRIDGE — 3D Topographic Transport Corridor & Risk/ETA Arc
 */
export function OrganBridgeTerrainScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden p-4 sm:p-8">
      <svg viewBox="0 0 900 420" className="h-full w-full max-w-5xl" aria-label="OrganBridge 3D terrain transport corridor">
        {/* Perspective Topographic Grid */}
        {[190, 225, 260, 295, 330, 365].map((y, idx) => (
          <line
            key={y}
            x1={120 - idx * 18}
            y1={y}
            x2={780 + idx * 18}
            y2={y}
            stroke="rgba(255,255,255,0.07)"
          />
        ))}
        {[180, 300, 450, 600, 720].map((x) => (
          <line key={x} x1={x} y1="190" x2={450 + (x - 450) * 1.38} y2="365" stroke="rgba(255,255,255,0.06)" />
        ))}

        {/* Elevated Transport Trajectory Arc */}
        <path
          d="M 160 300 Q 450 75 740 250"
          fill="none"
          stroke="rgba(255,59,29,0.28)"
          strokeWidth="6"
        />
        <path
          d="M 160 300 Q 450 75 740 250"
          fill="none"
          stroke="#ff3b1d"
          strokeWidth="2.5"
        />

        {/* Animated Transit Beacon */}
        <circle r="6" fill="#ffffff" stroke="#ff3b1d" strokeWidth="2.5">
          <animateMotion dur="3.6s" repeatCount="indefinite" path="M 160 300 Q 450 75 740 250" />
        </circle>

        {/* Corridor Nodes */}
        <circle cx="160" cy="300" r="8" fill="#000000" stroke="#ffffff" strokeWidth="2.5" />
        <text x="160" y="330" textAnchor="middle" fill="#e4e4e7" fontSize="11" fontFamily="monospace">DONOR HOSPITAL</text>

        <circle cx="450" cy="186" r="6" fill="#000000" stroke="#ff3b1d" strokeWidth="2.5" />
        <text x="450" y="164" textAnchor="middle" fill="#ff563a" fontSize="11" fontFamily="monospace">TRANSIT &amp; VIABILITY CHECK</text>

        <circle cx="740" cy="250" r="8" fill="#000000" stroke="#ffffff" strokeWidth="2.5" />
        <text x="740" y="280" textAnchor="middle" fill="#e4e4e7" fontSize="11" fontFamily="monospace">RECIPIENT CENTER</text>
      </svg>
    </div>
  );
}

/**
 * 8. FOODBIZ AI — Spatial Regulatory Decision Tree
 */
export function FoodBizSpatialTreeScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden p-4 sm:p-8">
      <svg viewBox="0 0 900 400" className="h-full w-full max-w-4xl" aria-label="FoodBiz AI spatial FSSAI regulatory decision tree">
        {/* Tree Edges */}
        <path d="M 450 70 C 450 130, 210 120, 210 185" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
        <path d="M 450 70 C 450 130, 450 120, 450 185" fill="none" stroke="#ff3b1d" strokeWidth="2.4" />
        <path d="M 450 70 C 450 130, 690 120, 690 185" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />

        <path d="M 450 225 C 450 270, 320 270, 320 320" fill="none" stroke="#ff3b1d" strokeWidth="2" />
        <path d="M 450 225 C 450 270, 580 270, 580 320" fill="none" stroke="#ff3b1d" strokeWidth="2" />

        {/* Root Node */}
        <rect x="330" y="34" width="240" height="38" rx="4" fill="#0d0d10" stroke="#ffffff" />
        <text x="450" y="57" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontFamily="monospace">FOOD BUSINESS PROFILE</text>

        {/* Tier Nodes */}
        <rect x="125" y="185" width="170" height="38" rx="4" fill="#09090b" stroke="rgba(255,255,255,0.25)" />
        <text x="210" y="208" textAnchor="middle" fill="#a1a1aa" fontSize="11" fontFamily="monospace">BASIC REG.</text>

        <rect x="365" y="185" width="170" height="38" rx="4" fill="#1a0907" stroke="#ff3b1d" strokeWidth="1.8" />
        <text x="450" y="208" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="monospace">STATE LICENSE</text>

        <rect x="605" y="185" width="170" height="38" rx="4" fill="#09090b" stroke="rgba(255,255,255,0.25)" />
        <text x="690" y="208" textAnchor="middle" fill="#a1a1aa" fontSize="11" fontFamily="monospace">CENTRAL LICENSE</text>

        {/* Outcome Compliance Leaves */}
        <rect x="210" y="320" width="220" height="38" rx="4" fill="#0d0d10" stroke="rgba(255,59,29,0.5)" />
        <text x="320" y="343" textAnchor="middle" fill="#e4e4e7" fontSize="10.5" fontFamily="monospace">✓ LABELING &amp; PACKAGING</text>

        <rect x="470" y="320" width="220" height="38" rx="4" fill="#0d0d10" stroke="rgba(255,59,29,0.5)" />
        <text x="580" y="343" textAnchor="middle" fill="#e4e4e7" fontSize="10.5" fontFamily="monospace">✓ HYGIENE &amp; AUDIT LOGS</text>
      </svg>
    </div>
  );
}
