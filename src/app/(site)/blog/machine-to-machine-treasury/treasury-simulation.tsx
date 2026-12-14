"use client";

import { useState } from "react";
import { Bar, controlClass, dollars, dollarsAndCents, Metric, Simulation, Slider } from "../simulation-ui";

const openingCash = 120_000;
const invoiceCount = 40;
const invoiceAmount = 25;
const hedgeLimit = 75_000;
const sweepCap = 60_000;

export function TreasurySimulation() {
  const [reserve, setReserve] = useState(70_000);
  const [exposure, setExposure] = useState(100_000);
  const [rail, setRail] = useState<"bank" | "wallet">("bank");

  const fees = invoiceCount * (rail === "bank" ? 1 : 0.05);
  const batchCost = invoiceCount * invoiceAmount + fees;
  const canPay = openingCash - batchCost >= reserve;
  const afterPayments = openingCash - (canPay ? batchCost : 0);
  const swept = Math.min(sweepCap, afterPayments - reserve);
  const operatingCash = afterPayments - swept;
  const hedgeAmount = Math.max(0, exposure - hedgeLimit);
  const overnightYield = swept * 0.04 / 365;

  return (
    <Simulation
      heading="Run a treasury policy"
      instructions="Start with $120,000 and 40 approved $25 invoices. Change the operating reserve, currency exposure, or payment rail to see what the agent can execute."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Operating reserve" value={reserve} displayValue={dollars(reserve)} min={40_000} max={120_000} step={5_000} onChange={setReserve} />
        <Slider label="Net FX exposure" value={exposure} displayValue={dollars(exposure)} min={0} max={150_000} step={5_000} onChange={setExposure} />
      </div>

      <label className="block space-y-1">
        <span className="block text-sm text-white">Payment rail and fee per invoice</span>
        <select
          value={rail}
          onChange={event => setRail(event.currentTarget.value === "bank" ? "bank" : "wallet")}
          className={`w-full sm:w-auto ${controlClass}`}
        >
          <option value="bank">Bank API · $1.00</option>
          <option value="wallet">Stablecoin wallet · $0.05</option>
        </select>
      </label>

      <div className="space-y-3 rounded-lg border border-white/15 p-3 sm:p-4">
        <p className="text-sm font-semibold text-white">Cash after the cycle</p>
        <Bar label="Operating account" value={dollars(operatingCash)} percent={operatingCash / openingCash * 100} reference />
        <Bar label="Overnight instrument" value={dollars(swept)} percent={swept / openingCash * 100} />
      </div>

      <dl className="grid gap-2 sm:grid-cols-3">
        <Metric
          label="Invoice batch"
          value={canPay ? "40 paid" : "40 held"}
          detail={canPay
            ? `${dollars(batchCost - fees)} sent plus ${dollarsAndCents(fees)} in fees.`
            : `The ${dollarsAndCents(batchCost)} batch would breach the reserve.`}
        />
        <Metric
          label="FX hedge"
          value={dollars(hedgeAmount)}
          detail={`${dollars(exposure - hedgeAmount)} of open exposure after the hedge.`}
        />
        <Metric
          label="Overnight interest"
          value={dollarsAndCents(overnightYield)}
          detail={`One day at an illustrative 4% annual rate on ${dollars(swept)} swept.`}
        />
      </dl>

      <p className="text-xs leading-relaxed text-white/70">
        The policy caps each sweep at $60,000 and hedges exposure over $75,000.
        The example assumes both rails are funded and the hedge uses pre-funded collateral.
      </p>
    </Simulation>
  );
}
