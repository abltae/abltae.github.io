import {
  agent, arrow, circle, ghost, group, hair, ink, label, line, packets, paper, path, rect, series, silver,
} from "../drawing.mjs";
import { bidLevels, book, dollars, market } from "../finance.mjs";
import { ease, phase } from "../timeline.mjs";

const millions = depth => "$" + Number((depth / 1_000_000).toFixed(3)) + "M";
const bp = value => value.toFixed(1) + " bp";
const stressed = book(market.stress);
const common = [true, true, false, true, true, false, true, false, true, true];

// Each side has five price levels. The inside gap scales with spread,
// independently of the amount available at each level.
function orderBook({ w, compact, hatch }, state, arrivals) {
  const mid = w / 2;
  const gap = (compact ? 10 : 21) * state.spread / 5;
  const length = compact ? 70 : 142;
  const height = 16;
  const y = 124;
  return group([
    label(mid - 28, 31, "Bids", "end"),
    label(mid + 28, 31, "Asks"),
    line(mid, 44, mid, 204, ghost, "1 4"),
    series(10, i => {
      const side = i < 5 ? -1 : 1;
      const row = i % 5;
      const top = y + (row - 2) * 29 - height / 2;
      const size = length * state.fraction * (arrivals ? arrivals[i] : 1);
      const origin = mid + side * gap;
      const x = side < 0 ? origin - size : origin;
      return group([
        rect(mid + side * (compact ? 10 : 21) - (side < 0 ? length : 0), top, length, height, "none", hair),
        size > 0 && rect(x, top, size, height, side < 0 ? ink : hatch, ink),
        size > 0 && series(4, j => line(x + (j + 1) * size / 5, top, x + (j + 1) * size / 5, top + height, paper)),
      ]);
    }),
    !arrivals && group([
      line(mid - gap, 203, mid + gap, 203, ink),
      line(mid - gap, 193, mid - gap, 209, ink),
      line(mid + gap, 193, mid + gap, 209, ink),
      label(mid, 233, "Spread " + bp(state.spread), "middle"),
    ]),
  ]);
}

export function quotes(scene) {
  const { t, compact, w, mesh } = scene;
  const times = [0.08, 0.4, 0.19, 0.59, 0.31, 0.49, 0.15, 0.53, 0.23, 0.36];
  const arrivals = times.map(start => phase(t, start + 0.13, start + 0.22));
  const total = arrivals.reduce((sum, value) => sum + value, 0) * market.depth / arrivals.length;
  return group([
    series(10, i => {
      const row = i % 5;
      const side = i < 5 ? -1 : 1;
      const edge = (compact ? 18 : 38) + (row - 2) ** 2 * (compact ? 6 : 10);
      const x = side < 0 ? edge : w - edge;
      const y = 124 + (row - 2) * 44;
      const endX = w / 2 + side * (compact ? 80 : 163);
      const endY = 124 + (row - 2) * 29;
      const packet = phase(t, times[i], times[i] + 0.19);
      return group([
        line(x, y, endX, endY, ghost, "2 4"),
        packets(x, y, endX, endY, packet, 3),
        agent(x, y, arrivals[i] > 0 ? ink : mesh, packet > 0 && packet < 1),
      ]);
    }),
    orderBook(scene, book(0), arrivals),
    label(w / 2, 256, millions(total) + " quoted", "middle"),
  ]);
}

function wave(origin, y, radius, fade) {
  return group(series(3, ring => {
    const r = radius - ring * 10;
    if (r < 2) return null;
    const extent = Math.asin(Math.min(1, 89 / r));
    const points = series(61, i => {
      const angle = (i / 30 - 1) * extent;
      return (i ? "L" : "M") + (origin + Math.cos(angle) * r) + " " + (y + Math.sin(angle) * r);
    });
    return path(points.join(""), ring ? ghost : ink, "none", "2 4");
  }), 0, 0, fade);
}

export function signal({ w, compact, t, mesh, hatch }) {
  const origin = 19;
  const radius = (w - 26) * phase(t, 0.11, 0.78);
  const y = 136;
  return group([
    label(origin, 30, "Risk signal", "start", silver),
    line(origin, y, w - 18, y, ghost, "2 6"),
    wave(origin, y, 37, phase(t, 0.11, 0.22) * 0.65),
    wave(origin, y, radius, 1 - phase(t, 0.7, 0.81)),
    path(`M${origin} ${y - 10}l10 10l-10 10l-10 -10Z`, ink, ink),
    series(10, i => {
      const row = i % 2;
      const x = 74 + (w - 113) * Math.floor(i / 2) / 4 + row * 13;
      const cy = y + (row ? 1 : -1) * [63, 37, 42, 67, 54, 48, 34, 69, 56, 33][i];
      const seen = radius >= Math.hypot(x - origin, cy - y);
      const cut = common[i] && seen;
      return group([
        line(x, y, x, cy, seen ? silver : ghost, "1 5"),
        agent(x, cy, cut ? hatch : mesh, cut, compact ? 10 : 13),
        rect(x - 14, cy + 21, 28, 5, "none", ghost),
        rect(x - 14, cy + 21, cut ? 9 : 28, 5),
      ]);
    }),
    agent(25, 263, hatch, true, 9),
    label(46, 268, "Cut size"),
    agent(w - 141, 263, mesh, false, 9),
    label(w - 120, 268, "Keep quoting"),
  ]);
}

