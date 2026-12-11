"use client";

import React, { useEffect, useRef, useState } from "react";
import { Ticket, Volume2, VolumeX, WifiOff } from "lucide-react";
import { StagePublicPayload } from "@/lib/types";
import { stageAudio } from "@/lib/stage-audio";

interface StageScreenProps {
  payload: StagePublicPayload;
  compact?: boolean;
  connectionLost?: boolean;
  showAudioControl?: boolean;
}

function drawFractalBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  depth: number,
  maxDepth: number,
  progress: number,
  alpha: number
) {
  if (depth > maxDepth || len < 3) return;
  const effectiveLen = len * Math.min(1, Math.max(0, progress * (maxDepth - depth + 1.4)));
  if (effectiveLen <= 0.5) return;

  const x2 = x + Math.cos(angle) * effectiveLen;
  const y2 = y + Math.sin(angle) * effectiveLen;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle =
    depth === 0
      ? `rgba(252, 232, 178, ${alpha * 0.72})`
      : depth === 1
      ? `rgba(244, 217, 149, ${alpha * 0.52})`
      : `rgba(216, 182, 106, ${alpha * 0.34})`;
  ctx.lineWidth = Math.max(0.6, (maxDepth - depth + 1) * 0.65);
  ctx.stroke();

  if (depth === maxDepth && progress > 0.75) {
    ctx.beginPath();
    ctx.arc(x2, y2, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 245, 208, ${alpha * 0.85})`;
    ctx.fill();
  }

  const spread = 0.42;
  const nextLen = len * 0.64;
  drawFractalBranch(ctx, x2, y2, nextLen, angle - spread, depth + 1, maxDepth, progress, alpha);
  drawFractalBranch(ctx, x2, y2, nextLen, angle + spread, depth + 1, maxDepth, progress, alpha);
}

export function StageScreen({
  payload,
  compact = false,
  connectionLost = false,
  showAudioControl = false,
}: StageScreenProps) {
  const [muted, setMuted] = useState(true);
  const [visualTicket, setVisualTicket] = useState("0875");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevStateRef = useRef<string | null>(null);

  const isClean = payload.clean_stage;
  const isWinnerView =
    payload.state === "winner_revealed" || payload.state === "winner_confirmed";

  // Sync Web Audio sound effects with Stage transitions
  useEffect(() => {
    if (!showAudioControl) return;
    stageAudio.setMuted(muted);

    if (prevStateRef.current !== payload.state) {
      if (payload.state === "prize_intro") {
        stageAudio.stopSpinLoop();
        stageAudio.playPrizeIntro();
      } else if (payload.state === "spinning") {
        stageAudio.startSpinLoop();
      } else if (payload.state === "winner_revealed") {
        stageAudio.playWinnerFanfare();
      } else if (payload.state === "standby") {
        stageAudio.stopSpinLoop();
      }
      prevStateRef.current = payload.state;
    }

    return () => {
      if (payload.state !== "spinning") {
        stageAudio.stopSpinLoop();
      }
    };
  }, [payload.state, muted, showAudioControl]);

  // Visual-only cycling ticket digits during spinning (never determines winner)
  useEffect(() => {
    if (payload.state !== "spinning") return;
    const interval = setInterval(() => {
      const n = Math.floor(100 + Math.random() * 1400)
        .toString()
        .padStart(4, "0");
      setVisualTicket(n);
    }, 80);
    return () => clearInterval(interval);
  }, [payload.state]);

  // Ambient gold dust + Golden Fractal burst + Confetti cannon on winner reveal
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isClean) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width));
      canvas.height = Math.max(180, Math.floor(rect.height));
    };
    resize();
    window.addEventListener("resize", resize);

    const dustCount = compact ? 18 : 42;
    const dust = Array.from({ length: dustCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: (Math.random() * 1.9 + 0.7) * (compact ? 0.65 : 1),
      vy: -(Math.random() * 0.35 + 0.12),
      vx: (Math.random() - 0.5) * 0.2,
      alpha: Math.random() * 0.55 + 0.2,
    }));

    // Celebratory metallic confetti cannon + gentle rain
    const confettiCount = isWinnerView ? (compact ? 26 : 85) : 0;
    const confetti = Array.from({ length: confettiCount }, (_, idx) => {
      const fromCannon = idx < confettiCount * 0.55;
      const fromLeft = idx % 2 === 0;
      return {
        x: fromCannon
          ? fromLeft
            ? canvas.width * 0.12
            : canvas.width * 0.88
          : Math.random() * canvas.width,
        y: fromCannon ? canvas.height * 0.65 : Math.random() * -canvas.height,
        w: (Math.random() * 6 + 4) * (compact ? 0.6 : 1),
        h: (Math.random() * 12 + 7) * (compact ? 0.6 : 1),
        vx: fromCannon
          ? (fromLeft ? 1 : -1) * (Math.random() * 5.2 + 2.2) * (compact ? 0.5 : 1)
          : (Math.random() - 0.5) * 1.1,
        vy: fromCannon
          ? -(Math.random() * 7.5 + 4.5) * (compact ? 0.55 : 1)
          : (Math.random() * 1.6 + 1.0) * (compact ? 0.65 : 1),
        gravity: fromCannon ? 0.14 * (compact ? 0.6 : 1) : 0,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        tumble: Math.random() * Math.PI * 2,
        vtumble: Math.random() * 0.12 + 0.05,
        tone: idx % 3, // 0: bright gold, 1: champagne gold, 2: warm ivory
        alpha: Math.random() * 0.35 + 0.6,
      };
    });

    const startTime = performance.now();

    const render = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Ambient gold dust
      for (const p of dust) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 217, 149, ${p.alpha})`;
        ctx.fill();
      }

      // 2. Golden Fractal Mandala Burst behind the Winner Plaque
      if (isWinnerView) {
        const elapsed = (now - startTime) / 1000;
        const growth = Math.min(1, elapsed / 1.15);
        const pulse = 0.72 + Math.sin(elapsed * 2.2) * 0.18;
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.43;
        const baseLen = Math.min(canvas.width, canvas.height) * (compact ? 0.16 : 0.19);
        const arms = 12;
        const baseRotation = elapsed * 0.08;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < arms; i++) {
          const angle = baseRotation + (i * Math.PI * 2) / arms;
          drawFractalBranch(
            ctx,
            cx,
            cy,
            baseLen,
            angle,
            0,
            compact ? 2 : 3,
            growth,
            pulse
          );
        }
        ctx.restore();
      }

      // 3. Confetti ribbons with 3D metallic flutter
      for (const c of confetti) {
        c.vy += c.gravity;
        c.vx *= 0.992;
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vrot;
        c.tumble += c.vtumble;

        if (c.y > canvas.height + 24) {
          c.y = -20;
          c.x = Math.random() * canvas.width;
          c.vy = (Math.random() * 1.8 + 1.1) * (compact ? 0.65 : 1);
          c.vx = (Math.random() - 0.5) * 1.1;
          c.gravity = 0;
        }

        const scaleX = Math.max(0.2, Math.abs(Math.cos(c.tumble)));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(scaleX, 1);

        const grad = ctx.createLinearGradient(-c.w / 2, -c.h / 2, c.w / 2, c.h / 2);
        if (c.tone === 0) {
          grad.addColorStop(0, `rgba(255, 244, 198, ${c.alpha})`);
          grad.addColorStop(1, `rgba(216, 172, 74, ${c.alpha})`);
        } else if (c.tone === 1) {
          grad.addColorStop(0, `rgba(244, 217, 149, ${c.alpha})`);
          grad.addColorStop(1, `rgba(176, 126, 40, ${c.alpha})`);
        } else {
          grad.addColorStop(0, `rgba(247, 241, 229, ${c.alpha * 0.9})`);
          grad.addColorStop(1, `rgba(216, 182, 106, ${c.alpha * 0.9})`);
        }

        ctx.fillStyle = grad;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [isClean, isWinnerView, compact]);

  const toggleAudio = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    stageAudio.setMuted(nextMuted);
    if (!nextMuted) {
      stageAudio.unlock();
      if (payload.state === "spinning") {
        stageAudio.startSpinLoop();
      } else if (isWinnerView) {
        stageAudio.playWinnerFanfare();
      } else if (payload.state === "prize_intro") {
        stageAudio.playPrizeIntro();
      }
    }
  };

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden bg-[#08090C] text-[#F7F1E5] select-none ${
        compact ? "rounded-xl border border-[#D8B66A]/25" : ""
      }`}
    >
      {/* Backdrop: Clean Stage gradient OR Luxury Masquerade Stage */}
      {isClean ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 42%, #1D0A11 0%, #0A080D 62%, #050608 100%)",
          }}
        />
      ) : (
        <>
          <img
            src="/images/stage-backdrop.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 58% at 50% 46%, rgba(8,9,12,0.12) 0%, rgba(8,9,12,0.45) 70%, rgba(4,5,7,0.72) 100%)",
            }}
          />
        </>
      )}

      {/* Fine Art Deco outer frame */}
      {!isClean && (
        <div
          className={`pointer-events-none absolute ${
            compact ? "inset-2" : "inset-4 sm:inset-6"
          } rounded-md border border-[#D8B66A]/20`}
          aria-hidden="true"
        />
      )}

      {/* Animated gold dust, golden fractal mandala & confetti cannon */}
      {!isClean && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          aria-hidden="true"
        />
      )}

      {/* MAIN FOCAL CONTENT AREA (aligned with the glowing golden ring center) */}
      <div className="relative z-20 flex h-full w-full flex-col items-center justify-center px-[12%] pb-[13%] pt-[3%] text-center">
        {/* 1. STANDBY */}
        {payload.state === "standby" && (
          <div className="animate-reveal-in flex max-w-md flex-col items-center sm:max-w-lg">
            <div
              className={`mb-2 inline-flex items-center gap-2.5 font-medium uppercase tracking-[0.28em] text-[#F4D995] ${
                compact ? "text-[7px]" : "text-[11px] sm:text-xs"
              }`}
            >
              <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#D8B66A]" />
              <span>{payload.standby_subheadline || "Malam Puncak Undian Berhadiah"}</span>
              <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#D8B66A]" />
            </div>

            <h1
              className={`gold-gradient-text font-serif font-bold uppercase tracking-[0.12em] drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] ${
                compact
                  ? "text-base leading-tight"
                  : "text-2xl leading-tight sm:text-4xl lg:text-5xl"
              }`}
            >
              {payload.standby_headline || "BERSIAP UNTUK PENGUNDIAN"}
            </h1>

            <div className={`flex items-center gap-2.5 ${compact ? "mt-2" : "mt-4"}`}>
              <span className={`h-px bg-gradient-to-r from-transparent to-[#D8B66A]/75 ${compact ? "w-10" : "w-16"}`} />
              <span className="h-1.5 w-1.5 rotate-45 border border-[#F4D995] bg-[#D8B66A]/60" />
              <span className={`h-px bg-gradient-to-l from-transparent to-[#D8B66A]/75 ${compact ? "w-10" : "w-16"}`} />
            </div>
          </div>
        )}

        {/* 2. PRIZE INTRO */}
        {payload.state === "prize_intro" && (
          <div className="animate-reveal-in flex max-w-lg flex-col items-center sm:max-w-xl">
            <div
              className={`rounded-full border border-[#D8B66A]/55 bg-gradient-to-b from-[#651B2A]/90 to-[#3B0B15]/95 px-5 py-1 font-semibold uppercase tracking-[0.28em] text-[#F4D995] shadow-[0_8px_24px_rgba(0,0,0,0.65)] ${
                compact ? "mb-1.5 text-[7px]" : "mb-4 text-xs"
              }`}
            >
              Hadiah Berikutnya
            </div>

            <h1
              className={`gold-gradient-text font-serif font-bold tracking-wide drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)] ${
                compact
                  ? "text-base leading-snug"
                  : "text-2xl leading-tight sm:text-4xl lg:text-5xl"
              }`}
            >
              {payload.prize_name || "Grand Prize"}
            </h1>

            {payload.prize_description && !isClean && (
              <p
                className={`mt-2.5 max-w-md text-[#F7F1E5]/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] ${
                  compact ? "text-[9px]" : "text-xs sm:text-base"
                }`}
              >
                {payload.prize_description}
              </p>
            )}
          </div>
        )}

        {/* 3. DRAWING / SPINNING */}
        {payload.state === "spinning" && (
          <div className="relative flex flex-col items-center justify-center">
            <div
              className={`relative flex flex-col items-center justify-center rounded-full ${
                compact ? "h-32 w-32" : "h-56 w-56 sm:h-72 sm:w-72 lg:h-80 lg:w-80"
              }`}
            >
              <div
                className="animate-fast-spin pointer-events-none absolute inset-0 rounded-full opacity-55"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0deg, rgba(244,217,149,0.35) 35deg, transparent 75deg, transparent 180deg, rgba(244,217,149,0.25) 215deg, transparent 255deg)",
                  maskImage:
                    "radial-gradient(circle, transparent 58%, black 66%, black 98%, transparent 100%)",
                  WebkitMaskImage:
                    "radial-gradient(circle, transparent 58%, black 66%, black 98%, transparent 100%)",
                }}
              />

              <Ticket
                className={`-rotate-12 text-[#F4D995] drop-shadow-[0_0_16px_rgba(244,217,149,0.9)] ${
                  compact ? "mb-1 h-5 w-5" : "mb-2.5 h-11 w-11 sm:h-14 sm:w-14"
                }`}
              />
              <p
                className={`font-sans font-extrabold tabular-nums tracking-[0.16em] text-[#FCEAB4] drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] ${
                  compact ? "text-xl" : "text-4xl sm:text-5xl"
                }`}
              >
                {visualTicket}
              </p>
              <p
                className={`mt-1.5 font-serif font-semibold tracking-wide text-[#F7F1E5] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] ${
                  compact ? "text-[10px]" : "text-lg sm:text-2xl"
                }`}
              >
                Mengundi Pemenang...
              </p>
            </div>

            {payload.prize_name && (
              <p
                className={`mt-2 rounded-full border border-[#D8B66A]/35 bg-[#08090C]/75 px-4 py-1 font-medium uppercase tracking-[0.2em] text-[#F4D995] backdrop-blur-xs ${
                  compact ? "text-[7px]" : "text-xs"
                }`}
              >
                {payload.prize_name}
              </p>
            )}
          </div>
        )}

        {/* 4 & 5. WINNER REVEAL & WINNER HOLD */}
        {isWinnerView && (
          <div className="animate-reveal-in flex w-full max-w-3xl flex-col items-center">
            <div
              className={`relative rounded-2xl border border-[#D8B66A]/75 bg-gradient-to-b from-[#631727]/95 via-[#430D18]/95 to-[#28060D]/95 shadow-[0_14px_34px_rgba(0,0,0,0.75)] ${
                compact ? "mb-2 px-5 py-1" : "mb-5 px-10 py-2.5 sm:px-14 sm:py-3.5"
              }`}
            >
              <div className="pointer-events-none absolute inset-[3px] rounded-xl border border-[#F4D995]/25" />
              <p
                className={`font-sans font-semibold uppercase tracking-[0.36em] text-[#F4D995] ${
                  compact ? "text-[7px]" : "text-xs sm:text-sm"
                }`}
              >
                PEMENANG
              </p>
              <h2
                className={`gold-gradient-text font-serif font-bold tracking-wide ${
                  compact ? "text-xs" : "text-xl sm:text-3xl"
                }`}
              >
                {payload.prize_name || "GRAND PRIZE"}
              </h2>
            </div>

            <div
              className={`gold-plaque relative flex flex-col items-center justify-center rounded-2xl border-2 border-[#FFF6D6]/90 ${
                compact
                  ? "w-[68%] px-4 py-2.5"
                  : "w-[78%] max-w-xl px-8 py-5 sm:px-14 sm:py-7"
              }`}
            >
              <div className="pointer-events-none absolute inset-[6px] rounded-xl border border-[#7A5416]/35" />

              <span
                className={`relative font-sans font-bold uppercase tracking-[0.22em] text-[#2A1B08]/85 ${
                  compact ? "text-[8px]" : "text-xs sm:text-base"
                }`}
              >
                No. Tiket
              </span>
              <span
                className={`relative font-sans font-extrabold tabular-nums leading-none tracking-[0.06em] text-[#110C06] ${
                  compact
                    ? "mt-0.5 text-3xl"
                    : "mt-1 text-6xl sm:text-8xl lg:text-[7.25rem]"
                }`}
              >
                {payload.ticket_number || "0000"}
              </span>
            </div>

            <div
              className={`relative rounded-full border border-[#D8B66A]/80 bg-gradient-to-b from-[#1A151D]/95 to-[#0B090D]/95 shadow-[0_12px_32px_rgba(0,0,0,0.8)] ${
                compact ? "mt-2 px-5 py-1" : "mt-4 px-10 py-2.5 sm:px-14 sm:py-3"
              }`}
            >
              <p
                className={`font-sans font-semibold tracking-wide text-[#F7F1E5] ${
                  compact ? "text-xs" : "text-xl sm:text-3xl lg:text-4xl"
                }`}
              >
                {payload.winner_name || "Nama Pemenang"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Connection Lost non-intrusive overlay */}
      {(connectionLost || payload.state === "connection_lost") && (
        <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border border-amber-400/40 bg-[#0E0C12]/90 px-3.5 py-1.5 text-xs text-amber-200 shadow-lg backdrop-blur-md">
          <WifiOff className="h-3.5 w-3.5 animate-pulse" />
          <span>Koneksi terputus — menyambungkan ulang...</span>
        </div>
      )}

      {/* Discreet audio mute/unmute button */}
      {showAudioControl && !connectionLost && payload.state !== "connection_lost" && (
        <button
          type="button"
          onClick={toggleAudio}
          className={`absolute bottom-4 right-4 z-30 flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs backdrop-blur-sm transition ${
            muted
              ? "border-[#D8B66A]/25 bg-[#08090C]/65 text-[#D8B66A]/80 hover:border-[#D8B66A]/65 hover:text-[#F4D995]"
              : "border-[#D8B66A]/65 bg-[#4A101B]/75 text-[#F4D995] shadow-[0_0_16px_rgba(216,182,106,0.3)]"
          }`}
          title={muted ? "Aktifkan audio panggung" : "Bisukan audio panggung"}
          aria-label={muted ? "Aktifkan audio panggung" : "Bisukan audio panggung"}
        >
          {muted ? (
            <>
              <VolumeX className="h-4 w-4" />
              <span className="hidden sm:inline text-[11px]">Audio</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" />
              <span className="hidden sm:inline text-[11px]">Audio Aktif</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
