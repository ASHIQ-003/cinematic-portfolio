"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Play } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

// Crisp 5x7 dot-matrix glyphs for "AI THAT SHIPS"
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  ember: boolean;
}

function buildBricks(width: number, height: number): Brick[] {
  const isNarrow = width < 640;
  // Monumental two-line composition matching reference on ALL viewports
  const lines = ["AI THAT", "SHIPS"];
  const maxCols = Math.max(
    ...lines.map((line) =>
      line.split("").reduce((acc, ch, i) => {
        const g = GLYPHS[ch] ?? GLYPHS[" "];
        return acc + g[0].length + (i < line.length - 1 ? 1 : 0);
      }, 0)
    )
  );

  const padX = width * (isNarrow ? 0.08 : 0.14);
  const availW = width - padX * 2;
  const maxCellFromHeight = Math.floor((height * 0.56) / (lines.length * 7 + 3));
  const cell = Math.max(4, Math.min(maxCellFromHeight, Math.floor(availW / maxCols)));
  const gap = Math.max(1.5, cell * 0.24);
  const brickSize = cell - gap;

  const totalRows = lines.length * 7 + (lines.length - 1) * 2.5;
  const blockH = totalRows * cell;
  const startY = Math.max(height * 0.11, (height * 0.68 - blockH) / 2);

  const bricks: Brick[] = [];

  lines.forEach((line, lineIdx) => {
    const lineCols = line.split("").reduce((acc, ch, i) => {
      const g = GLYPHS[ch] ?? GLYPHS[" "];
      return acc + g[0].length + (i < line.length - 1 ? 1 : 0);
    }, 0);
    let cursorX = (width - lineCols * cell) / 2;
    const baseY = startY + lineIdx * 9.5 * cell;

    for (const ch of line) {
      const g = GLYPHS[ch] ?? GLYPHS[" "];
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === "1") {
            bricks.push({
              x: cursorX + c * cell,
              y: baseY + r * cell,
              w: brickSize,
              h: brickSize,
              alive: true,
            });
          }
        }
      }
      cursorX += (g[0].length + 1) * cell;
    }
  });

  return bricks;
}

