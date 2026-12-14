import {
  arrow, ghost, group, hair, ink, label, line, mix, packets, paper, path, rect, scale, series, silver,
} from "../drawing.mjs";
import { dollars, forecast, invoice, supplier } from "../finance.mjs";
import { ease, phase } from "../timeline.mjs";

const amount = dollars(invoice().amount);
const ids = ["PO-17", "IN-42", "GR-09"];
const names = ["Order", "Invoice", "Receipt"];
const quantity = supplier.units + " units";
const rate = dollars(supplier.unitPrice);

// A folded corner, source ID and type strip follow each record across plates.
function documentShape(index, width, height, fill) {
  return group([
    path(`M0 0H${width - 15}L${width} 15V${height}H0Z`, silver, paper),
    path(`M${width - 15} 0v15h15`),
    rect(1, 1, width - 18, 6, fill),
    label(9, 28, ids[index]),
  ]);
}

function company(x, y, buyer, texture) {
  return group([
    buyer
      ? group([
          rect(-19, -26, 38, 52, paper, ink),
          rect(-18, 11, 36, 14, texture),
          series(9, i => rect(-13 + i % 3 * 10, -19 + Math.floor(i / 3) * 10, 6, 5)),
        ])
      : group([
          path("M-22 26V-6L-7 -19V-6L8 -19V-6L22 -19V26Z", ink, paper),
          rect(-21, -4, 42, 15, texture),
          rect(-9, 13, 18, 13, paper, silver),
        ]),
    label(0, 52, buyer ? "Buyer" : "Supplier", "middle"),
  ], x, y);
}

export function order({ w, t, compact, mesh, mist }) {
  const x = compact ? 33 : 74;
  const y = compact ? 111 : 105;
  const end = w - x - 6;
  const move = phase(t, 0.16, 0.73);
  const center = mix(compact ? 127 : x + 110, w / 2 + (compact ? 7 : 62), move);
  const size = compact ? 128 : 152;
  return group([
    line(x + 20, y, end - 24, y, ghost, "2 4"),
    arrow(end - 25, y),
    packets(x + 20, y, end - 24, y, phase(t, 0.1, 0.86), 8),
    group([
      documentShape(0, size, 132, mesh),
      label(10, 57, quantity),
      label(10, 78, "@ " + rate, "start", silver),
      line(10, 90, size - 10, 90, ghost),
      label(10, 115, amount, "start", ink, 19),
    ], center - size / 2, y - 66, phase(t, 0.12, 0.3)),
    company(x, y, true, mist),
    company(end, y, false, mesh),
    label(w / 2, y + 103, move === 1 ? "Commitment recorded" : "Purchase order", "middle", silver),
  ]);
}

export function arrivals({ w, t, compact, mist, mesh, hatch }) {
  const width = compact ? 230 : 148;
  return group([
    compact ? line(26, 28, 26, 297, silver) : line(50, 202, w - 50, 202, silver),
    series(3, i => {
      const start = 0.08 + i * 0.26;
      const appear = ease(phase(t, start, start + 0.19));
      const x = compact ? 60 : 26 + 200 * i;
      const y = compact ? 14 + 107 * i : 26;
      const dotX = compact ? 26 : x + width / 2;
      const dotY = compact ? y + 44 : 202;
      return group([
        rect(dotX - 5, dotY - 5, 10, 10, appear === 1 ? ink : paper, silver),
        group([
          compact
            ? line(32, dotY, x, dotY, silver, "2 3")
            : line(dotX, y + 144, dotX, dotY - 5, silver, "2 3"),
          group([
            documentShape(i, width, compact ? 88 : 144, [mesh, hatch, mist][i]),
            label(compact ? 97 : 9, compact ? 28 : 55, names[i]),
            label(9, compact ? 53 : 87, i === 2 ? quantity : amount),
            label(9, compact ? 77 : 125, i ? "ref " + ids[0] : quantity, "start", silver),
          ], x + (compact ? 12 * (1 - appear) : 0), y - (compact ? 0 : 16 * (1 - appear))),
        ], 0, 0, appear),
      ]);
    }),
    !compact && arrow(w - 50, 202),
  ]);
}

export function reconcile({ w, t, compact, mesh, hatch, mist }) {
  const width = compact ? 89 : 150;
  const gap = compact ? 14 : 49;
  const left = (w - 3 * width - 2 * gap) / 2;
  const top = compact ? 36 : 24;
  const align = ease(phase(t, 0.12, 0.38));
  const verified = t >= 0.72;
  const mismatch = dollars(invoice(125).excess);
  return group([
    series(3, i => group([
      documentShape(i, width, 161, [mesh, hatch, mist][i]),
      [quantity, rate, amount, ids[0]].map((value, row) => {
        const present = i !== 2 || row === 0 || row === 3;
        const start = 0.36 + row * 0.09;
        const check = phase(t, start, start + 0.09);
        const y = 55 + row * 30;
        const link = i === 0 || (i === 1 && (row === 0 || row === 3));
        return group([
          check > 0 && present && rect(3, y - 15, width - 6, 21, check === 1 ? paper : ink, ghost),
          label(width / 2, y, present ? value : "—", "middle",
            !present || !check ? silver : check < 1 ? paper : ink, compact ? 14 : 15),
          check > 0 && link && line(width, y - 5, width + check * gap, y - 5, ink),
        ]);
      }),
    ], left + (width + gap) * i, top + (1 - align) * (i - 1) * 16)),
    label(w / 2, top + 193, verified ? "120 units · matched" : "Comparing fields", "middle"),
    group([
      rect(left, top + 217, 14, 20, hatch, ink),
      label(left + 25, top + 233, "125 billed instead", "start", silver),
      label(compact ? left + 25 : w - left, top + (compact ? 260 : 233),
        mismatch + " excess · hold", compact ? "start" : "end"),
    ], 0, 0, phase(t, 0.73, 0.83)),
  ]);
}

