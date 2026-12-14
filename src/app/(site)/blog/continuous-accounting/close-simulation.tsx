"use client";

import { AnimatedFigure, type FigureNumber, type Illustration } from "../simulation-ui";
import { order, arrivals, reconcile, ledger, projection, close } from "./plates.mjs";

const illustrations: Record<FigureNumber, Illustration> = {
  1: {
    title: "the economic event",
    description: "A buyer transmits order PO-17 to a supplier for 120 units at $200 each. No payable has been posted.",
    caption: "The $24,000 order records the buyer’s commitment. The goods and the bill still have to arrive.",
    duration: 4400,
    height: [236, 258],
    draw: order,
  },
  2: {
    title: "independent records",
    description: "PO-17 arrives first, followed by invoice IN-42 and warehouse receipt GR-09. Both later records reference PO-17.",
    caption: "Three systems produce evidence of one purchase at different times.",
    duration: 5300,
    height: [252, 338],
    draw: arrivals,
  },
  3: {
    title: "three-way reconciliation",
    description: "The order and invoice agree on $200 per unit and the warehouse confirms 120 units. A separate 125-unit bill would exceed the order by $1,000 and stay on hold.",
    caption: "The receipt confirms quantity. A bill for five extra units needs a reviewer to validate a supplier credit.",
    duration: 6200,
    height: [292, 338],
    draw: reconcile,
  },
  4: {
    title: "posting the matched bill",
    description: "The general ledger increases inventory by $24,000 and accounts payable by $24,000. Bank cash remains $120,000.",
    caption: "The debit and credit post together. A later payment will reduce both cash and the payable.",
    duration: 4900,
    height: [266, 272],
    draw: ledger,
  },
  5: {
    title: "the seven-day forecast",
    description: "Actual cash is $120,000. A $30,000 expected receipt takes projected cash to $150,000 before the $24,000 bill brings it to $126,000.",
    caption: "The invoice changes the forecast on arrival. When the customer’s $30,000 settles, it moves from expected receipts to bank cash exactly once.",
    duration: 5500,
    height: [288, 300],
    draw: projection,
  },
  6: {
    title: "when verification happens",
    description: "The same records queue for a period-end batch or clear individually as evidence arrives. One exception remains open in each case.",
    caption: "Continuous checks spread the work across the period. Exceptions still need review and controllers still sign off.",
    duration: 6400,
    height: [268, 292],
    draw: close,
  },
};

export function CloseFigure({ number }: { number: FigureNumber }) {
  return <AnimatedFigure number={number} illustration={illustrations[number]} />;
}
