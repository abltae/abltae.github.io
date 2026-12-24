// Receives finished motornet games from the site and shows them to the owner.
//   POST /games         one finished game, sent by the game itself
//   GET  /              the results page (password)
//   GET  /guesses.csv   every guess (password)
import { RANKS, ROUNDS, tally } from "../src/app/(site)/blog/motornet/scoring.ts";

const SOURCES = ["real", "new", "v7"];
const MODELS = ["new", "v7"];
const MAX_BYTES = 8000;

// Before it was a game (kind "game"), it was a survey of ten guesses, first with three
// answers and then with four. Those are still accepted, in case one is waiting in a browser.
const RIGHT = {
  game: a => (a === "real" ? "a" : "b"),
  four: (a, b) => (a === "real" ? (b === "real" ? "both" : "a") : b === "real" ? "b" : "neither"),
  three: (a, b) => (a === "real" && b === "real" ? "real" : a === "real" || b === "real" ? "one" : "ai"),
};
const GUESSES = { game: ["a", "b"], four: ["a", "b", "both", "neither"], three: ["real", "one", "ai"] };
const number = (value, min, max) => typeof value === "number" && value >= min && value <= max;
const uuid = value => typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);

/** The game with its score worked out here, or null if anything in it is off. */
export function readGame(game) {
  if (!game || !uuid(game.id) || !uuid(game.player)) return null;
  if (!["mouse", "touch"].includes(game.device) || !number(game.width, 100, 20000) || !number(game.seconds, 0, 86400)) return null;
  if (!Array.isArray(game.guesses) || !game.guesses.length || game.guesses.length > ROUNDS) return null;
  const kind = game.kind === "game" ? "game" : game.guesses.every(g => GUESSES.three.includes(g?.guess)) ? "three" : "four";
  const guesses = [];
  for (const g of game.guesses) {
    const ok =
      g && Number.isInteger(g.round) && number(g.round, 0, 9999) && SOURCES.includes(g.a) && SOURCES.includes(g.b) &&
      GUESSES[kind].includes(g.guess) && number(g.seconds, 0, 86400) && Number.isInteger(g.plays) && number(g.plays, 1, 10000) &&
      Array.isArray(g.speeds) && g.speeds.length > 0 && g.speeds.length <= 4 && g.speeds.every(s => [0.25, 0.5, 1, 2].includes(s)) &&
      typeof g.paths === "boolean" && typeof g.overlay === "boolean";
    if (!ok) return null;
    guesses.push({ ...g, correct: RIGHT[kind](g.a, g.b) === g.guess });
  }
  const answers = guesses.map(g => g.correct);
  const { right, points, longest } = tally(answers);
  if (kind !== "game") return guesses.length === ROUNDS ? { ...game, kind, guesses, right, points: null, longest: null } : null;
  // One human a round, and the game stops exactly when the lives or the rounds run out.
  if (guesses.some(g => (g.a === "real") === (g.b === "real"))) return null;
  if (!tally(answers).over || tally(answers.slice(0, -1)).over) return null;
  return { ...game, kind, guesses, right, points, longest };
}

/** An IPv6 connection hands out changing addresses; its first half stays the same. */
export function networkOf(ip) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::").map(part => (part ? part.split(":") : []));
  const groups = tail ? [...head, ...Array(Math.max(8 - head.length - tail.length, 0)).fill("0"), ...tail] : head;
  return groups.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(":");
}