export function Playground() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [totalBricks, setTotalBricks] = useState(0);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(true);
  const [cleared, setCleared] = useState(false);

  const stateRef = useRef<{
    w: number;
    h: number;
    paddleX: number;
    paddleW: number;
    paddleH: number;
    ballX: number;
    ballY: number;
    ballVX: number;
    ballVY: number;
    ballR: number;
    bricks: Brick[];
    shards: Shard[];
    trail: { x: number; y: number }[];
    paddleFlash: number;
    score: number;
    leftHeld: boolean;
    rightHeld: boolean;
    inView: boolean;
    started: boolean;
  }>({
    w: 960,
    h: 420,
    paddleX: 420,
    paddleW: 112,
    paddleH: 9,
    ballX: 480,
    ballY: 330,
    ballVX: 210,
    ballVY: -290,
    ballR: 5.5,
    bricks: [],
    shards: [],
    trail: [],
    paddleFlash: 0,
    score: 0,
    leftHeld: false,
    rightHeld: false,
    inView: false,
    started: true,
  });

  const resetGame = useCallback((autoStart = true) => {
    const s = stateRef.current;
    s.bricks = buildBricks(s.w, s.h);
    s.shards = [];
    s.score = 0;
    s.paddleW = Math.max(84, Math.min(132, s.w * 0.13));
    s.paddleX = (s.w - s.paddleW) / 2;
    s.ballX = s.w / 2;
    s.ballY = s.h - 56;
    const speed = Math.min(340, Math.max(240, s.w * 0.34));
    s.ballVX = (Math.random() > 0.5 ? 1 : -1) * speed * 0.62;
    s.ballVY = -speed;
    s.started = autoStart;
    setStarted(autoStart);
    setCleared(false);
    setScore(0);
    setTotalBricks(s.bricks.length);
    setRemaining(s.bricks.length);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = w < 640 ? 360 : 480;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const s = stateRef.current;
      s.w = w;
      s.h = h;
      resetGame(true);
    };

    resize();
    window.addEventListener("resize", resize);

    const observer = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.inView = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    observer.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") stateRef.current.leftHeld = true;
      if (e.key === "ArrowRight") stateRef.current.rightHeld = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") stateRef.current.leftHeld = false;
      if (e.key === "ArrowRight") stateRef.current.rightHeld = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = () => {
      const s = stateRef.current;
      ctx.clearRect(0, 0, s.w, s.h);

      // Subtle dark arena grid dots
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      for (let gx = 28; gx < s.w; gx += 44) {
        for (let gy = 28; gy < s.h; gy += 44) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      // Draw dot-matrix bricks
      ctx.fillStyle = "#f4f4f5";
      for (let i = 0; i < s.bricks.length; i++) {
        const b = s.bricks[i];
        if (!b.alive) continue;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      // Draw shatter shards (dual-tone white + vermilion sparks)
      for (let i = 0; i < s.shards.length; i++) {
        const p = s.shards[i];
        ctx.fillStyle = p.ember
          ? `rgba(255, 59, 29, ${Math.max(0, p.life)})`
          : `rgba(255, 255, 255, ${Math.max(0, p.life)})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      // Glowing vermilion paddle with impact pulse
      const paddleY = s.h - 28;
      ctx.save();
      ctx.shadowColor = `rgba(255, 59, 29, ${0.55 + s.paddleFlash * 0.4})`;
      ctx.shadowBlur = 16 + s.paddleFlash * 14;
      ctx.fillStyle = s.paddleFlash > 0.1 ? "#ff6b52" : "#ff3b1d";
      ctx.beginPath();
      ctx.roundRect(s.paddleX, paddleY, s.paddleW, s.paddleH, 5);
      ctx.fill();
      ctx.restore();

      // Ball motion trail
      for (let i = 0; i < s.trail.length; i++) {
        const pt = s.trail[i];
        const ratio = (i + 1) / (s.trail.length + 1);
        ctx.fillStyle = `rgba(255, 255, 255, ${ratio * 0.28})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, s.ballR * (0.45 + ratio * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Ball
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, s.ballR, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      if (!s.inView || document.hidden) return;

      const paddleSpeed = 480;
      if (s.leftHeld) s.paddleX -= paddleSpeed * dt;
      if (s.rightHeld) s.paddleX += paddleSpeed * dt;
      s.paddleX = Math.max(8, Math.min(s.w - s.paddleW - 8, s.paddleX));

      if (s.paddleFlash > 0) s.paddleFlash = Math.max(0, s.paddleFlash - dt * 4);

      if (s.started) {
        s.trail.push({ x: s.ballX, y: s.ballY });
        if (s.trail.length > 6) s.trail.shift();

        s.ballX += s.ballVX * dt;
        s.ballY += s.ballVY * dt;

        // Walls
        if (s.ballX - s.ballR <= 4) {
          s.ballX = 4 + s.ballR;
          s.ballVX = Math.abs(s.ballVX);
        } else if (s.ballX + s.ballR >= s.w - 4) {
          s.ballX = s.w - 4 - s.ballR;
          s.ballVX = -Math.abs(s.ballVX);
        }
        if (s.ballY - s.ballR <= 4) {
          s.ballY = 4 + s.ballR;
          s.ballVY = Math.abs(s.ballVY);
        }

        // Paddle collision
        const paddleY = s.h - 28;
        if (
          s.ballVY > 0 &&
          s.ballY + s.ballR >= paddleY &&
          s.ballY - s.ballR <= paddleY + s.paddleH &&
          s.ballX >= s.paddleX - s.ballR &&
          s.ballX <= s.paddleX + s.paddleW + s.ballR
        ) {
          const hitPos = (s.ballX - (s.paddleX + s.paddleW / 2)) / (s.paddleW / 2);
          const speed = Math.min(430, Math.hypot(s.ballVX, s.ballVY) * 1.01);
          const angle = hitPos * 1.05; // radians deflection
          s.ballVX = Math.sin(angle) * speed;
          s.ballVY = -Math.cos(angle) * speed;
          s.ballY = paddleY - s.ballR;
          s.paddleFlash = 1;
        }

        // Respawn gently if ball drops past paddle (chill interactive playground)
        if (s.ballY - s.ballR > s.h + 12) {
          s.ballX = s.paddleX + s.paddleW / 2;
          s.ballY = paddleY - 22;
          const speed = Math.min(340, Math.max(240, s.w * 0.34));
          s.ballVX = (Math.random() > 0.5 ? 1 : -1) * speed * 0.55;
          s.ballVY = -speed;
        }

        // Brick collisions
        let hitThisFrame = false;
        let aliveCount = 0;
        for (let i = 0; i < s.bricks.length; i++) {
          const b = s.bricks[i];
          if (!b.alive) continue;
          aliveCount++;

          if (
            !hitThisFrame &&
            s.ballX + s.ballR > b.x &&
            s.ballX - s.ballR < b.x + b.w &&
            s.ballY + s.ballR > b.y &&
            s.ballY - s.ballR < b.y + b.h
          ) {
            b.alive = false;
            aliveCount--;
            hitThisFrame = true;
            s.score += 10;
            setScore(s.score);
            setRemaining(aliveCount);

            // Spawn dual-tone white + vermilion shatter shards
            for (let k = 0; k < 6; k++) {
              s.shards.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                vx: (Math.random() - 0.5) * 200,
                vy: (Math.random() - 0.5) * 200,
                life: 1,
                size: 2.2 + Math.random() * 2.2,
                ember: k % 3 === 0,
              });
            }

            // Flip vertical or horizontal velocity based on minimum penetration
            const overlapL = s.ballX + s.ballR - b.x;
            const overlapR = b.x + b.w - (s.ballX - s.ballR);
            const overlapT = s.ballY + s.ballR - b.y;
            const overlapB = b.y + b.h - (s.ballY - s.ballR);
            const minOverlap = Math.min(overlapL, overlapR, overlapT, overlapB);
            if (minOverlap === overlapL || minOverlap === overlapR) {
              s.ballVX = -s.ballVX;
            } else {
              s.ballVY = -s.ballVY;
            }
          }
        }

        if (s.bricks.length > 0 && aliveCount === 0) {
          s.started = false;
          setCleared(true);
          setStarted(false);
        }
      }

      // Update shards
      for (let i = s.shards.length - 1; i >= 0; i--) {
        const p = s.shards[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 2.2;
        if (p.life <= 0) s.shards.splice(i, 1);
      }

      drawFrame();
    };

    drawFrame();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [resetGame]);

  const movePaddleToClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const s = stateRef.current;
    s.paddleX = Math.max(8, Math.min(s.w - s.paddleW - 8, x - s.paddleW / 2));
  };

  return (
    <section
      id="play"
      className="relative border-t border-white/[0.08] bg-transparent py-[clamp(5rem,10vw,8.5rem)]"
    >
      <div className="site-container">
        <div className="mb-8 flex flex-col items-start gap-3 md:items-center md:text-center">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1d]" />
            {PORTFOLIO.playground.eyebrow}
          </div>
          <h2 className="text-metallic font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.92] font-extrabold tracking-[-0.035em] uppercase">
            {PORTFOLIO.playground.heading}
          </h2>
          <p className="max-w-md font-sans text-sm text-zinc-400">
            {PORTFOLIO.playground.subtitle}
          </p>
        </div>

        {/* Game Arena */}
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-[6px] border border-white/[0.12] bg-[#060606]"
        >
          {/* Top micro HUD */}
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-2.5 font-mono text-[10px] tracking-[0.12em] uppercase sm:px-5">
            <span className="hidden text-zinc-500 sm:inline">
              {PORTFOLIO.playground.tagLeft}
            </span>
            <span className="text-zinc-500 sm:hidden">PLAYGROUND</span>
            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
              <span className="text-zinc-400">
                BLOCKS{" "}
                <strong className="font-medium text-white">
                  {remaining}/{totalBricks}
                </strong>
              </span>
              <span className="text-[#ff3b1d]">
                SCORE <strong>{score}</strong>
              </span>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            aria-label={`Interactive brick-breaker game spelling ${PORTFOLIO.playground.phrase}. Use mouse, touch drag, or left and right arrow keys to move the paddle.`}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") movePaddleToClientX(e.clientX);
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) movePaddleToClientX(e.touches[0].clientX);
            }}
            onClick={() => {
              if (!stateRef.current.started && !cleared) {
                stateRef.current.started = true;
                setStarted(true);
              }
            }}
            className="block w-full cursor-crosshair touch-pan-y select-none"
          />

          {cleared && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-[2px]">
              <p className="font-display text-3xl font-extrabold tracking-tight text-white uppercase">
                Shipped.
              </p>
              <button
                type="button"
                onClick={() => resetGame(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#ff3b1d] px-5 py-2.5 font-mono text-[11px] font-medium tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#ff563a]"
              >
                <RotateCcw size={13} />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Bottom Controls Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-[10px] tracking-[0.1em] text-zinc-500 uppercase">
            {PORTFOLIO.playground.hint}
          </p>

          <div className="flex items-center gap-2.5">
            {!started && !cleared && (
              <button
                type="button"
                onClick={() => {
                  stateRef.current.started = true;
                  setStarted(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 font-mono text-[10px] tracking-[0.1em] text-white uppercase transition-colors hover:border-white/50"
              >
                <Play size={11} />
                Start
              </button>
            )}
            <button
              type="button"
              onClick={() => resetGame(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-5 py-2 font-mono text-[10px] font-medium tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#ff563a]"
            >
              <RotateCcw size={11} />
              Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
