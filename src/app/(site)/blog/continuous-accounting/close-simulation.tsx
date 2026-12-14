"use client";

import { useState } from "react";
import { Bar, controlClass, dollars, Simulation } from "../simulation-ui";

const unitsOrdered = 120;
const unitPrice = 200;
const openingCash = 120_000;
const customerPayment = 30_000;
const referenceCash = 150_000;

export function CloseSimulation() {
  const [step, setStep] = useState(0);
  const [invoiceUnits, setInvoiceUnits] = useState(unitsOrdered);
  const excess = (invoiceUnits - unitsOrdered) * unitPrice;

  const events = [
    { name: "Opening balances", detail: "The forecast includes a $30,000 customer receipt. Entity B is missing an $8,000 intercompany entry." },
    { name: "Supplier invoice arrives", detail: `The agent adds the ${dollars(invoiceUnits * unitPrice)} bill to the seven-day forecast and waits for the receiving record.` },
    { name: "Warehouse confirms 120 units", detail: excess
      ? `The three-way match flags a ${dollars(excess)} overbilling exception. The invoice stays on hold and the forecast still includes the billed amount.`
      : "The purchase order, receiving record, and invoice agree. The invoice is ready for payment approval." },
    { name: "Intercompany exception clears", detail: "Entity B posts the reviewed $8,000 correction against the shared transfer reference. Consolidated cash is unchanged." },
    { name: "Customer payment settles", detail: "Bank cash rises by $30,000. The expected receipt drops out of the forecast, keeping projected cash steady." },
    { name: "Payable is confirmed", detail: excess
      ? `A reviewer validates a ${dollars(excess)} supplier credit note. The matching hold clears and the forecast includes the corrected $24,000 bill.`
      : "The approved $24,000 payable stays in the forecast until payment settles." },
  ];

  const cash = openingCash + (step >= 4 ? customerPayment : 0);
  const expectedReceipts = step < 4 ? customerPayment : 0;
  const expectedPayables = step === 0 ? 0 : (step === 5 ? unitsOrdered : invoiceUnits) * unitPrice;
  const forecast = cash + expectedReceipts - expectedPayables;
  const openExceptions = Number(step < 3) + Number(excess > 0 && step >= 2 && step < 5);

  return (
    <Simulation
      heading="Replay an autonomous close"
      instructions="The purchase order calls for 120 units at $200 each. Choose the quantity billed, then step through the events to see when the ledger and cash forecast move."
    >
      <label className="block space-y-1">
        <span className="block text-sm text-white">Supplier invoice quantity</span>
        <select
          value={invoiceUnits}
          onChange={event => {
            setInvoiceUnits(Number(event.currentTarget.value));
            setStep(0);
          }}
          className={`w-full sm:w-auto ${controlClass}`}
        >
          <option value={120}>120 units · $24,000</option>
          <option value={125}>125 units · $25,000</option>
        </select>
      </label>

      <div className="space-y-3 rounded-lg border border-white/15 p-3 sm:p-4">
        <p className="text-sm font-semibold text-white">Consolidated cash</p>
        <Bar label="Current bank cash" value={dollars(cash)} percent={cash / referenceCash * 100} reference />
        <Bar label="Seven-day forecast" value={dollars(forecast)} percent={forecast / referenceCash * 100} />
      </div>

      <div aria-live="polite" aria-atomic="true" className="space-y-2">
        <p className="font-mono text-xs text-white/70">
          Event {step} of {events.length - 1} · {openExceptions} open {openExceptions === 1 ? "exception" : "exceptions"}
        </p>
        <h3 className="font-semibold text-white">{events[step].name}</h3>
        <p className="text-sm leading-relaxed text-white/80">{events[step].detail}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setStep(step + 1)} disabled={step === events.length - 1} className={controlClass}>
          Next event
        </button>
        <button type="button" onClick={() => setStep(0)} disabled={step === 0} className={controlClass}>
          Restart
        </button>
      </div>
    </Simulation>
  );
}
