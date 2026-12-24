// Finished games go to a small Cloudflare Worker (see /worker), because GitHub
// Pages can't store anything. A game waits in the browser until it has arrived,
// so a lost connection doesn't lose it.
import type { Answer, Source } from "./rounds";

const API = process.env.NEXT_PUBLIC_MOTORNET_API ?? "https://motornet.abltae.workers.dev";
const WAITING = "motornet-waiting";
const PLAYER = "motornet-player";

export type Guess = {
  round: number;
  a: Source;
  b: Source;
  guess: Answer;
  seconds: number;
  plays: number;
  speeds: number[];
  paths: boolean;
  overlay: boolean;
};
type Game = {
  kind: "game"; // the first versions, a survey of ten guesses, didn't send this
  id: string;
  player: string;
  device: "mouse" | "touch";
  width: number;
  seconds: number;
  guesses: Guess[];
};

// Storage can be blocked (private windows, strict settings); the game still works without it.
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function playerId() {
  const id = read(PLAYER) ?? crypto.randomUUID();
  write(PLAYER, id);
  return id;
}

function waiting(): Game[] {
  try {
    return JSON.parse(read(WAITING) ?? "[]");
  } catch {
    return [];
  }
}

export function finishedGame(guesses: Guess[], seconds: number): Game {
  return {
    kind: "game",
    id: crypto.randomUUID(),
    player: playerId(),
    device: window.matchMedia("(pointer: coarse)").matches ? "touch" : "mouse",
    width: window.innerWidth,
    seconds,
    guesses,
  };
}

async function send(game: Game) {
  try {
    const response = await fetch(`${API}/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(game),
      keepalive: true, // still arrives if the tab is closed right away
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Sends one game, keeping it for later if it doesn't arrive. */
export async function sendGame(game: Game) {
  write(WAITING, JSON.stringify([...waiting().filter(other => other.id !== game.id), game].slice(-20)));
  const arrived = await send(game);
  if (arrived) write(WAITING, JSON.stringify(waiting().filter(other => other.id !== game.id)));
  return arrived;
}

/** Tries the games again that never arrived on an earlier visit. */
export async function sendWaiting() {
  for (const game of waiting()) await sendGame(game);
}
