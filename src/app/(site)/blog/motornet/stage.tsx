"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { STAGE, STEP, truth, type Answer, type Move, type Round } from "./rounds";

export const CURSORS: { value: Answer; name: string; color: string }[] = [
  { value: "a", name: "A", color: "#ffffff" },
  { value: "b", name: "B", color: "#38bdf8" },
];

export const ARROW = [[0, 0], [0, 16.5], [4.1, 12.9], [6.8, 19], [9.5, 17.8], [6.9, 11.9], [12.2, 11.9]];

/** Wider than the text column: breaks out of it evenly on both sides. */
export const WIDE = "md:relative md:left-1/2 md:w-[min(100vw-3rem,64rem)] md:-translate-x-1/2";

/** Where a cursor is `ms` into a move, and the last recorded point before that. */
function position({ points, ms }: Move, elapsed: number) {
  const last = points.length / 2 - 1;
  const t = Math.min(Math.max(elapsed, 0), ms);
  const i = Math.min(Math.floor(t / STEP), last - 1);
  const from = i * STEP;
  const share = Math.min((t - from) / (Math.min(from + STEP, ms) - from || 1), 1);
  const at = (k: number) => points[2 * i + k] + (points[2 * i + 2 + k] - points[2 * i + k]) * share;
  return { x: at(0), y: at(1), i };
}

function drawTarget(g: CanvasRenderingContext2D, round: Round, move: number, px: number) {
  const [x, y, width] = round.targets[move];
  g.beginPath();
  if (round.box) g.roundRect(x - width / 2, y - width / 2, width, width, 4);
  else g.arc(x, y, width / 2, 0, 2 * Math.PI);
  g.fillStyle = "rgb(255 255 255 / 0.08)";
  g.strokeStyle = "rgb(255 255 255 / 0.6)";
  g.lineWidth = px;
  g.fill();
  g.stroke();
}

function drawPath(g: CanvasRenderingContext2D, { points }: Move, upTo: number, end?: { x: number; y: number }) {
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 1; i <= upTo; i++) g.lineTo(points[2 * i], points[2 * i + 1]);
  if (end) g.lineTo(end.x, end.y);
  g.stroke();
}

export function drawArrow(g: CanvasRenderingContext2D, x: number, y: number, color: string, px: number) {
  g.save();
  g.translate(x, y);
  g.scale(px, px); // the same size on screen at any stage size
  g.beginPath();
  for (const [dx, dy] of ARROW) g.lineTo(dx, dy);
  g.closePath();
  g.fillStyle = color;
  g.strokeStyle = "#000000";
  g.lineWidth = 1.5;
  g.stroke();
  g.fill();
  g.restore();
}

export function Stage({ round, guess, run, speed, paths, overlay, onEnd }: {
  round: Round;
  guess?: Answer; // once given, the stage shows which cursor was the human
  run: number; // counts up with every play; 0 shows the start position
  speed: number;
  paths: boolean;
  overlay: boolean;
  onEnd: () => void;
}) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const clock = useRef(0);
  const panels = overlay ? [[0, 1]] : [[0], [1]];
  const human = truth(round.sources);

  const draw = useEffectEvent(() => {
    const move = Math.max(round.starts.findLastIndex(start => start <= clock.current), 0);
    panels.forEach((shown, panel) => {
      const canvas = canvases.current[panel];
      const g = canvas?.getContext("2d");
      if (!canvas || !g || !canvas.clientWidth) return;
      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round((width * STAGE.height) / STAGE.width);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      const scale = width / STAGE.width;
      const px = ratio / scale; // one screen px in stage units
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.clearRect(0, 0, STAGE.width, STAGE.height);
      g.lineJoin = "round";
      drawTarget(g, round, move, px);
      const now = shown.map(c => ({ ...position(round.cursors[c][move], clock.current - round.starts[move]), c }));
      if (paths) {
        for (const { c, i, x, y } of now) {
          g.strokeStyle = CURSORS[c].color;
          g.lineWidth = 1.5 * px;
          g.globalAlpha = 0.45;
          round.cursors[c].slice(0, move).forEach(done => drawPath(g, done, done.points.length / 2 - 1));
          g.globalAlpha = 1;
          drawPath(g, round.cursors[c][move], i, { x, y });
        }
      }
      for (const { c, x, y } of now) drawArrow(g, x, y, CURSORS[c].color, px);
    });
  });

  // Moves the clock on and says whether the round is over.
  const advance = useEffectEvent((ms: number) => {
    clock.current = Math.min(clock.current + ms * speed, round.length);
    draw();
    if (clock.current < round.length) return false;
    onEnd();
    return true;
  });

  useEffect(() => {
    clock.current = 0;
    draw();
    if (!run) return;
    let before: number | null = null;
    let frame = requestAnimationFrame(function tick(now) {
      // A long gap means the tab was hidden or the page hung; carry on from there instead of skipping ahead.
      const over = advance(before === null ? 0 : Math.min(now - before, 100));
      before = now;
      if (!over) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [round, run]);

  useEffect(() => {
    draw();
    const observer = new ResizeObserver(() => draw());
    canvases.current.forEach(canvas => canvas && observer.observe(canvas));
    return () => observer.disconnect();
  }, [paths, overlay]);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {panels.map((shown, panel) => (
        <figure
          key={overlay ? "both" : panel}
          // The overlay keeps the size of one panel, so nothing below it moves.
          className={`stage relative isolate rounded-[5px] border bg-black/80 transition-colors duration-200 ease-out ${
            overlay ? "md:col-span-2 md:mx-auto md:w-[calc(50%-0.375rem)]" : ""
          } ${guess && !overlay ? (CURSORS[panel].value === human ? "border-white" : "border-white/10") : "border-white/25"} ${
            guess && guess !== human && (overlay || CURSORS[panel].value === guess) ? "nudge" : ""
          }`}
        >
          {/* Behind the canvas, so a label never covers a cursor or its path. */}
          <figcaption className="absolute top-3 left-3 -z-10 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-white/60">
            {shown.map(c => (
              <span key={c} className="flex items-center gap-2">
                <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: CURSORS[c].color }} />
                {CURSORS[c].name}
                {guess && (
                  <span className="rise text-white">
                    {CURSORS[c].value === human ? "human" : "AI"}
                    {CURSORS[c].value === guess && <span className="text-white/60"> · your pick</span>}
                  </span>
                )}
              </span>
            ))}
          </figcaption>
          <canvas
            ref={canvas => {
              canvases.current[panel] = canvas;
            }}
            role="img"
            aria-label={overlay ? "Cursors A and B on top of each other" : `Cursor ${CURSORS[shown[0]].name}`}
            className="block aspect-[3/2] w-full"
          />
        </figure>
      ))}
    </div>
  );
}
