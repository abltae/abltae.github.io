import type { Round } from "./rounds";
import { ROUNDS, RANKS, type Tally } from "./scoring";
import { CURSORS, drawArrow } from "./stage";

export const ADDRESS = "abltae.github.io/blog/motornet";
const SIZE = 1080;
const EDGE = 84;

/** The result as text, with a square per round: white for right, black for wrong. */
export function resultText(result: Tally, answers: boolean[]) {
  return [
    `motornet · ${RANKS[result.rank].name}`,
    `${result.points.toLocaleString("en-US")} points, ${result.right} of ${result.rounds} right, best streak ${result.longest}`,
    answers.map(correct => (correct ? "⬜" : "⬛")).join(""),
    `https://${ADDRESS}`,
  ].join("\n");
}

const modelMoves = (round: Round) => round.cursors[round.sources[0] === "real" ? 1 : 0];

function trace(g: CanvasRenderingContext2D, round: Round) {
  g.beginPath();
  for (const { points } of modelMoves(round)) for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
}

// The backdrop is the game itself: every path the models drew against this player.
function drawBackdrop(g: CanvasRenderingContext2D, rounds: Round[]) {
  const scale = 1.35;
  g.save();
  g.translate(-60, 40);
  g.scale(scale, scale);
  g.strokeStyle = "rgb(255 255 255 / 0.18)";
  g.lineWidth = 2 / scale;
  for (const round of rounds) {
    trace(g, round);
    g.stroke();
  }
  g.restore();
  // Fades out behind the figures.
  const fade = g.createLinearGradient(0, 380, 0, 760);
  fade.addColorStop(0, "rgb(0 0 0 / 0)");
  fade.addColorStop(1, "rgb(0 0 0 / 1)");
  g.fillStyle = fade;
  g.fillRect(0, 380, SIZE, SIZE - 380);
}

// The model's last path in full, fitted into the space above the rank.
function drawLatest(g: CanvasRenderingContext2D, round: Round) {
  const all = modelMoves(round).flatMap(({ points }) => points);
  const xs = all.filter((_, i) => i % 2 === 0);
  const ys = all.filter((_, i) => i % 2 === 1);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const scale = Math.min(540 / width, 270 / height, 1.6);
  g.save();
  g.translate(SIZE - EDGE - 30 - width * scale, 90 + (270 - height * scale) / 2);
  g.scale(scale, scale);
  g.translate(-left, -top);
  trace(g, round);
  g.strokeStyle = CURSORS[1].color;
  g.lineWidth = 4 / scale;
  g.stroke();
  const [x, y] = all.slice(-2);
  drawArrow(g, x, y, CURSORS[1].color, 2.6 / scale);
  g.restore();
}

/** Draws the results card as a square PNG. */
export async function makeCard(result: Tally, answers: boolean[], rounds: Round[]) {
  const sans = getComputedStyle(document.body).fontFamily;
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono") || "monospace";
  await Promise.all([document.fonts.load(`600 40px ${sans}`), document.fonts.load(`400 40px ${sans}`), document.fonts.load(`400 40px ${mono}`)]);

  const canvas = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE });
  const g = canvas.getContext("2d")!;
  const write = (text: string, x: number, y: number, font: string, color = "#ffffff") => {
    g.font = font;
    g.fillStyle = color;
    g.fillText(text, x, y);
  };
  g.fillStyle = "#000000";
  g.fillRect(0, 0, SIZE, SIZE);
  g.lineJoin = "round";
  drawBackdrop(g, rounds);
  drawLatest(g, rounds[rounds.length - 1]);

  write("motornet", EDGE, 120, `600 44px ${sans}`);
  RANKS[result.rank].name.split(" ").forEach((word, i) => write(word, EDGE - 6, 520 + i * 128, `600 140px ${sans}`));

  const gap = 12;
  const mark = (SIZE - 2 * EDGE - gap * (ROUNDS - 1)) / ROUNDS;
  for (let i = 0; i < ROUNDS; i++) {
    g.beginPath();
    g.roundRect(EDGE + i * (mark + gap) + 1.5, 726, mark - 3, 16, 8);
    g.fillStyle = answers[i] ? "#ffffff" : answers[i] === false ? "#000000" : "rgb(255 255 255 / 0.15)";
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = answers[i] ? "#ffffff" : "rgb(255 255 255 / 0.6)";
    if (answers[i] !== undefined) g.stroke();
  }

  const figures = [
    [result.points.toLocaleString("en-US"), "points"],
    [`${result.accuracy}%`, "accuracy"],
    [String(result.longest), "best streak"],
  ];
  figures.forEach(([value, label], i) => {
    const x = EDGE + (i * (SIZE - 2 * EDGE)) / 3;
    write(value, x, 856, `600 72px ${sans}`);
    write(label, x, 902, `400 32px ${sans}`, "rgb(255 255 255 / 0.7)");
  });
  write(ADDRESS, EDGE, 1004, `400 28px ${mono}`, "rgb(255 255 255 / 0.7)");

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The card could not be drawn");
  return new File([blob], "motornet.png", { type: "image/png" });
}
