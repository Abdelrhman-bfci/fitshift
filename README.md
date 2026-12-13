# FitShift · Start IT prototype

FitShift is a static React, TypeScript, Vite and Tailwind demo for Egypt’s TIEC Start IT committee. It defaults to English and has an Arabic RTL interface. The four-minute walkthrough uses bundled narration and timestamped scenes and captions.

## Run or build

Use Node 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

`dist/` contains the complete static site. Set the host’s SPA fallback to `index.html` so employee invite links can open directly. Vercel detects Vite and uses the included `vercel.json`. With Vercel CLI authentication, deploy with `npx vercel --prod --yes`.

## Walk through the demo

1. Choose a company, set its credit limit and subsidy, and generate an invite.
2. Use **Open Employee App Flow** in the same browser to see the entire shared-state demo. Sign up with sample details, accept the payroll consent, pick a tier, and choose a breakfast and lunch.
3. Confirm the order and view the two QR labels. Return to HR for the CSV or switch to the restaurant portal to view the company batch. A newly added restaurant meal appears in its chosen tier and window.
4. The sample 30-day health plan uses a preset meal rotation. A reported safety flag stops plan generation. Smart Macro-Swap adjusts a substitute’s portion and recalculates its nutrients.
5. Copy an invite into a fresh browser to test the direct link. The link includes the demo company and policy. Menu changes and orders are stored in the browser that performs them.

The Cairo cutoff is 8 PM. After cutoff, the ordering window moves to the day after the next cutoff. The restaurant portal groups orders by service date and company. The prototype uses sample menus, simulated HR authentication and consent, and browser-local records. The reported logistics savings are a pilot target.

The walkthrough plays the bundled Egyptian Arabic voiceover in both interfaces. The language switch selects the interface and caption language.

Employees see per-request meal limits, and restaurants register dishes without entering prices. The demo uses illustrative settlement amounts capped per request and shows the subtotal on the monthly employee invoice after company subsidy. Economy caps are EGP 60 for breakfast and EGP 120 for the main meal. Balanced (EGP 80/160) and Gourmet (EGP 100/200) use sample caps. The main meal keeps the existing lunch delivery window.
