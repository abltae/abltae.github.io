// A game is ten rounds dealt from a pool of files in public/motornet. A round has
// two tracks; a track is one person's moves, drawn as recorded and by both models.
// Every version of a move has the same start, end and duration, so only the
// movement itself can tell them apart.

export type Source = "real" | "new" | "v7";
export type Answer = "real" | "one" | "ai";

type Track = {
  s: [x: number, y: number];
  o: number; // the order of the versions, as an index into ORDERS
  d: number[]; // ms per move
  v: number[][][]; // version > move > steps in px as x, y, x, y, …
};
type RoundFile = { box: boolean; m: [x: number, y: number, width: number][]; t: [Track, Track] };

export type Move = { ms: number; points: number[] };
export type Round = {
  id: number;
  sources: [a: Source, b: Source];
  box: boolean;
  targets: RoundFile["m"];
  cursors: [a: Move[], b: Move[]];
  starts: number[]; // ms at which each move begins, the same for both cursors
  length: number;
};

export const STAGE = { width: 960, height: 640 };
export const STEP = 1000 / 120; // ms between points
export const ROUNDS = 10;
const POOL = 120;

const SOURCES: Source[] = ["real", "new", "v7"];
const MODELS: Source[] = ["new", "v7"];
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

const LEAD = 450; // before the first move
const GAP = 300; // between moves, after the slower cursor has arrived
const TAIL = 500;

const pick = <T,>(from: readonly T[]) => from[Math.floor(Math.random() * from.length)];

function shuffled<T>(from: T[]) {
  const list = [...from];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function truth([a, b]: [Source, Source]): Answer {
  if (a === "real" && b === "real") return "real";
  return a === "real" || b === "real" ? "one" : "ai";
}

// Each answer is equally likely, so always giving the same one scores no better than guessing.
function dealSources(): [Source, Source] {
  const answer = pick<Answer>(["real", "one", "ai"]);
  if (answer === "real") return ["real", "real"];
  if (answer === "ai") return [pick(MODELS), pick(MODELS)];
  return Math.random() < 0.5 ? ["real", pick(MODELS)] : [pick(MODELS), "real"];
}

function readTrack(track: Track, source: Source): Move[] {
  const version = track.v[ORDERS[track.o].indexOf(SOURCES.indexOf(source))];
  let [x, y] = track.s;
  return version.map((steps, move) => {
    const points = [x, y];
    for (let i = 0; i < steps.length; i += 2) points.push((x += steps[i]), (y += steps[i + 1]));
    return { ms: track.d[move], points };
  });
}

async function loadRound(id: number): Promise<Round> {
  const response = await fetch(`/motornet/${String(id).padStart(3, "0")}.json`);
  if (!response.ok) throw new Error(`Round ${id}: HTTP ${response.status}`);
  const file: RoundFile = await response.json();
  const sources = dealSources();
  const tracks = shuffled(file.t);
  const cursors: Round["cursors"] = [readTrack(tracks[0], sources[0]), readTrack(tracks[1], sources[1])];
  let at = LEAD;
  const starts = cursors[0].map((move, i) => {
    const start = at;
    at += Math.max(move.ms, cursors[1][i].ms) + GAP;
    return start;
  });
  return { id, sources, box: file.box, targets: file.m, cursors, starts, length: at - GAP + TAIL };
}

/** Ten different rounds with freshly drawn cursors. */
export function deal(): Promise<Round[]> {
  const ids = shuffled(Array.from({ length: POOL }, (_, i) => i)).slice(0, ROUNDS);
  return Promise.all(ids.map(loadRound));
}