export function ledger({ t, w, compact, mesh }) {
  const debit = compact ? 211 : 396;
  const end = w - 8;
  const posted = t >= 0.68;
  return group([
    label(8, 33, "IN-42", "start", silver),
    label(end, 33, posted ? "Posted" : "Draft", "end"),
    line(8, 47, end, 47),
    label(8, 72, "Account", "start", silver),
    label(debit, 72, "Debit", "end", silver),
    label(end, 72, "Credit", "end", silver),
    series(2, i => {
      const progress = ease(phase(t, 0.13 + 0.25 * i, 0.37 + 0.25 * i));
      const y = 105 + 38 * i;
      return group([
        line(8, y + 12, end, y + 12, hair),
        group([
          label(8, y, i ? (compact ? "Payables" : "Accounts payable") : "Inventory"),
          !compact && rect(187, y - 13, 66 * progress, 14, i ? mesh : ink),
          label(i ? end : debit, y, amount, "end"),
        ], 0, 7 * (1 - progress), progress),
      ]);
    }),
    line(8, 169, end, 169),
    group([
      label(8, 194, "Balanced"),
      label(debit, 194, amount, "end"),
      label(end, 194, amount, "end"),
    ], 0, 0, Number(posted)),
    label(8, 238, "Bank cash", "start", silver),
    label(end, 238, dollars(supplier.openingCash), "end", silver),
  ]);
}

export function projection({ w, compact, t, hatch }) {
  const before = forecast(0);
  const after = forecast(invoice().amount);
  const x = 12;
  const end = w - 12;
  const due = Math.round(w * (compact ? 0.5 : 0.62));
  const step = phase(t, 0.17, 0.58);
  const y = 64 + step * 112;
  const bank = 64 + (before.projected - before.bank) / invoice().amount * 112;
  const finish = mix(due, end, phase(t, 0.58, 0.78));
  return group([
    label(x, 34, "Prior forecast", "start", silver),
    label(end, 34, dollars(before.projected), "end", silver),
    line(x, bank, x, 64, silver, "3 4"),
    line(x, 64, end, 64, silver, "4 5"),
    label(x + 9, 106, "+" + dollars(supplier.receipt)),
    label(x + 9, 127, "receipt", "start", silver),
    line(x, bank, end, bank, ghost),
    rect(x - 4, bank - 4, 8, 8),
    label(x, bank + 27, "Actual " + dollars(before.bank)),
    rect(due - 5, 64, 10, y - 64, hatch),
    line(due, 64, due, y, ink),
    step > 0.5 && label(due + 13, 105, "−" + amount),
    step > 0.5 && label(due + 13, 126, "bill", "start", silver),
    line(due, y, finish, y, ink),
    rect(finish - 4, y - 4, 8, 8),
    label(x, 271, "Day 7 projection"),
    label(end, 271, dollars(mix(before.projected, after.projected, step)), "end", ink, 18),
  ]);
}

export function close({ t, w, hatch, mesh }) {
  const left = 12;
  const end = w - left;
  const pitch = (w - 24) / 13;
  const size = Math.min(19, pitch - 4);
  const result = t > 0.82;
  return group([
    series(2, lane => {
      const y = lane ? 170 : 61;
      return group([
        label(left, y - 24, lane ? "Continuous" : "Periodic"),
        label(end, y - 30, lane ? "as ready" : "at close", "end", silver),
        scale(left, y + 29, end - left, 13),
        series(10, i => {
          const event = 0.08 + 0.05 * i;
          const x = left + i * pitch;
          const waiting = i === 6;
          const verify = waiting ? 0 : ease(lane
            ? phase(t, event + 0.04, event + 0.13)
            : phase(t, 0.61, 0.81));
          const slot = i - Number(i > 6);
          const dest = lane ? x : end - 43 + (slot % 3) * 15;
          const vertical = lane ? 0 : Math.floor(slot / 3) * 15 - 21;
          const edge = lane ? size : mix(size, 12, verify);
          return group([
            rect(x, y, size, size, "none", hair),
            rect(mix(x, dest, verify), y + vertical * verify, edge, edge,
              waiting ? hatch : verify === 1 ? ink : mesh, silver),
          ], 0, 0, phase(t, event, event + 0.04));
        }),
      ]);
    }),
    rect(left, 234, 14, 14, hatch, silver),
    label(left + 24, 246, result ? "1 exception for review" : "Needs review", "start", silver),
  ]);
}
