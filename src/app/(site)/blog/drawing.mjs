import { createElement as h } from "react";
import { phase } from "./timeline.mjs";

// Small SVG vocabulary. Positions are expressed in the current plate's viewBox.
// The geometry is deterministic, including the phase of every dot pattern.
export const ink = "var(--foreground)";
export const paper = "var(--background)";
export const silver = "#b3b3b3";
export const ghost = "#585858";
export const hair = "#383838";
export const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));
export const mix = (a, b, t) => a + (b - a) * t;

export function group(children, x = 0, y = 0, opacity = 1) {
  return h("g", {
    transform: x || y ? `translate(${x} ${y})` : undefined,
    opacity: opacity === 1 ? undefined : opacity,
  }, ...children.flat());
}

export function label(x, y, value, anchor = "start", fill = ink, size = 15) {
  return h("text", { x, y, fill, fontSize: size, textAnchor: anchor }, value);
}

export function rect(x, y, width, height, fill = ink, stroke = "none") {
  return h("rect", { x, y, width, height, fill, stroke });
}

export function circle(cx, cy, r, fill, stroke = "none", dash) {
  return h("circle", { cx, cy, r, fill, stroke, strokeDasharray: dash });
}

export function line(x1, y1, x2, y2, stroke = silver, dash) {
  return h("line", { x1, y1, x2, y2, stroke, strokeDasharray: dash });
}

export function path(d, stroke = silver, fill = "none", dash) {
  return h("path", { d, fill, stroke, strokeDasharray: dash });
}

export function arrow(x, y, direction = 1, color = ink) {
  return path(`M${x - direction * 6} ${y - 5}l${direction * 6} 5l${-direction * 6} 5`, color);
}

export function scale(x, y, width, steps) {
  return group([
    line(x, y, x + width, y, ghost),
    series(steps + 1, i => {
      const tick = x + width * i / steps;
      return line(tick, y, tick, y + (i % 5 ? 4 : 9), silver);
    }),
  ]);
}

export function packets(x1, y1, x2, y2, t, count = 5, fill = ink) {
  return group(series(count, i => {
    const progress = phase(t, i * 0.32 / count, 0.68 + i * 0.32 / count);
    if (progress <= 0 || progress >= 1) return null;
    const s = i === 0 ? 7 : 4;
    return rect(mix(x1, x2, progress) - s / 2, mix(y1, y2, progress) - s / 2, s, s, fill);
  }));
}

export function agent(x, y, fill, active = false, radius = 11) {
  const r = radius;
  return group([
    circle(0, 0, r, paper, active ? ink : silver),
    rect(-r / 2, -r / 2, r, r, fill),
    active && circle(0, 0, r + 4, "none", silver, "2 3"),
  ], x, y);
}

// 4×4 Bayer thresholds. Use a fixed local origin so textures never resample
// against the clock or flicker when the amount being filled changes.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function textures(id) {
  const tile = (name, size, children) => h("pattern", {
    id: id + name, width: size, height: size, patternUnits: "userSpaceOnUse",
  }, ...children);
  const screen = (name, density) => tile(name, 8, [
    rect(0, 0, 8, 8, paper),
    ...bayer.map((value, i) => value < density && rect(i % 4 * 2, Math.floor(i / 4) * 2, 2, 2)),
  ]);
  return h("defs", null,
    screen("mist", 2),
    screen("mesh", 7),
    tile("hatch", 6, [
      rect(0, 0, 6, 6, paper),
      path("M-1 1L1 -1 M-1 7L7 -1 M5 7L7 5", ink),
    ]),
  );
}

export function frame(id, compact, t) {
  return {
    t, compact, w: compact ? 304 : 600,
    hatch: `url(#${id}hatch)`, mesh: `url(#${id}mesh)`, mist: `url(#${id}mist)`,
  };
}
