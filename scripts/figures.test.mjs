import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  balances, bidLevels, book, forecast, hedge, invoice, market, payment, treasury,
} from "../src/app/(site)/blog/finance.mjs";
import { timeline } from "../src/app/(site)/blog/timeline.mjs";
import { frame, textures } from "../src/app/(site)/blog/drawing.mjs";
import * as accounting from "../src/app/(site)/blog/continuous-accounting/plates.mjs";
import * as payments from "../src/app/(site)/blog/machine-to-machine-treasury/plates.mjs";
import * as markets from "../src/app/(site)/blog/agentic-market-microstructure/plates.mjs";

test("a held invoice and a settled receipt enter projected cash once", () => {
  assert.deepEqual(invoice(125), { amount: 25_000, excess: 1_000 });
  assert.equal(forecast(invoice(125).amount).projected, 125_000);
  assert.equal(forecast(0).projected, 150_000);
  assert.deepEqual(forecast(invoice().amount), { bank: 120_000, projected: 126_000 });
  assert.deepEqual(forecast(invoice().amount, true), { bank: 150_000, projected: 126_000 });
});

test("the batch preserves cash including fees and cannot breach the reserve", () => {
  const bank = payment("bank");
  const wallet = payment("wallet");
  assert.equal(bank.fee, 40);
  assert.equal(wallet.fee, 2);
  assert.equal(wallet.sweep, 48_998);
  assert.equal(wallet.operating, 70_000);
  assert.equal(wallet.interest.toFixed(2), "5.37");
  assert.equal(payment("bank", 40_000).sweep, 60_000);
  const held = payment("wallet", treasury.openingCash);
  assert.equal(held.eligible, false);
  assert.equal(balances(held, true, true).fee, 0);
  assert.equal(balances(wallet, true, false).transit, 1_000);
  assert.equal(balances(wallet, true, true).settled, 1_000);
  for (const batch of [bank, wallet, held]) {
    for (const [sent, settled] of [[false, false], [true, false], [true, true]]) {
      const amounts = balances(batch, sent, settled);
      assert.equal(amounts.available + amounts.transit + amounts.settled + amounts.fee, 120_000);
    }
  }
  assert.deepEqual(hedge(100_000), { covered: 25_000, open: 75_000 });
  assert.deepEqual(hedge(60_000), { covered: 0, open: 60_000 });
});

test("the withdrawal ramp preserves the original inverse depth model", () => {
  assert.equal(book(35, 100).fraction, 1);
  assert.equal(book(75, 100).fraction.toFixed(2), "0.15");
  assert.equal(book(100, 100).fraction, book(75, 100).fraction);
  const stressed = book(market.stress);
  assert.equal(book(market.stress, 0).depth, 7_725_000);
  assert.equal(stressed.depth, 4_855_000);
  assert.equal(stressed.spread.toFixed(1), "10.3");
  assert.equal(stressed.impact.toFixed(1), "24.7");
  const fills = state => bidLevels(state.depth, market.sell).map(row => row.filled);
  assert.deepEqual(fills(book(0)), [1_000_000, 0, 0, 0, 0]);
  assert.deepEqual(fills(stressed), [485_500, 485_500, 29_000, 0, 0]);
});

function clock() {
  let next = null;
  let value;
  const player = timeline(4000,
    (t, control) => { value = [t, control]; },
    callback => {
      assert.equal(next, null);
      next = callback;
      return 0;
    },
    id => {
      assert.equal(id, 0);
      next = null;
    },
  );
  function tick(now) {
    const callback = next;
    next = null;
    callback(now);
  }
  return { player, tick, active: () => next !== null, state: () => value };
}

test("entry latches, scroll and tab pauses omit hidden time, replay resets", () => {
  const { player, tick, active, state } = clock();
  player.intersection(0.44);
  assert.equal(active(), false);
  player.intersection(0.45);
  tick(100);
  tick(1100);
  player.intersection(0.29);
  assert.deepEqual(state(), [0.25, "Pause"]);
  player.intersection(0);
  assert.equal(active(), false);
  player.intersection(0.52);
  tick(10_000);
  assert.deepEqual(state(), [0.25, "Pause"]);
  player.visibility(true);
  assert.equal(active(), false);
  player.visibility(false);
  tick(14_000);
  tick(17_100);
  assert.deepEqual(state(), [1, "Replay"]);
  player.intersection(0);
  player.intersection(1);
  assert.equal(active(), false);
  player.toggle();
  assert.deepEqual(state(), [0, "Pause"]);
  player.stop();
  assert.equal(active(), false);
});

test("manual pause persists and reduced motion always shows the final state", () => {
  const { player, tick, active, state } = clock();
  player.intersection(1);
  tick(0);
  tick(2000);
  player.toggle();
  player.intersection(0);
  player.intersection(1);
  assert.equal(active(), false);
  assert.deepEqual(state(), [0.5, "Resume"]);
  player.toggle();
  assert.equal(active(), true);
  player.motion(true);
  assert.deepEqual(state(), [1, null]);
  player.toggle();
  assert.equal(active(), false);
  player.motion(false);
  assert.deepEqual(state(), [0.5, "Pause"]);
  player.stop();
});

test("all 18 illustrations render deterministic, self-contained SVG at both sizes", () => {
  for (const article of [accounting, payments, markets]) {
    assert.equal(Object.keys(article).length, 6);
    for (const [id, draw] of Object.entries(article)) {
      for (const compact of [true, false]) {
        const render = t => renderToStaticMarkup(createElement("svg", null,
          textures(id), draw(frame(id, compact, t)),
        ));
        const start = render(0);
        const middle = render(0.5);
        const end = render(1);
        assert.notEqual(start, middle, id);
        assert.notEqual(middle, end, id);
        assert.equal(render(0.5), middle, id);
        assert.match(end, /<text/, id);
        for (const svg of [start, middle, end]) {
          assert.doesNotMatch(svg, /NaN|undefined|Infinity/, id);
          for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
            assert.ok(svg.includes(`id="${ref}"`), id);
          }
        }
      }
    }
  }
});