/** A code that is the same for the same network, and can't be turned back into the address without the key. */
async function networkCode(ip, key) {
  if (!ip || !key) return null;
  const bytes = text => new TextEncoder().encode(text);
  const hmac = await crypto.subtle.importKey("raw", bytes(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const code = new Uint8Array(await crypto.subtle.sign("HMAC", hmac, bytes(networkOf(ip))));
  return Array.from(code.slice(0, 8), byte => byte.toString(16).padStart(2, "0")).join("");
}

const find = (text, names) => names.find(([pattern]) => pattern.test(text))?.[1] ?? "other";

/** Only the kind of browser, such as "Chrome on macOS"; the full user agent is not kept. */
export const browserOf = agent =>
  `${find(agent, [[/Edg/, "Edge"], [/OPR|Opera/, "Opera"], [/SamsungBrowser/, "Samsung"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]])} on ${find(agent, [[/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Android/, "Android"], [/Windows/, "Windows"], [/CrOS/, "ChromeOS"], [/Mac OS X/, "macOS"], [/Linux/, "Linux"]])}`;

async function save(request, env, headers) {
  const reply = (status, body) => Response.json(body, { status, headers });
  // The address itself is never stored, only the code made from it.
  const ip = request.headers.get("CF-Connecting-IP");
  const { success } = await env.LIMIT.limit({ key: ip ?? "local" });
  if (!success) return reply(429, { error: "Too many games at once" });
  const text = await request.text();
  if (text.length > MAX_BYTES) return reply(413, { error: "Too large" });
  let game = null;
  try {
    game = readGame(JSON.parse(text));
  } catch {}
  if (!game) return reply(400, { error: "Not a finished game" });

  // OR IGNORE: a game that is sent again after a lost reply is not counted twice.
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO games (id, finished_at, player, score, seconds, device, width, kind, rounds, points, streak, network, browser, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(game.id, new Date().toISOString(), game.player, game.right, game.seconds, game.device, Math.round(game.width), game.kind, game.guesses.length, game.points, game.longest,
        await networkCode(ip, env.NETWORK_KEY), browserOf(request.headers.get("User-Agent") ?? ""), request.cf?.country ?? null),
    ...game.guesses.map((g, i) =>
      env.DB.prepare("INSERT OR IGNORE INTO guesses VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(game.id, i + 1, g.round, g.a, g.b, g.guess, +g.correct, g.seconds, g.plays, g.speeds.join(" "), +g.paths, +g.overlay)),
  ]);
  return reply(201, { saved: true });
}

async function allowed(request, env) {
  const [scheme, code] = (request.headers.get("Authorization") ?? "").split(" ");
  if (scheme !== "Basic" || !code || !env.PASSWORD) return false;
  let password = "";
  try {
    password = atob(code).split(":").slice(1).join(":");
  } catch {
    return false;
  }
  const hash = text => crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const [x, y] = await Promise.all([hash(password), hash(env.PASSWORD)]);
  return crypto.subtle.timingSafeEqual(x, y);
}

const NAME = { real: "Real person", new: "New version", v7: "V7 + critics" };
const percent = (part, all) => (all ? `${Math.round((100 * part) / all)}%` : "–");
const table = (head, rows) =>
  `<div class="wide"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`)
    .join("")}</tbody></table></div>`;

/** Where a share truly lies, 19 times out of 20 (Wilson). Wide while there are few rounds. */
function range(part, all) {
  if (!all) return "–";
  const z = 1.96;
  const p = part / all;
  const middle = (p + z ** 2 / (2 * all)) / (1 + z ** 2 / all);
  const spread = (z * Math.sqrt((p * (1 - p)) / all + z ** 2 / (4 * all ** 2))) / (1 + z ** 2 / all);
  return `${Math.round(100 * (middle - spread))} to ${Math.round(100 * (middle + spread))}%`;
}

/**
 * Numbers the players in order of their first game. One browser is one player. Two browsers on
 * the same network are "probably" one person if they are also the same kind, and "maybe" if not.
 * Expects the games oldest first.
 */
export function playersOf(games) {
  const players = new Map();
  for (const game of games) {
    if (!players.has(game.player)) players.set(game.player, { number: players.size + 1, games: [], probably: new Set(), maybe: new Set() });
    players.get(game.player).games.push(game);
  }
  const all = [...players.values()];
  const kind = game => `${game.network} ${game.browser} ${game.device}`;
  for (const one of all)
    for (const other of all) {
      if (one === other) continue;
      const share = by => one.games.some(g => g.network && other.games.some(o => o.network && by(g) === by(o)));
      if (share(kind)) one.probably.add(other.number);
      else if (share(g => g.network)) one.maybe.add(other.number);
    }
  return players;
}

/** Someone's first game: not their browser's second, and not probably the same person as an earlier player. */
const isFirst = (game, player) => player.games[0] === game && ![...player.probably].some(number => number < player.number);

async function results(env) {
  const all = async sql => (await env.DB.prepare(sql).all()).results;
  const [games, [surveys], rounds, [h]] = await Promise.all([
    all("SELECT * FROM games WHERE kind = 'game' ORDER BY finished_at"),
    all("SELECT COUNT(*) n FROM games WHERE kind != 'game'"),
    all("SELECT q.game_id, CASE WHEN q.a = 'real' THEN q.b ELSE q.a END model, COUNT(*) n, SUM(1 - q.correct) fooled FROM guesses q JOIN games g ON g.id = q.game_id WHERE g.kind = 'game' GROUP BY 1, 2"),
    all("SELECT AVG(q.seconds) seconds, AVG(q.plays) plays, AVG(q.paths) paths, AVG(q.overlay) overlay, AVG(q.speeds LIKE '%0.%') slow FROM guesses q JOIN games g ON g.id = q.game_id WHERE g.kind = 'game'"),
  ]);
  const sum = (list, of) => list.reduce((total, item) => total + of(item), 0);
  const players = playersOf(games);
  const people = [...players.values()];
  const again = people.filter(p => p.games.length > 1);
  const linked = people.filter(p => p.probably.size);
  const first = new Set(games.filter(g => isFirst(g, players.get(g.player))).map(g => g.id));
  const rankOf = value => RANKS.findLastIndex(({ from }) => value >= from);
  const ranks = RANKS.map((_, i) => games.filter(g => rankOf(g.points) === i).length);
  const most = Math.max(1, ...ranks);
  const modelRows = MODELS.flatMap(id =>
    [["all games", () => true], ["first games", r => first.has(r.game_id)]].map(([label, wanted]) => {
      const mine = rounds.filter(r => r.model === id && wanted(r));
      const [n, fooled] = [sum(mine, r => r.n), sum(mine, r => r.fooled)];
      return [`${NAME[id]}, ${label}`, n, percent(fooled, n), range(fooled, n)];
    }),
  );
  const right = list => percent(sum(list, g => g.score), sum(list, g => g.rounds));
  const day = game => game.finished_at.slice(0, 16).replace("T", " ");
  const list = (word, numbers) => (numbers.size ? [`${word} ${[...numbers].map(n => `#${n}`).join(", ")}`] : []);
  const links = p => [...list("probably", p.probably), ...list("maybe", p.maybe)].join("; ") || "–";
  const playerRows = [...people]
    .sort((a, b) => b.games.length - a.games.length || b.number - a.number)
    .slice(0, 100)
    .map(p => {
      const last = p.games.at(-1);
      return [`#${p.number}`, p.games.length, right(p.games.slice(0, 1)), p.games.length > 1 ? right(p.games.slice(1)) : "–", Math.max(...p.games.map(g => g.points)).toLocaleString("en-US"), day(last), last.browser ?? "–", last.country ?? "–", links(p)];
    });
  const gameRows = games.slice(-100).reverse().map(g => {
    const p = players.get(g.player);
    return [day(g), `#${p.number}`, p.games.indexOf(g) + 1, g.points.toLocaleString("en-US"), RANKS[rankOf(g.points)].name, `${g.score} of ${g.rounds}`, g.streak, (g.seconds / 60).toFixed(1), g.device];
  });
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const earlier = surveys.n ? `<p>${plural(surveys.n, "earlier game")}, from before it had points and lives, ${surveys.n === 1 ? "is" : "are"} only in the CSV.</p>` : "";
  const body = games.length
    ? `<p class="big">${plural(games.length, "game")}, ${plural(people.length, "player")}, ${right(games)} of rounds right</p>
<p>Guessing gets 50%. A game lasts ${(sum(games, g => g.rounds) / games.length).toFixed(1)} rounds and ${(sum(games, g => g.seconds) / games.length / 60).toFixed(1)} minutes on average.</p>
<h2>Mistaken for the human</h2>
<p>How often players picked the model over the real person. At 50% they can't tell the two apart. The range is where the true share probably lies; it narrows with more rounds. First games leave out everyone who has played before.</p>
${table(["Model", "Rounds", "Fooled", "Range"], modelRows)}
<h2>Players</h2>
<p>${again.length} of ${plural(people.length, "player")} played more than once.${linked.length ? ` ${linked.length} are probably the same person as another player.` : ""}</p>
<p>A player is one browser. Probably: another browser of the same kind on the same network, as after clearing it or in a private window. Maybe: the same network only, such as a home, a school or a second device.</p>
${table(["Player", "Games", "Right, first", "Right, later", "Best", "Last played (UTC)", "Browser", "Country", "Same person?"], playerRows)}
<h2>Ranks</h2>
<p>${Math.round(sum(games, g => g.points) / games.length).toLocaleString("en-US")} points on average, ${Math.max(...games.map(g => g.points)).toLocaleString("en-US")} at best.</p>
${table(["Rank", "From", "Games", ""], RANKS.map(({ name, from }, i) => [name, from.toLocaleString("en-US"), ranks[i], `<i style="width:${Math.round((160 * ranks[i]) / most)}px"></i>`]))}
<h2>How people played, per round</h2>
${table(["", ""], [["Time to answer", `${Math.round(h.seconds)} s`], ["Plays", h.plays.toFixed(1)], ["Showed paths", percent(h.paths, 1)], ["Overlaid the cursors", percent(h.overlay, 1)], ["Used slow motion", percent(h.slow, 1)]])}
<h2>Latest games</h2>
${table(["Finished (UTC)", "Player", "Their game", "Points", "Rank", "Right", "Streak", "Minutes", "Device"], gameRows)}
${earlier}<p><a href="/guesses.csv">Download every guess (CSV)</a></p>`
    : `<p class="big">No finished games yet.</p>${earlier}${surveys.n ? '<p><a href="/guesses.csv">Download every guess (CSV)</a></p>' : ""}`;
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>motornet results</title>
<style>:root{color-scheme:dark}body{max-width:60rem;margin:0 auto;padding:3rem 1.5rem;background:#000;color:#ffffffe6;font:16px/1.5 system-ui}h1{font-size:2.25rem;margin:0 0 1.5rem}h2{font-size:1.25rem;margin:2.5rem 0 .5rem}.big{font-size:1.125rem}.wide{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:.5rem 1rem .5rem 0;border-bottom:1px solid #ffffff33;text-align:left;font-variant-numeric:tabular-nums}thead th{color:#ffffff99;font-weight:400}tbody th{font-weight:400}i{display:block;height:8px;background:#fff}a{color:#fff}</style>
<h1>motornet results</h1>${body}</html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function csv(env) {
  const { results: rows } = await env.DB.prepare(
    "SELECT g.finished_at, g.kind, g.id game, g.player, g.score, g.rounds, g.points, g.streak, g.device, g.width, g.network, g.browser, g.country, q.n, q.round, q.a, q.b, q.guess, q.correct, q.seconds, q.plays, q.speeds, q.paths, q.overlay FROM guesses q JOIN games g ON g.id = q.game_id ORDER BY g.finished_at, q.n",
  ).all();
  const head = Object.keys(rows[0] ?? { empty: "" });
  return new Response([head, ...rows.map(r => head.map(k => r[k]))].map(r => r.join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="motornet-guesses.csv"', "Cache-Control": "no-store" },
  });
}

const worker = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/games") {
      const headers = { "Access-Control-Allow-Origin": env.SITE, "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
      if (request.method !== "POST") return new Response("Use POST", { status: 405, headers });
      if (request.headers.get("Origin") !== env.SITE) return new Response("Only from the site", { status: 403, headers });
      return save(request, env, headers);
    }
    if (request.method !== "GET" || !["/", "/guesses.csv"].includes(pathname)) return new Response("Not found", { status: 404 });
    if (!(await allowed(request, env)))
      return new Response("This page needs the password.", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="motornet results", charset="UTF-8"' } });
    return pathname === "/" ? results(env) : csv(env);
  },
};

export default worker;
