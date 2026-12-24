// Receives finished motornet games from the site and shows them to the owner.
//   POST /games         one finished game, sent by the game itself
//   GET  /              the results page (password)
//   GET  /guesses.csv   every guess (password)
const SOURCES = ["real", "new", "v7"];
const GUESSES = ["a", "b", "both", "neither"]; // which cursor is a real person
const ROUNDS = 10;
const MAX_BYTES = 8000;

const truth = (a, b) => (a === "real" ? (b === "real" ? "both" : "a") : b === "real" ? "b" : "neither");
// The first games had three answers: both real, one of each, both AI. "One of each"
// doesn't say which cursor, so those games count in the scores but not in the tables of answers.
const OLD_GUESSES = ["real", "one", "ai"];
const oldTruth = (a, b) => ({ a: "one", b: "one", both: "real", neither: "ai" })[truth(a, b)];
const number = (value, min, max) => typeof value === "number" && value >= min && value <= max;
const uuid = value => typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);

/** The game with its score worked out here, or null if anything in it is off. */
export function readGame(game) {
  if (!game || !uuid(game.id) || !uuid(game.player)) return null;
  if (!["mouse", "touch"].includes(game.device) || !number(game.width, 100, 20000) || !number(game.seconds, 0, 86400)) return null;
  if (!Array.isArray(game.guesses) || game.guesses.length !== ROUNDS) return null;
  const old = game.guesses.every(g => OLD_GUESSES.includes(g?.guess));
  const answer = old ? oldTruth : truth;
  const guesses = [];
  for (const g of game.guesses) {
    const ok =
      g && Number.isInteger(g.round) && number(g.round, 0, 9999) && SOURCES.includes(g.a) && SOURCES.includes(g.b) &&
      (old || GUESSES.includes(g.guess)) && number(g.seconds, 0, 86400) && Number.isInteger(g.plays) && number(g.plays, 1, 10000) &&
      Array.isArray(g.speeds) && g.speeds.length > 0 && g.speeds.length <= 4 && g.speeds.every(s => [0.25, 0.5, 1, 2].includes(s)) &&
      typeof g.paths === "boolean" && typeof g.overlay === "boolean";
    if (!ok) return null;
    guesses.push({ ...g, correct: answer(g.a, g.b) === g.guess });
  }
  return { ...game, guesses, score: guesses.filter(g => g.correct).length };
}

