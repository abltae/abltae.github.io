import {
  agent, arrow, ghost, group, ink, label, line, packets, paper, path, rect, scale, series, silver,
} from "../drawing.mjs";
import { balances, cents, dollars, hedge, payment, treasury } from "../finance.mjs";
import { ease, phase } from "../timeline.mjs";

const wallet = payment("wallet");
const bank = payment("bank");
const held = payment("bank", treasury.openingCash);

export function instruction({ w, compact, t, mesh, mist }) {
  const x = compact ? 43 : 107;
  const y = compact ? 111 : 95;
  const width = compact ? 164 : 222;
  const progress = phase(t, 0.12, 0.4);
  const left = w - width - (compact ? 6 : 49);
  const rows = ["TX-01", treasury.price + ".00 USD", "To provider"];
  return group([
    line(x + 30, y, left, y, silver, "2 4"),
    packets(x + 31, y, left, y, phase(t, 0.32, 0.74)),
    series(7, i => {
      const d = (i - 3) * 9;
      return group([
        line(x + d, y - 42, x + d, y + 42, silver),
        line(x - 42, y + d, x + 42, y + d, silver),
      ]);
    }),
    rect(x - 34, y - 34, 68, 68, paper, ink),
    rect(x - 28, y - 28, 56, 56, mist),
    series(25, i => i / 25 < progress && rect(x - 24 + i % 5 * 10, y - 24 + Math.floor(i / 5) * 10, 8, 8, ink)),
    label(x, y + 70, "Agent", "middle"),
    group([
      path(`M16 0H0V124H16 M${width - 16} 0H${width}V124H${width - 16}`, ink),
      rect(8, 8, width - 16, 8, mesh),
      rows.map((value, i) =>
        group([label(17, 42 + i * 31, value, "start", i === 1 ? ink : silver, i === 1 ? 19 : 15)],
          0, 0, phase(t, 0.42 + i * 0.11, 0.54 + i * 0.11))),
    ], left - (1 - progress) * 22, y - 62, phase(t, 0.27, 0.44)),
    label(w / 2, y + 112, t < 0.75 ? "Metering service" : "Request issued · 1 of 40", "middle"),
  ]);
}

export function policy({ w, compact, t, mesh, hatch }) {
  const x = compact ? 18 : 44;
  const right = w - x;
  const gates = [
    ["Authorization", "40 approved"],
    ["Provider", "on list"],
    ["Per invoice", "$25 in scope"],
    ["Available", dollars(treasury.openingCash)],
    ["Reserve", dollars(treasury.reserve)],
  ];
  const stride = 36;
  const advance = phase(t, 0.12, 0.74);
  const cleared = advance === 1 && bank.eligible && wallet.eligible;
  return group([
    line(x, 14, x, 216, ghost),
    gates.map(([check, result], i) => {
      const y = 39 + stride * i;
      const open = phase(advance, (y - 34) / 205, (y - 13) / 205);
      return group([
        rect(x - 9, y - 9, 18, 18, paper, open === 1 ? ink : ghost),
        rect(x - 6, y - 6, 12, 12, open === 1 ? mesh : paper),
        line(x - 9, y, x + 9 - 18 * open, y, ink),
        label(x + 23, y + 5, check, "start", silver),
        group([label(right, y + 5, result, "end")], 0, 0, open),
      ]);
    }),
    rect(x - 4, 9 + 205 * advance, 8, 8),
    line(x + 23, 208, right, 208, ghost),
    label(x + 23, 232, cleared ? "Approved for routing" : "Evaluating batch"),
    group([
      rect(x - 9, 259, 18, 18, hatch, ink),
      line(x - 11, 255, x + 11, 255, ink),
      label(x + 23, 273, "If reserve is $120,000", "start", silver),
      label(compact ? x + 23 : right, compact ? 298 : 273,
        held.eligible ? "Approved" : "Hold all 40", compact ? "start" : "end"),
    ], 0, 0, phase(t, 0.73, 0.84)),
  ]);
}

export function rails({ w, compact, t, mist, mesh }) {
  const start = compact ? 20 : 41;
  const fork = start + (compact ? 14 : 43);
  const y = compact ? 134 : 124;
  const upper = y - 62;
  const lower = y + 62;
  const length = w - 2 * fork;
  const choose = t >= 0.47;
  const move = phase(t, 0.5, 0.84);
  const travel = move * (length + 124);
  const x = fork + Math.min(length, Math.max(0, travel - 62));
  const packetY = y + Math.min(62, travel, length + 124 - travel);
  return group([
    line(start, y, fork, y),
    line(w - fork, y, w - start, y),
    agent(start, y, mesh),
    agent(w - start, y, move === 1 ? ink : paper, move === 1),
    [bank, wallet].map(({ fee }, i) => {
      const level = i ? lower : upper;
      const selected = i === 1 && choose;
      const route = `M${fork} ${y}V${level}h${length}V${y}`;
      const check = phase(t, 0.08 + i * 0.17, 0.26 + i * 0.17);
      return group([
        path(route, selected ? ink : silver, "none", selected ? undefined : "3 5"),
        label(fork + 6, level - 16, i ? "Stablecoin wallet" : "Bank API", "start", i || !choose ? ink : silver),
        rect(fork, level - 4, check * length, 8, selected ? mesh : mist),
        group([
          label(fork + 6, level + 26, cents(fee / treasury.count) + " × 40"),
          label(w - fork - 6, level + 26, dollars(fee), "end"),
        ], 0, 0, check),
        selected && line(fork, level, w - fork, level, ink),
        selected && arrow(w - fork, level),
      ]);
    }),
    choose && move < 1 && rect(x - 5, packetY - 5, 10, 10, ink, paper),
    label(w / 2, y + 5, choose ? "Wallet selected" : "Comparing fees", "middle"),
  ]);
}

