# FarmTrace — Agricultural Supply-Chain Transparency

A complete, working React + Vite + Tailwind CSS web application built directly from the **FarmTrace Hackathon Project Solution Blueprint**.

## What's Included

- **Landing Page & Public Lookup (`#landing`)**: Hero with live `FT-2026-001` preview card, scannable QR code, batch search, 8-step end-to-end workflow, and role launchers.
- **Public Customer QR Traceability Page (`#trace/FT-2026-001`)**: Read-only batch journey with honest trust labels (`Recorded`, `Inspected`, `Certificate Attached`, `Hash Anchored`), public farm origin (keeping farmer contact info off-chain), inspection evidence, disclosed price progression chart, chain-of-custody transfers, and **live Web Crypto SHA-256 verification** (with a built-in *"Demo: Simulate Tampering"* button!).
- **Farmer Dashboard (`#farmer`)**: Register harvest batches, auto-generate unique `FT-2026-XXX` Batch IDs and printable QR labels (`window.print()`), **Hindi voice entry** (`hi-IN` Web Speech API with clickable fallback prompts), optional off-chain photo upload, and **offline-first draft capture & sync queue**.
- **Quality Inspector Dashboard (`#inspector`)**: Pending inspections queue, record `Pass` / `Needs Review` / `Fail`, measurements (moisture, temp, pesticide, visual grade), and evidence certificate URIs.
- **Transfers & Two-Sided Handover (`#transfers`)**: Dispatch transfers and confirm receipt quantities. Mismatches (e.g., `500 kg dispatched → 495 kg received`) automatically flag an alert and log an audit event.
- **Distributor / Retailer Workspace (`#market`)**: Accept incoming deliveries and publish disclosed price milestones (`Farm-Gate → Wholesale → Retail`).
- **Admin Governance & Recall (`#admin`)**: Verify/suspend participant accounts, inspect flagged exceptions, rapid **Recall Support** search showing all downstream handlers with Issue/Lift Recall toggles, and live **Evaluation Metrics** (complete timelines %, QR trace latency, 2-sided handovers, flagged alerts, QC with evidence %, recall lookup speed).
- **On-Chain Proof & Smart Contract (`#ledger`)**: On-chain vs off-chain architecture split, `contracts/FarmTrace.sol` reference Solidity contract viewer, and full anchored audit ledger with one-click SHA-256 verification of all events.

## Pre-Seeded Demo Scenario (`FT-2026-001`)

Matches Section 10 of the blueprint out of the box:
- **Heirloom Tomatoes (500 kg)** — Green Valley Farm, Barabanki, Uttar Pradesh
- **Inspection**: Pass (`AgriSure Lab Certificate #AS-8842`)
- **Transport**: `500 kg` dispatched → `495 kg` received (**5 kg mismatch automatically flagged**)
- **Disclosed Prices**: `₹18/kg` farm-gate → `₹26/kg` wholesale → `₹38/kg` retail
- Plus 3 additional sample batches (`FT-2026-002` Basmati Paddy, `FT-2026-003` Alphonso Mangoes, `FT-2026-004` Organic Potatoes) and a **Pending** retailer account ready for Admin approval.

## Run Locally

```bash
npm install
npm run dev
```

## Build for Production / Deploy to Vercel

```bash
npm run build
```

Includes `vercel.json` with SPA rewrites so all routes work cleanly on Vercel without 404 errors.

> **Important Note**: Data persists in browser `localStorage` so the entire hackathon demo works reliably with zero backend setup errors. SHA-256 event hashes are computed with the real Web Crypto API (`crypto.subtle.digest`); Polygon Amoy transaction references are simulated for the hackathon prototype. Personal contact data, certificates, and photos remain off-chain.
