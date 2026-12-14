<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-light.svg" />
    <img alt="FinBot — Local-first UPI and credit card reward optimizer" src="./docs/assets/hero-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <strong>Local-first UPI &amp; card reward router and limit tracker for Indian personal finance.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-10b981?style=flat-square&labelColor=0f172a" alt="React 19.2" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-10b981?style=flat-square&labelColor=0f172a" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/Vite-8.1-10b981?style=flat-square&labelColor=0f172a" alt="Vite 8.1" />
  <img src="https://img.shields.io/badge/Dexie.js-IndexedDB-10b981?style=flat-square&labelColor=0f172a" alt="Dexie.js IndexedDB" />
  <img src="https://img.shields.io/badge/Backend-None-10b981?style=flat-square&labelColor=0f172a" alt="Zero Backend" />
</p>

<p align="center">
  <a href="#demo">Demo</a> &middot;
  <a href="#how-it-works">How It Works</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#where-this-will-probably-break">Where It Breaks</a>
</p>

---

## The Problem

Paying at a checkout counter in India shouldn't require mental math, yet it usually does. Your RuPay credit card works on UPI QR codes, your Visa card only earns 5% online, points are worth ₹0.25 on one issuer and ₹1 on another, and rent or fuel spends silently earn zero. Meanwhile, monthly reward caps reset without warning and newer UPI apps hand out variable coins or scratch cards with opaque terms.

FinBot replaces that guesswork with a deterministic rule engine that runs entirely in your browser's IndexedDB.

---

## Demo

<p align="center">
  <img src="./docs/assets/demo-flow.gif" alt="FinBot walkthrough: Dashboard, Smart Pay flow, and Analytics" width="880" />
</p>