export function correlation({ w, t, compact, mesh, hatch }) {
  const start = compact ? 45 : 75;
  const span = w - start - 14;
  const locked = ease(phase(t, 0.14, 0.77));
  const period = span / 5;
  return group([
    label(10, 28, "Shared rule", "start", silver),
    series(5, beat => {
      const x = start + (beat + 0.5) * period;
      return group([rect(x - 7, 42, 14, 122, mesh)], 0, 0, phase(t, 0.67, 0.82) * 0.4);
    }),
    label(10, 200, "Independent rules", "start", silver),
    series(6, row => {
      const shared = row < 4;
      const y = 65 + row * 31 + (shared ? 0 : 45);
      return group([
        agent(start - 25, y - 5, shared ? ink : hatch, shared && locked === 1, 9),
        line(start, y, w - 12, y, ghost),
        series(5, beat => {
          const offset = 0.32 * Math.sin(row * 3.8 + beat * 1.13 + 2);
          const phaseShift = shared ? offset * (1 - locked) : offset + 0.04 * Math.sin(locked * 6 + row);
          const x = start + (beat + 0.5 + phaseShift) * period;
          return path(`M${x - 6} ${y}h3v-15h6v15h3`, shared ? ink : silver, paper);
        }),
      ]);
    }),
    line(start, 295, w - 14, 295, silver),
    arrow(w - 14, 295),
    label(10, 300, "t", "start", silver),
  ]);
}

export function withdrawal(scene) {
  const { w, t, compact } = scene;
  const stress = Math.round(market.stress * phase(t, 0.12, 0.79));
  const state = book(stress);
  return group([
    orderBook(scene, state),
    label(10, 271, (compact ? "Stress " : "Market stress ") + stress + "/100", "start", silver),
    label(w - 10, 271, millions(state.depth) + " depth", "end"),
  ]);
}

function ladder(state, sold, baseline, hatch) {
  const levels = bidLevels(state.depth, sold);
  const maxWidth = 124;
  const complete = sold === market.sell;
  return group([
    label(4, 18, baseline ? "Baseline" : "Stressed"),
    label(278, 18, bp(state.spread) + " spread", "end", silver),
    line(4, 32, 278, 32, ghost),
    label(4, 56, "Bid", "start", silver),
    rect(55, 43, 15, 14, hatch, silver),
    label(78, 56, "taken", "start", silver),
    label(278, 56, "Filled", "end", silver),
    levels.map(({ quantity, filled }, i) => {
      const y = 70 + i * 26;
      const length = maxWidth * quantity / market.sell;
      const used = length * filled / quantity;
      return group([
        label(4, y + 13, i ? "−" + i + "t" : "Best", "start", silver),
        rect(55, y, length, 15, ink),
        used > 0 && rect(55, y, used, 15, hatch, ink),
        label(278, y + 13, filled ? dollars(filled) : "—", "end", filled ? ink : silver),
      ]);
    }),
    label(4, 223, dollars(levels[0].quantity) + " per bid", "start", silver),
    label(4, 251, "Impact"),
    label(278, 251, complete ? bp(state.impact) : "pending", "end"),
  ]);
}

export function impact({ w, t, compact, hatch }) {
  const sold = Math.round(phase(t, 0.21, 0.78) * market.sell);
  const x = compact ? 11 : 4;
  return group([
    label(w / 2, 26, "Sell $1M · t = one tick", "middle"),
    [book(0), stressed].map((state, i) => group([
      packets(140, -31, 140, 1, phase(t, 0.08, 0.21), 3),
      ladder(state, sold, !i, hatch),
    ], x + (compact ? 0 : 310 * i), 56 + (compact ? 274 * i : 0))),
  ]);
}

export function fragility({ w, t, compact, mesh, hatch }) {
  const x = w / 2;
  const y = 127;
  const rx = compact ? 121 : 215;
  const ry = 83;
  const stress = Math.round(market.stress * phase(t, 0.23, 0.69));
  const state = book(stress);
  const sharedDepth = book(stress, 100).fraction;
  const diverseDepth = book(stress, 0).fraction;
  const feedback = phase(t, 0.68, 0.84);
  return group([
    label(x, 21, "Stress " + stress + " / 100", "middle", silver),
    circle(x, y, 85 * phase(t, 0.09, 0.44), "none", t < 0.45 ? silver : "none", "2 6"),
    series(10, i => {
      const angle = (i + 0.5) * Math.PI / 5;
      const dx = rx * Math.cos(angle);
      const dy = ry * Math.sin(angle);
      const cut = common[i] && stress > 35;
      const remaining = common[i] ? sharedDepth : diverseDepth;
      const distance = cut ? phase(stress, 35, market.stress) : 0;
      const pulse = phase(t, 0.13, 0.43);
      return group([
        line(x + dx, y + dy, x + dx * distance, y + dy * distance, ghost, "2 5"),
        packets(x, y, x + dx, y + dy, pulse, 3),
        agent(x + dx, y + dy, cut ? paper : mesh, cut, 10),
        rect(x + dx - 12, y + dy + 18, 24 * remaining, 4),
      ]);
    }),
    // The same fraction drives the central bid/ask cross-section and labels.
    group([
      rect(-67, -31, 134, 62, paper),
      series(12, i => group([
        rect(-60 + i * 10, -22, 7, 44, "none", hair),
        rect(-60 + i * 10, -22 * state.fraction, 7, 44 * state.fraction, i < 6 ? ink : hatch, silver),
      ])),
    ], x, y),
    group([
      path(`M${x} ${y + 30}v38`, silver, "none", "3 4"),
      path(`M${x - 4} ${y + 61}l4 7l4 -7`, ink),
      label(x, 250, "Price move → risk check", "middle", silver),
    ], 0, 0, feedback),
    label(10, 287, "Diversified", "start", silver),
    label(w - 10, 287, millions(book(stress, 0).depth), "end"),
    label(10, 317, "70% shared rule", "start", silver),
    label(w - 10, 317, millions(state.depth), "end"),
  ]);
}
