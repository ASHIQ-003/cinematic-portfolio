"use client";

import { useEffect, useRef } from "react";

interface StageCanvasProps {
  ariaLabel: string;
  draw: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    pointer: { x: number; y: number }
  ) => void;
}

function InteractiveStageCanvas({ ariaLabel, draw }: StageCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = host.clientWidth || 640;
    let h = host.clientHeight || 480;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!host || !canvas) return;
      const nw = host.clientWidth || 640;
      const nh = host.clientHeight || 480;
      if (nw === w && nh === h && canvas.width === Math.round(nw * dpr)) return;
      w = nw;
      h = nh;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(resize);
    });
    ro.observe(host);

    let inView = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    const start = performance.now();

    const renderFrame = (now: number) => {
      const t = reduced ? 1.2 : (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, t, pointerRef.current);
      if (!reduced && inView) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(renderFrame);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(host);
    rafId = requestAnimationFrame(renderFrame);

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = (e.clientX - rect.left) / rect.width;
      pointerRef.current.y = (e.clientY - rect.top) / rect.height;
    };
    host.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  }, [draw]);

  return (
    <div
      ref={hostRef}
      className="relative h-full min-h-[380px] w-full overflow-hidden lg:min-h-[560px]"
      aria-label={ariaLabel}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

function drawGridBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
  grad.addColorStop(0, "rgba(255, 59, 29, 0.09)");
  grad.addColorStop(0.55, "rgba(24, 24, 27, 0.4)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.95)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
  ctx.lineWidth = 1;
  const step = 36;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

/* ============================================================================
   02 / PARITYX — Bilingual Document Alignment & Symbolic Verification
============================================================================ */
export function ParityXStage() {
  return (
    <InteractiveStageCanvas
      ariaLabel="ParityX bilingual document alignment and symbolic verification"
      draw={(ctx, w, h, t, ptr) => {
        drawGridBackdrop(ctx, w, h);

        const shiftX = (ptr.x - 0.5) * 18;
        const shiftY = (ptr.y - 0.5) * 12;
        const padX = Math.max(24, w * 0.07);
        const docW = Math.min(230, (w - padX * 3) * 0.44);
        const docH = Math.min(340, h * 0.68);
        const leftX = w * 0.5 - docW - Math.max(28, w * 0.06) + shiftX * 0.4;
        const rightX = w * 0.5 + Math.max(28, w * 0.06) + shiftX * 0.4;
        const topY = (h - docH) * 0.5 + shiftY * 0.4;

        // Draw Source (EN) and Target (TA/HI) document planes
        const drawDoc = (x: number, title: string, accent: string) => {
          ctx.fillStyle = "rgba(12, 13, 18, 0.92)";
          ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x, topY, docW, docH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = accent;
          ctx.font = "600 10px ui-monospace, monospace";
          ctx.fillText(title, x + 14, topY + 24);
        };

        drawDoc(leftX, "SOURCE · EN EXAM PAPER", "#e4e8ee");
        drawDoc(rightX, "TARGET · TA / HI TRANSLATION", "#ff3b1d");

        const segments = 6;
        const scanIdx = Math.floor(t * 0.85) % segments;

        for (let i = 0; i < segments; i++) {
          const y = topY + 52 + i * ((docH - 72) / segments);
          const isDrift = i === 2;
          const isActive = i === scanIdx;

          // Left segment bar
          ctx.fillStyle = isActive
            ? "rgba(255,255,255,0.22)"
            : isDrift
              ? "rgba(255,59,29,0.20)"
              : "rgba(255,255,255,0.08)";
          ctx.beginPath();
          ctx.roundRect(leftX + 14, y, docW - 28, 26, 4);
          ctx.fill();

          // Right segment bar
          ctx.fillStyle = isActive
            ? "rgba(255,255,255,0.22)"
            : isDrift
              ? "rgba(255,59,29,0.28)"
              : "rgba(255,255,255,0.08)";
          ctx.beginPath();
          ctx.roundRect(rightX + 14, y, docW - 28, 26, 4);
          ctx.fill();

          // Segment labels
          ctx.fillStyle = isDrift ? "#ff7b66" : "#d4d4d8";
          ctx.font = "500 10px ui-monospace, monospace";
          ctx.fillText(
            i === 2 ? "∀x ∈ ℝ: f(x) ≥ 0" : `SEG 0${i + 1} · CLAUSE`,
            leftX + 22,
            y + 17
          );
          ctx.fillText(
            i === 2 ? "∀x ∈ ℝ: f(x) > 0  [!]" : `SEG 0${i + 1} · ALIGNED`,
            rightX + 22,
            y + 17
          );

          // Bezier alignment arc across center
          const x1 = leftX + docW;
          const x2 = rightX;
          const midX = (x1 + x2) * 0.5;
          const cy = y + 13;

          ctx.strokeStyle = isDrift
            ? "rgba(255, 59, 29, 0.9)"
            : isActive
              ? "rgba(52, 211, 153, 0.9)"
              : "rgba(255, 255, 255, 0.22)";
          ctx.lineWidth = isDrift || isActive ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(x1, cy);
          ctx.bezierCurveTo(midX, cy - 12, midX, cy + 12, x2, cy);
          ctx.stroke();

          // Moving parity pulse on active/drift arc
          const pulseT = (t * 0.7 + i * 0.17) % 1;
          const px = x1 + (x2 - x1) * pulseT;
          ctx.fillStyle = isDrift ? "#ff3b1d" : "#34d399";
          ctx.beginPath();
          ctx.arc(px, cy, isDrift || isActive ? 3.5 : 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Symbolic drift callout badge at center-bottom
        const badgeW = 240;
        const bx = w * 0.5 - badgeW * 0.5;
        const by = topY + docH + 18;
        ctx.fillStyle = "rgba(255, 59, 29, 0.16)";
        ctx.strokeStyle = "rgba(255, 59, 29, 0.65)";
        ctx.beginPath();
        ctx.roundRect(bx, by, badgeW, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ff8570";
        ctx.font = "600 10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText("SYMBOLIC DRIFT FLAGGED: ≥ → > (SEG 03)", w * 0.5, by + 18);
        ctx.textAlign = "left";
      }}
    />
  );
}

/* ============================================================================
   03 / LOANTRACK — Exploded Invoice & Evidence Verification Pipeline
============================================================================ */
export function LoanTrackStage() {
  return (
    <InteractiveStageCanvas
      ariaLabel="LoanTrack exploded invoice OCR and verification pipeline"
      draw={(ctx, w, h, t, ptr) => {
        drawGridBackdrop(ctx, w, h);

        const layers = [
          { title: "01 · RAW DISBURSEMENT INVOICE", sub: "PDF / MOBILE CAPTURE", color: "#94a3b8" },
          { title: "02 · OCR FIELD EXTRACTION", sub: "VENDOR · GSTIN · LINE ITEMS", color: "#e2e8f0" },
          { title: "03 · SANCTIONED PURPOSE MATCH", sub: "EQUIPMENT VS WORKING CAPITAL", color: "#ff3b1d" },
          { title: "04 · DUPLICATE & RISK AUDIT", sub: "HASH CHECK · VERIFIED SIGNAL", color: "#34d399" },
        ];

        const cardW = Math.min(340, w * 0.68);
        const cardH = 62;
        const gap = Math.min(28, (h - 120 - layers.length * cardH) / 3);
        const totalH = layers.length * cardH + (layers.length - 1) * gap;
        const startY = (h - totalH) * 0.5;
        const activeLayer = Math.floor(t * 0.9) % layers.length;

        layers.forEach((layer, idx) => {
          const parallax = (idx - 1.5) * ((ptr.x - 0.5) * 20);
          const x = (w - cardW) * 0.5 + parallax;
          const y = startY + idx * (cardH + gap);
          const isActive = idx === activeLayer;

          // Connecting pipeline beam to next layer
          if (idx < layers.length - 1) {
            ctx.strokeStyle = isActive ? "rgba(255,59,29,0.85)" : "rgba(255,255,255,0.16)";
            ctx.lineWidth = isActive ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(w * 0.5, y + cardH);
            ctx.lineTo(w * 0.5, y + cardH + gap);
            ctx.stroke();

            const pktY = y + cardH + ((t * 1.4 + idx * 0.25) % 1) * gap;
            ctx.fillStyle = "#ff3b1d";
            ctx.beginPath();
            ctx.arc(w * 0.5, pktY, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = isActive ? "rgba(24, 24, 30, 0.96)" : "rgba(10, 11, 16, 0.9)";
          ctx.strokeStyle = isActive ? layer.color : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = isActive ? 1.8 : 1;
          ctx.beginPath();
          ctx.roundRect(x, y, cardW, cardH, 7);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = layer.color;
          ctx.font = "600 11px ui-monospace, monospace";
          ctx.fillText(layer.title, x + 16, y + 26);

          ctx.fillStyle = "#a1a1aa";
          ctx.font = "400 10px ui-monospace, monospace";
          ctx.fillText(layer.sub, x + 16, y + 45);

          // OCR scan bar on active layer
          if (isActive) {
            const scanX = x + 12 + ((t * 1.3) % 1) * (cardW - 24);
            ctx.strokeStyle = "rgba(255, 59, 29, 0.7)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(scanX, y + 6);
            ctx.lineTo(scanX, y + cardH - 6);
            ctx.stroke();
          }
        });
      }}
    />
  );
}

/* ============================================================================
   05 / READLIPSPROJECT — Spatiotemporal Lip-ROI & Sequence Decoding
============================================================================ */
export function ReadLipsStage() {
  return (
    <InteractiveStageCanvas
      ariaLabel="ReadLipsProject spatiotemporal lip landmark extraction and sequence decoding"
      draw={(ctx, w, h, t, ptr) => {
        drawGridBackdrop(ctx, w, h);

        const cx = w * 0.5 + (ptr.x - 0.5) * 16;
        const cy = h * 0.40 + (ptr.y - 0.5) * 12;
        const rx = Math.min(130, w * 0.24);
        const ry = rx * 0.44 + Math.sin(t * 3.8) * 11;

        // Mouth ROI bounding box
        ctx.strokeStyle = "rgba(255, 59, 29, 0.75)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(cx - rx - 26, cy - 68, (rx + 26) * 2, 136);
        ctx.setLineDash([]);

        ctx.fillStyle = "#ff3b1d";
        ctx.font = "600 10px ui-monospace, monospace";
        ctx.fillText("MOUTH ROI LOCK · SILENT VIDEO", cx - rx - 22, cy - 76);

        // Outer & inner lip landmark ring
        const outerPts: [number, number][] = [];
        const innerPts: [number, number][] = [];
        const count = 20;

        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const pinch = Math.pow(Math.abs(Math.cos(a)), 1.6);
          const ox = cx + Math.cos(a) * rx;
          const oy = cy + Math.sin(a) * ry * (1 - pinch * 0.42);
          outerPts.push([ox, oy]);

          const ix = cx + Math.cos(a) * (rx * 0.68);
          const iy = cy + Math.sin(a) * (ry * 0.56) * (1 - pinch * 0.5);
          innerPts.push([ix, iy]);
        }

        const drawLoop = (pts: [number, number][], stroke: string, dot: string) => {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.closePath();
          ctx.stroke();

          pts.forEach(([px, py]) => {
            ctx.fillStyle = dot;
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });
        };

        drawLoop(outerPts, "rgba(226, 232, 240, 0.7)", "#ffffff");
        drawLoop(innerPts, "rgba(255, 59, 29, 0.85)", "#ff3b1d");

        // Temporal feature spectrogram strip below ROI
        const bars = 28;
        const barW = Math.min(360, w * 0.74);
        const startX = w * 0.5 - barW * 0.5;
        const baseY = h * 0.78;

        ctx.fillStyle = "#a1a1aa";
        ctx.font = "500 10px ui-monospace, monospace";
        ctx.fillText("SPATIOTEMPORAL FEATURE STREAM → SEQUENCE DECODER", startX, baseY - 46);

        for (let i = 0; i < bars; i++) {
          const bw = barW / bars - 3;
          const bx = startX + i * (barW / bars);
          const amp = 10 + Math.abs(Math.sin(t * 4.2 + i * 0.45)) * 28;
          ctx.fillStyle = i % 5 === 0 ? "#ff3b1d" : "rgba(226, 232, 240, 0.45)";
          ctx.fillRect(bx, baseY - amp, bw, amp);
        }
      }}
    />
  );
}

/* ============================================================================
   06 / ORGANBRIDGE — Cold-Chain Transport Corridor & Risk Visualization
============================================================================ */
export function OrganBridgeStage() {
  return (
    <InteractiveStageCanvas
      ariaLabel="OrganBridge cold-chain transport route and risk visualization"
      draw={(ctx, w, h, t, ptr) => {
        drawGridBackdrop(ctx, w, h);

        const pad = Math.max(44, w * 0.12);
        const p0 = { x: pad, y: h * 0.68 };
        const p1 = { x: w * 0.42 + (ptr.x - 0.5) * 20, y: h * 0.26 + (ptr.y - 0.5) * 16 };
        const p2 = { x: w * 0.68, y: h * 0.58 };
        const p3 = { x: w - pad, y: h * 0.30 };

        // Dashed corridor envelope
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.stroke();

        // Active vermilion corridor route
        ctx.strokeStyle = "#ff3b1d";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        ctx.stroke();

        // Cubic Bezier helper
        const bezier = (u: number) => {
          const m = 1 - u;
          return {
            x:
              m * m * m * p0.x +
              3 * m * m * u * p1.x +
              3 * m * u * u * p2.x +
              u * u * u * p3.x,
            y:
              m * m * m * p0.y +
              3 * m * m * u * p1.y +
              3 * m * u * u * p2.y +
              u * u * u * p3.y,
          };
        };

        // Checkpoints
        const checkpoints = [
          { u: 0.0, label: "DONOR HOSPITAL", risk: "DISPATCH OK", color: "#34d399" },
          { u: 0.48, label: "TRANSIT HANDOFF", risk: "RISK MONITOR", color: "#fbbf24" },
          { u: 1.0, label: "RECIPIENT OR", risk: "VIABILITY READY", color: "#34d399" },
        ];

        checkpoints.forEach((cp) => {
          const pt = bezier(cp.u);
          ctx.fillStyle = "#09090b";
          ctx.strokeStyle = cp.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#e4e8ee";
          ctx.font = "600 10px ui-monospace, monospace";
          ctx.fillText(cp.label, pt.x - 36, pt.y - 16);
          ctx.fillStyle = cp.color;
          ctx.font = "500 9px ui-monospace, monospace";
          ctx.fillText(cp.risk, pt.x - 36, pt.y + 22);
        });

        // Moving transport unit
        const unit = bezier((t * 0.22) % 1);
        ctx.fillStyle = "rgba(255, 59, 29, 0.28)";
        ctx.beginPath();
        ctx.arc(unit.x, unit.y, 16 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(unit.x, unit.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }}
    />
  );
}

/* ============================================================================
   07 / FOODBIZ AI — Regulatory FSSAI Decision Tree
============================================================================ */
export function FoodBizStage() {
  return (
    <InteractiveStageCanvas
      ariaLabel="FoodBiz AI FSSAI regulatory decision tree visualization"
      draw={(ctx, w, h, t, ptr) => {
        drawGridBackdrop(ctx, w, h);

        const nodes = [
          { id: "root", x: 0.5, y: 0.16, label: "FOOD BUSINESS INTAKE", tier: "INPUT" },
          { id: "b1", x: 0.26, y: 0.44, label: "PETTY / < ₹12L", tier: "TIER A" },
          { id: "b2", x: 0.74, y: 0.44, label: "SCALE / > ₹12L", tier: "TIER B" },
          { id: "c1", x: 0.18, y: 0.76, label: "BASIC REG.", tier: "CHECKLIST" },
          { id: "c2", x: 0.50, y: 0.76, label: "STATE FSSAI", tier: "CHECKLIST" },
          { id: "c3", x: 0.82, y: 0.76, label: "CENTRAL FSSAI", tier: "CHECKLIST" },
        ];

        const edges: [number, number][] = [
          [0, 1],
          [0, 2],
          [1, 3],
          [1, 4],
          [2, 4],
          [2, 5],
        ];

        const activePath = Math.floor(t * 0.7) % 3;
        const activeEdges =
          activePath === 0 ? [0, 2] : activePath === 1 ? [0, 3] : [1, 5];

        const getPos = (n: (typeof nodes)[number]) => ({
          x: n.x * w + (ptr.x - 0.5) * 14,
          y: n.y * h + (ptr.y - 0.5) * 10,
        });

        edges.forEach(([a, b], idx) => {
          const pa = getPos(nodes[a]);
          const pb = getPos(nodes[b]);
          const isHot = activeEdges.includes(idx);

          ctx.strokeStyle = isHot ? "#ff3b1d" : "rgba(255, 255, 255, 0.18)";
          ctx.lineWidth = isHot ? 2.2 : 1;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();

          if (isHot) {
            const u = (t * 1.1) % 1;
            ctx.fillStyle = "#ff3b1d";
            ctx.beginPath();
            ctx.arc(pa.x + (pb.x - pa.x) * u, pa.y + (pb.y - pa.y) * u, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        nodes.forEach((n, idx) => {
          const p = getPos(n);
          const nw = Math.min(138, w * 0.25);
          const nh = 44;
          const isHot =
            idx === 0 ||
            (activePath === 0 && (idx === 1 || idx === 3)) ||
            (activePath === 1 && (idx === 1 || idx === 4)) ||
            (activePath === 2 && (idx === 2 || idx === 5));

          ctx.fillStyle = isHot ? "rgba(24, 24, 30, 0.96)" : "rgba(10, 11, 16, 0.9)";
          ctx.strokeStyle = isHot ? "#ff3b1d" : "rgba(255, 255, 255, 0.18)";
          ctx.lineWidth = isHot ? 1.6 : 1;
          ctx.beginPath();
          ctx.roundRect(p.x - nw * 0.5, p.y - nh * 0.5, nw, nh, 6);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.fillStyle = isHot ? "#ff3b1d" : "#71717a";
          ctx.font = "600 8px ui-monospace, monospace";
          ctx.fillText(n.tier, p.x, p.y - 5);

          ctx.fillStyle = "#f4f4f5";
          ctx.font = "600 10px ui-monospace, monospace";
          ctx.fillText(n.label, p.x, p.y + 11);
          ctx.textAlign = "left";
        });
      }}
    />
  );
}