> **Heads up on the live capture:** Running the repo out-of-the-box triggers a real bug in `src/engine/recommendation.ts` (`.where('isActive').equals(1)` against boolean `isActive` values), so Smart Pay currently falls back to `Direct + Cash` in the UI above. Details in [Where this will probably break](#where-this-will-probably-break).

<table>
  <tr>
    <td width="50%">
      <img src="./docs/assets/dashboard.png" alt="FinBot Dashboard showing monthly spend, rewards earned, category donut, and weekly trend" />
      <p align="center"><sub><strong>Dashboard</strong> — Monthly spend, reward rate, Recharts breakdown, and recurring bills</sub></p>
    </td>
    <td width="50%">
      <img src="./docs/assets/smart-pay.png" alt="Smart Pay recommendation screen with explanation panel" />
      <p align="center"><sub><strong>Smart Pay</strong> — Category chips, payment mode selector, and rule explanation drawer</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/assets/analytics.png" alt="FinBot Analytics view with category distribution and spend bars" />
      <p align="center"><sub><strong>Analytics</strong> — Category split, top merchants, and 8-week spend trend</sub></p>
    </td>
    <td width="50%">
      <img src="./docs/assets/upi-risk-tiers.png" alt="Settings UPI Apps tab displaying Established and Growing risk badges" />
      <p align="center"><sub><strong>Risk Tiers</strong> — Active UPI apps tagged as <code>Established</code> or <code>Growing</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary>More screens: Transactions ledger</summary>
  <br />
  <p align="center">
    <img src="./docs/assets/transactions.png" alt="Transactions page with category filter pills and inline reward earned" width="820" />
  </p>
</details>

---

## Features

| Capability | What's actually in the code | Source |
| :--- | :--- | :--- |
| **Smart Pay Rules** | Matches category, merchant regex (`merchantPattern`), rail, mode, and date validity against priority-sorted `RewardRule` rows. | [`recommendation.ts`](src/engine/recommendation.ts) |
| **Credit & Cap Guardrails** | Flags combos where `(monthlySpend + amount) / creditLimit > 0.3` and warns when `remainingCap < estimatedReward * 0.5`. | [`recommendation.ts`](src/engine/recommendation.ts#L170-L205) |
| **UPI App Risk Tagging** | Tags seeded UPI apps as `established`, `growing`, or `new_fintech` and surfaces warnings on newer fintech apps. | [`seed.ts`](src/db/seed.ts#L38-L102) |
| **Pre-Seeded Indian Catalog** | Ships with 22 categories, 7 UPI apps (POP, GPay, PayZApp, FamPay, PhonePe, Paytm, CRED), and 7 cards/accounts (HDFC, SBI, Axis, Tata Neu, AU). | [`seed.ts`](src/db/seed.ts#L12-L345) |
| **Transaction & Usage Ledger** | Logs expenses with category filters, recurring flags, inline Smart Pay suggestions, and `monthlyUsage` aggregation. | [`useData.ts`](src/hooks/useData.ts), [`TransactionsPage.tsx`](src/pages/TransactionsPage.tsx) |
| **Spend Analytics** | Computes monthly totals, average reward rate, top merchants, and 8-week trends rendered with Recharts. | [`AnalyticsPage.tsx`](src/pages/AnalyticsPage.tsx) |

---

## How It Works

### 1. Transaction & Recommendation Data Flow

A payment query pulls your active instruments, UPI apps, rules, and current month usage directly from Dexie (`FinBotDB`). Logging an expense writes back to both `transactions` and `monthlyUsage` inside IndexedDB.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#0f172a', 'primaryTextColor': '#f1f5f9', 'primaryBorderColor': '#10b981', 'lineColor': '#10b981', 'secondaryColor': '#1e293b', 'tertiaryColor': '#0f172a', 'edgeLabelBackground': '#0f172a'}}}%%
flowchart LR
    U["User Input<br/>Amount, Category, Merchant, Mode"] --> Q["getRecommendation()"]
    DB1[("Dexie: instruments + upiApps")] --> Q
    DB2[("Dexie: rewardRules")] --> Q
    DB3[("Dexie: monthlyUsage")] --> Q
    Q --> M["findMatchingRules() +<br/>calculateReward()"]
    M --> G["Attach Guardrail Warnings<br/>Util > 30% · Cap · RiskTier"]
    G --> R["Ranked Combos<br/>Primary + Top 3 Alternatives"]
    R --> UI["SmartPay / Add Tx Modal"]
    UI -->|Save Expense| W["addTransaction()"]
    W --> DB4[("Dexie: transactions")]
    W --> DB3
```

### 2. Smart Pay Rule-Decision Flowchart

For every active instrument, `getRecommendation()` expands supported payment rails (`RuPay` credit cards add `UPI` alongside card rails), evaluates matching rules in descending `priority`, applies exclusions and monthly caps, and breaks ties by fewer guardrail warnings.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#0f172a', 'primaryTextColor': '#f1f5f9', 'primaryBorderColor': '#10b981', 'lineColor': '#10b981', 'secondaryColor': '#1e293b', 'tertiaryColor': '#0f172a', 'edgeLabelBackground': '#0f172a'}}}%%
flowchart TD
    A["Active Instrument + Rail (+ UPI App if UPI)"] --> B["Filter RewardRules:<br/>sourceId, categoryId, merchant regex, rail, mode, dates"]
    B --> C["Sort by priority DESC"]
    C --> D{"Any rule matched?"}
    D -->|No| E["effectiveRate = 0%<br/>estimatedReward = ₹0"]
    D -->|Yes| F{"Any matched rule<br/>has isExcluded = true?"}
    F -->|Yes| G["effectiveRate = 0%<br/>Attach exclusionNote"]
    F -->|No| H["rawReward = amount * (rewardRate / 100) * pointValue"]
    H --> I{"monthlyCap set and<br/>rawReward > remainingCap?"}
    I -->|Yes| J["Clamp rawReward = remainingCap"]
    I -->|No| K["Keep rawReward"]
    J --> L["Check Guardrails:<br/>util > 30%, cap < 50% reward, riskTier"]
    K --> L
    E --> L
    G --> L
    L --> M["Sort all combos:<br/>effectiveRate DESC, then warnings.length ASC"]
```

---

## Local-First & Privacy

FinBot has no backend, no telemetry, and no network calls for your financial data. Everything lives inside your browser's `FinBotDB` IndexedDB database via Dexie.

- **Stored locally:** Transactions (amount, merchant, category, date, rewards), card/account names and reward rules, active UPI app preferences, and monthly spend aggregates.
- **Never stored:** Card numbers, CVVs, expiry dates, UPI IDs, UPI PINs, or bank credentials.
- **Full wipe:** **Settings → Privacy & Data → Reset All Data** calls `db.delete()` and reloads to a fresh seeded state.

<details>
  <summary>IndexedDB Schema (Dexie v1 — <code>src/db/database.ts</code>)</summary>

| Table | Indexed Fields | Purpose |
| :--- | :--- | :--- |
| `transactions` | `id, date, categoryId, instrumentId, upiAppId, type, merchant` | Expense/income/transfer ledger |
| `instruments` | `id, type, issuer, isActive` | Credit cards, debit cards, bank accounts |
| `upiApps` | `id, isActive` | UPI apps with `rewardCurrency` and `riskTier` |
| `rewardRules` | `id, sourceType, sourceId, categoryId, priority` | Rule definitions, caps, exclusions, regex patterns |
| `categories` | `id, name, parentId` | 22 pre-seeded expense and income categories |
| `monthlyUsage` | `id, instrumentId, month, [instrumentId+month]` | Per-instrument monthly spend & reward totals |
| `auditLog` | `id, timestamp, actionType` | Schema reserved for future rule-sync auditing (unused in UI) |

</details>

---

## Quick Start

Requires Node.js (tested with Node v24.18.0 and Vite 8.1.3).

```bash
git clone https://github.com/mustajab-abedi-dev/FinBot.git
cd FinBot
npm install
npm run dev
```

Open the local Vite URL printed in your terminal (default `http://localhost:5173/`). On first load, `seedDatabase()` populates sample transactions, rules, cards, and UPI apps automatically.

<details>
  <summary>Note on building for production (<code>npx vite build</code> vs <code>npm run build</code>)</summary>

`npx vite build` bundles the production assets into `dist/` cleanly. Running `npm run build` (`tsc && vite build`) currently fails during the `tsc` step because `react`, `react-dom`, and `@types/react` are missing from `package.json` and `tsconfig.json` has no `"jsx"` option.

</details>

---

## Project Structure

```text
FinBot/
├── docs/assets/                # Light/dark hero SVGs, framed screenshots, demo GIF
├── src/
│   ├── db/
│   │   ├── database.ts         # Dexie FinBotDB class and v1 store indexes
│   │   └── seed.ts             # Initial categories, UPI apps, cards, rules, sample txs
│   ├── engine/
│   │   └── recommendation.ts   # Rule matcher, reward calculator, guardrails, explanation builder
│   ├── hooks/
│   │   └── useData.ts          # React state hooks over Dexie + monthly analytics aggregation
│   ├── pages/
│   │   ├── DashboardPage.tsx   # KPI strip, Recharts donut/trend, recent txs, quick tips
│   │   ├── RecommendPage.tsx   # Smart Pay form, result card, cap bar, explanation panel
│   │   ├── TransactionsPage.tsx# Ledger, category filters, Add Transaction modal
│   │   ├── AnalyticsPage.tsx   # Category, top merchant, and weekly trend tabs
│   │   └── SettingsPage.tsx    # Card/UPI toggles, risk tiers, privacy notice, DB reset
│   ├── types/index.ts          # Core TypeScript domain interfaces
│   ├── App.tsx                 # HashRouter shell + initial seed gate
│   └── index.css               # Custom dark theme design tokens and layout styles
├── index.html
└── package.json
```

---

## Where This Will Probably Break

I asked around about where this codebase will fall over first — here is an honest audit from reading and running it:

1. **Smart Pay falls back to `Direct + Cash` (`src/engine/recommendation.ts:133-134`):** `seed.ts` stores `isActive` as a JavaScript boolean (`true`/`false`), while `getRecommendation()` queries `.where('isActive').equals(1)`. IndexedDB does not coerce `true` to `1`, so `activeInstruments` and `activeUpiApps` return empty arrays and every recommendation hits `createFallbackCombo()`.
2. **`npm run build` fails TypeScript checking (`package.json`, `tsconfig.json`):** `react`, `react-dom`, `@types/react`, and `@types/react-dom` are absent from `package.json` (only present in `node_modules` via transitive dependencies), and `tsconfig.json` lacks `"jsx": "react-jsx"`. `vite` compiles it; `tsc` throws 900+ errors (captured in `tsc-output.txt`).
3. **Dashboard "Credit Util." is hardcoded (`src/pages/DashboardPage.tsx:79-89`):** Even after activating credit cards in Settings, the Dashboard KPI card stays `N/A` ("No active credit cards yet"). The >30% utilization check only executes inside `getRecommendation()`.
4. **`monthlyUsage` drifts and ignores `annualCap` / amount bounds (`src/hooks/useData.ts`, `src/engine/recommendation.ts`):** Deleting a transaction does not subtract from `monthlyUsage`. `categorySpend` is only populated on a card's first transaction of the month. `annualCap` (used on SBI Cashback CC), `minAmount`, and `maxAmount` exist on `RewardRule` but are never evaluated.
5. **UPI app rewards aren't scored separately (`src/engine/recommendation.ts:165`):** `findMatchingRules()` filters only by `instrument.id`, so app-specific perks (like Axis ACE's 5% via Google Pay, or POPcoins vs GPay scratch cards) don't affect `effectiveRate`. Active UPI apps tie on rate and sort only by `warnings.length`.
6. **StrictMode seed race & template leftovers (`src/App.tsx`, `src/db/seed.ts`, `src/main.ts`):** React `<StrictMode>` fires `seedDatabase()` twice on cold boot, logging an uncaught `BulkError` in the console before settling. Leftover vanilla Vite template files (`src/main.ts`, `src/counter.ts`, `src/style.css`) and a stale `tsc-output.txt` still sit in the repo.
7. **Raw markdown & toggle UX (`src/pages/RecommendPage.tsx:227`, `src/pages/SettingsPage.tsx`):** `generateExplanation()` emits `**bold**` strings that render as literal asterisks in the "Why this recommendation?" drawer, and the Settings toggle `<input>` elements require keyboard focus/tabbing rather than direct checkbox clicks in some browser setups.

---

## Built with AI

Most of FinBot was built through AI pair programming (vibecoding): iterating fast on the UI shell, Dexie schema, and Indian card/UPI seed rules, then wiring up the deterministic engine on top. That velocity got a working local-first prototype on screen quickly, and it is also why things like the `isActive` IndexedDB query mismatch, missing `package.json` peer entries, and unpolished template leftovers slipped through — all documented above rather than swept under the rug.

---

## License & Feedback

No `LICENSE` file is currently included in this repository. Found another edge case or broken rule? Open an issue on [GitHub](https://github.com/mustajab-abedi-dev/FinBot/issues).