export function settlement({ t, compact, w, hatch, mist }) {
  const travel = phase(t, 0.25, 0.76);
  const submitted = t >= 0.25;
  const confirmed = travel === 1;
  const cash = balances(wallet, submitted, confirmed);
  const margin = compact ? 9 : 32;
  const pitch = compact ? 9 : 12;
  const width = 8 * pitch + 16;
  const distance = w - 2 * margin - width;
  const top = compact ? 90 : 82;
  const center = top + 8 + pitch * 2.5;
  return group([
    label(margin, 30, "Available", "start", silver),
    label(w - margin, 30, "Settled", "end", silver),
    label(margin, 57, dollars(cash.available), "start", ink, 18),
    label(w - margin, 57, dollars(cash.settled), "end", ink, 18),
    line(margin + width, center, w - margin - width, center, ghost, "3 4"),
    arrow(w - margin - width - 3, center),
    series(2, i => group([
      rect(0, 0, width, pitch * 5 + 16, "none", silver),
      rect(1, 1, width - 2, pitch * 5 + 14, mist),
    ], margin + distance * i, top)),
    group(series(treasury.count, i => rect(
      (i % 8) * pitch, Math.floor(i / 8) * pitch, pitch - 2, pitch - 2,
      submitted && !confirmed ? hatch : ink, submitted && !confirmed ? silver : "none",
    )), margin + 9 + travel * distance, top + 9),
    label(w / 2, 194, "40 × $25 · " + (confirmed ? "settled" : submitted ? "submitted" : "authorized"), "middle"),
    line(margin, 215, w - margin, 215, ghost),
    label(margin, 243, "In transit", "start", silver),
    label(w - margin, 243, dollars(cash.transit), "end"),
    label(margin, 271, "Execution fee", "start", silver),
    label(w - margin, 271, cents(cash.fee), "end"),
  ]);
}

export function exposure({ w, t, hatch, mesh }) {
  const left = 12;
  const span = w - 24;
  const scaleX = span / treasury.exposure;
  const boundary = left + treasury.limit * scaleX;
  const gross = Math.round(phase(t, 0.1, 0.52) * 20) * treasury.exposure / 20;
  const covered = hedge(gross).covered * phase(t, 0.58, 0.81);
  const net = gross - covered;
  return group([
    label(left, 30, "Net FX", "start", silver),
    label(w - left, 30, dollars(gross), "end"),
    scale(left, 120, span, 20),
    rect(left, 75, gross * scaleX, 37, mesh, silver),
    rect(left + net * scaleX, 75, covered * scaleX, 37, hatch),
    line(boundary, 55, boundary, 143, ink),
    label(boundary - 7, 64, dollars(treasury.limit) + " limit", "end"),
    group([
      line(left + gross * scaleX, 153, left + net * scaleX, 153, ink),
      arrow(left + net * scaleX, 153, -1),
    ], 0, 0, phase(t, 0.58, 0.67)),
    rect(left, 180, 16, 16, hatch, silver),
    label(left + 27, 194, "Hedge", "start", silver),
    label(w - left, 194, dollars(covered), "end"),
    rect(left, 217, 16, 16, mesh, silver),
    label(left + 27, 231, "Open risk", "start", silver),
    label(w - left, 231, dollars(net), "end", ink, 18),
  ]);
}

export function overnight({ w, t, hatch, mesh, mist }) {
  const left = 9;
  const span = w - 18;
  const split = span * wallet.operating / wallet.available;
  const move = ease(phase(t, 0.26, 0.72));
  const arrived = move === 1;
  return group([
    label(left, 35, "After payments", "start", silver),
    label(w - left, 35, dollars(wallet.available), "end"),
    scale(left, 57, span, 25),
    rect(left, 80, split, 46, hatch, ink),
    rect(left + split, 80, span - split, 46, "none", ghost),
    rect(left + split, 186, span - split, 46, mist, ghost),
    rect(left + split, 80 + 106 * move, span - split, 46, mesh, ink),
    label(left, 152, "Operating"),
    label(left, 175, dollars(wallet.operating)),
    label(left, 198, "reserve", "start", silver),
    group([
      label(w - left, 151, "Eligible", "end", silver),
      label(w - left, 173, dollars(wallet.sweep), "end"),
    ], 0, 0, 1 - phase(t, 0.17, 0.25)),
    group([
      label(w - left, 146, "Overnight", "end"),
      label(w - left, 168, dollars(wallet.sweep), "end"),
    ], 0, 0, phase(t, 0.7, 0.78)),
    label(left, 270, arrived ? "1 day at 4% p.a." : "Sweep cap", "start", silver),
    label(w - left, 270, arrived ? "+" + cents(wallet.interest) : dollars(treasury.sweepCap), "end"),
  ]);
}
