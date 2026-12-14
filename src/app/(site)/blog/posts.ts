export const financePosts = {
  "continuous-accounting": {
    title: "Continuous Accounting & Autonomous Close",
    description: "Follow a supplier invoice from purchase order to ledger and see how each new event changes the cash forecast.",
    introduction: [
      "On the last day of the month, finance teams often discover work that was waiting for them all month. A receiving record never made it into the accounting system. One entity recorded an intercompany transfer that its counterpart missed. A cash forecast built from last Friday’s spreadsheet still expects a payment that arrived yesterday. A continuous close moves those checks closer to the events that created them, so the finance team can investigate while the evidence is still fresh.",
    ],
    beforeExample: [
      {
        heading: "Match the evidence as it arrives",
        paragraphs: [
          "A three-way match brings together the purchase order, the receiving record, and the supplier invoice. Suppose the order authorizes 120 units at $200 each. The invoice creates a payable estimate, but the agent waits for receiving evidence before releasing the hold. If the warehouse confirms 120 units and the invoice bills 125, the agent opens a $1,000 exception with links to the three records. A supplier credit note can clear it once a reviewer validates the adjustment.",
          "The agent’s useful work starts before it can post anything. It can retrieve documents, identify missing evidence, suggest an owner, and assemble an audit trail. Validation rules govern which entries it may post and how much discretion it has. Payment authorization stays a separate step.",
        ],
      },
      {
        heading: "Reconcile across entities and forecast from the same events",
        paragraphs: [
          "An intercompany agent can pair transfer records by a shared reference, currency, and effective date. When one entity is missing an entry, the agent can find the counterparty record and route the suggested correction for review. An internal transfer can change each entity’s liquidity while leaving consolidated cash unchanged.",
          "A forecast needs both the current bank balance and dated expectations. A new supplier invoice adds an expected outflow even if matching is still open. When a customer payment settles, cash rises and the forecast removes the expected receipt. Updating both together prevents the same money from being counted twice.",
        ],
      },
    ],
    afterExample: [
      {
        heading: "A close still needs sign-off",
        paragraphs: [
          "A ledger that is current throughout the month gives controllers more time to assess judgment-heavy items such as accruals, estimates, and period cutoffs. Each automated posting should retain source documents, the policy that allowed the action, and the approval record when one was required. A stable source event ID lets the system recognize a retried event and avoid posting it twice.",
          "The forecast is a working view that changes as evidence arrives. A signed-off period needs a reproducible view of the ledger, the evidence available at the cutoff, and the adjustments approved after review.",
        ],
      },
    ],
  },
  "machine-to-machine-treasury": {
    title: "Machine-to-Machine (M2M) Treasury & Payments",
    description: "Run a treasury cycle with an operating reserve, a choice of payment rail, and a threshold for currency exposure.",
    introduction: [
      "A treasury team makes the same decisions at different speeds. Supplier bills come due throughout the day, bank balances change after each settlement, and currency exposure moves as invoices are issued or paid. A treasury agent can monitor those inputs and execute a limited set of actions through a programmable wallet or bank API. The treasury team writes the policy that connects each signal to an allowed action.",
    ],
    beforeExample: [
      {
        heading: "Keep enough cash for operations",
        paragraphs: [
          "Imagine an account with $120,000 and a policy that protects an operating reserve. The agent verifies the available balance and accounts for queued disbursements before calculating how much can move into an approved overnight instrument. A sweep cap limits how much it can move in a cycle. A production policy would also account for bank cutoffs, settlement timing, and when the swept cash can be recalled.",
          "The agent can choose among eligible payment rails for small invoices. A bank API can send authorized fiat payments. A programmable wallet can send eligible stablecoin payments when the recipient and asset are approved. The useful comparison includes fees, finality, funding, and reconciliation. A cheap transfer can still be a poor fit if the supplier cannot receive it.",
        ],
      },
      {
        heading: "Use a threshold to size an FX hedge",
        paragraphs: [
          "A team with foreign-currency receivables and payables can calculate its net open exposure and evaluate it against a policy limit. In the example below, exposure above $75,000 triggers a hedge sized to bring the open amount back to the limit. A live workflow also needs defined instruments, maturity bands, and approval limits. Pending trades must count toward the policy check so a delayed confirmation does not lead to a duplicate hedge.",
        ],
      },
    ],
    afterExample: [
      {
        heading: "Track when money actually moves",
        paragraphs: [
          "A submitted instruction, a confirmed settlement, and a reconciled ledger entry are distinct events. Store the payment instruction’s unique ID and use it to check status after a timeout. If the rail supports idempotency keys, reuse the original key when retrying. This matters for both bank APIs and wallet transfers, where the consequences of repeating an instruction differ.",
          "Give the agent scoped credentials, an approved counterparty list, and transaction limits. The record for each decision should show the balance it observed, the policy it evaluated, and the resulting settlement evidence. Those details make it possible to explain why a cycle paid, hedged, swept, or waited.",
        ],
      },
    ],
  },
  "agentic-market-microstructure": {
    title: "Agentic Market Microstructure & Systemic Risk",
    description: "Stress-test a market and see how agents reacting to the same signal can thin out quotes and raise trading costs.",
    introduction: [
      "A market maker decides how much inventory to carry and how much size to quote at each price. An agent making those decisions might summarize news, estimate risk, and update limits much faster than its operator can review individual quotes. If many firms use similar models, inputs, or risk rules, the speed of those decisions can matter at the scale of the whole order book.",
    ],
    beforeExample: [
      {
        heading: "When separate decisions become a common trade",
        paragraphs: [
          "Suppose a sharp price move trips a risk signal. One market maker can protect its inventory by quoting less size or widening its spread. If many agents interpret the signal similarly and withdraw at once, an incoming sell order meets a shallower book and may trade across more price levels. That price move can trigger additional defensive decisions, even among agents that had no direct contact with one another.",
          "Shared foundation models are one potential source of correlation. Training data, market feeds, execution policies, and risk limits can matter as much as the model itself. The simulation below holds the shock constant and lets you change the share of quoted depth controlled by agents with the same withdrawal rule.",
        ],
      },
    ],
    afterExample: [
      {
        heading: "Watch depth, spreads, and recovery together",
        paragraphs: [
          "During stress, a narrow quote with very little size can coexist with high trading costs for a large order. Displayed depth, quoted spreads, execution impact, and the time it takes the book to refill describe different parts of the same episode. A stress test can vary model overlap, feed latency, and the concentration of liquidity at each venue to see when a shared response becomes material.",
        ],
      },
      {
        heading: "Preserve the evidence behind an order",
        paragraphs: [
          "If an autonomous strategy generates order activity that raises market-manipulation concerns, investigators may need to reconstruct who approved the strategy, what objectives and constraints it ran under, which version was active, and how the operator responded to alerts. The answer to who is responsible depends on the facts, the operator’s role, and the applicable rules.",
          "Retaining model and policy versions alongside timestamped market inputs, decisions, and order acknowledgments gives operators a way to reconstruct that sequence. It also helps reviewers distinguish a broadly shared reaction to stress from conduct that needs closer investigation.",
        ],
      },
    ],
  },
};

export type FinancePostSlug = keyof typeof financePosts;

export const financePostSlugs = Object.keys(financePosts) as FinancePostSlug[];