async function save(request, env, headers) {
  const reply = (status, body) => Response.json(body, { status, headers });
  // The address is only used to count recent requests; it is never stored.
  const { success } = await env.LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "local" });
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
    env.DB.prepare("INSERT OR IGNORE INTO games VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(game.id, new Date().toISOString(), game.player, game.score, game.seconds, game.device, Math.round(game.width)),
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

async function results(env) {
  const all = async sql => (await env.DB.prepare(sql).all()).results;
  const [[total], scores, pairs, [earlier], habits, recent] = await Promise.all([
    all("SELECT COUNT(*) games, COUNT(DISTINCT player) players, AVG(score) score, AVG(seconds) seconds FROM games"),
    all("SELECT score, COUNT(*) n FROM games GROUP BY score"),
    all("SELECT a, b, guess, COUNT(*) n FROM guesses WHERE guess IN ('a', 'b', 'both', 'neither') GROUP BY 1, 2, 3"),
    all("SELECT COUNT(DISTINCT game_id) n FROM guesses WHERE guess IN ('real', 'one', 'ai')"),
    all("SELECT AVG(seconds) seconds, AVG(plays) plays, AVG(paths) paths, AVG(overlay) overlay, AVG(speeds LIKE '%0.%') slow FROM guesses"),
    all("SELECT * FROM games ORDER BY finished_at DESC LIMIT 100"),
  ]);
  const by = Object.fromEntries(scores.map(r => [r.score, r.n]));
  const most = Math.max(1, ...scores.map(r => r.n));
  const count = test => pairs.reduce((sum, p) => sum + (test(p) ? p.n : 0), 0);
  // Every guess says of both cursors whether they looked real, so each source gets its own rate.
  const calledA = p => p.guess === "a" || p.guess === "both";
  const calledB = p => p.guess === "b" || p.guess === "both";
  const sourceRows = SOURCES.map(s => {
    const shown = count(p => p.a === s) + count(p => p.b === s);
    return [NAME[s], shown, percent(count(p => p.a === s && calledA(p)) + count(p => p.b === s && calledB(p)), shown)];
  });
  const combos = [["real", "real"], ["real", "new"], ["real", "v7"], ["new", "new"], ["v7", "v7"], ["new", "v7"]];
  const pairRows = combos.map(([x, y]) => {
    const here = p => (p.a === x && p.b === y) || (p.a === y && p.b === x);
    const n = count(here);
    const mixed = x === "real" && y !== "real";
    const share = (test, right) => (right ? `<b>${percent(count(p => here(p) && test(p)), n)}</b>` : percent(count(p => here(p) && test(p)), n));
    const one = p => p.guess === "a" || p.guess === "b";
    const person = p => one(p) && p[p.guess] === "real";
    return [
      x === y ? `${NAME[x]}, twice` : `${NAME[x]} and ${NAME[y]}`,
      n,
      x === "real" ? share(person, mixed) : "–",
      y === "real" ? "–" : share(p => one(p) && !person(p), false),
      share(p => p.guess === "both", x === "real" && y === "real"),
      share(p => p.guess === "neither", x !== "real"),
    ];
  });
  const [h] = habits;
  const body = total.games
    ? `<p class="big">${total.games} ${total.games === 1 ? "game" : "games"}, ${total.players} ${total.players === 1 ? "player" : "players"}, ${total.score.toFixed(1)} of 10 right on average</p>
<p>Random guessing gets 2.5 of 10. A game takes ${(total.seconds / 60).toFixed(1)} minutes on average.</p>
${earlier.n ? `<p>${earlier.n} ${earlier.n === 1 ? "game was" : "games were"} played with the first three answers (both real, one of each, both AI), where guessing got 3.3. They count in the scores, but not in the next two tables.</p>\n` : ""}<h2>Called a real person</h2>
<p>A model passes for a person when its share is as high as the real person's.</p>
${table(["Cursor", "Times shown", "Called real"], sourceRows)}
<h2>What people said was real</h2>
<p>Bold is the right answer.</p>
${table(["Shown", "Times", "Only the person", "Only a model", "Both", "Neither"], pairRows)}
<h2>Scores</h2>
${table(["Score", "Games", ""], Array.from({ length: ROUNDS + 1 }, (_, s) => [s, by[s] ?? 0, `<i style="width:${Math.round((200 * (by[s] ?? 0)) / most)}px"></i>`]))}
<h2>How people played, per guess</h2>
${table(["", ""], [["Time to answer", `${Math.round(h.seconds)} s`], ["Plays", h.plays.toFixed(1)], ["Showed paths", percent(h.paths, 1)], ["Overlaid the cursors", percent(h.overlay, 1)], ["Used slow motion", percent(h.slow, 1)]])}
<h2>Latest games</h2>
${table(["Finished (UTC)", "Score", "Minutes", "Player", "Device", "Width"], recent.map(g => [g.finished_at.slice(0, 16).replace("T", " "), g.score, (g.seconds / 60).toFixed(1), g.player.slice(0, 8), g.device, g.width]))}
<p><a href="/guesses.csv">Download every guess (CSV)</a></p>`
    : `<p class="big">No finished games yet.</p>`;
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>motornet results</title>
<style>:root{color-scheme:dark}body{max-width:42rem;margin:0 auto;padding:3rem 1.5rem;background:#000;color:#ffffffe6;font:16px/1.5 system-ui}h1{font-size:2.25rem;margin:0 0 1.5rem}h2{font-size:1.25rem;margin:2.5rem 0 .5rem}.big{font-size:1.125rem}.wide{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{padding:.5rem 1rem .5rem 0;border-bottom:1px solid #ffffff33;text-align:left;font-variant-numeric:tabular-nums}thead th{color:#ffffff99;font-weight:400}tbody th{font-weight:400}i{display:block;height:8px;background:#fff}a{color:#fff}</style>
<h1>motornet results</h1>${body}</html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function csv(env) {
  const { results: rows } = await env.DB.prepare(
    "SELECT g.finished_at, g.id game, g.player, g.score, g.device, g.width, q.n, q.round, q.a, q.b, q.guess, q.correct, q.seconds, q.plays, q.speeds, q.paths, q.overlay FROM guesses q JOIN games g ON g.id = q.game_id ORDER BY g.finished_at, q.n",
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
