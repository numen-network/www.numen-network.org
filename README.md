# Numen Network Website

Version 2.88.0 — English-language static website.

## Development

Requires Node.js 18 or later. No npm dependencies are required.

```sh
npm run check
npm run build
npm run dev
```

Open http://localhost:4173. Deploy the generated `dist/` directory, replacing the previous deployment rather than merging old files into it.

## Source structure

- `src/main.js`: shared shell, navigation, theme and page mounting.
- `src/pages/shared/route-manifest.json`: active page modules and styles.
- `src/pages/shared/network.js`: network configuration and official links.
- `src/pages/shared/pages.js`: page metadata.
- `src/pages/shared/market-trackers.js`: market tracker links and logos.
- `src/config/roadmap.json`: editable roadmap milestones and statuses.
- `src/pages/`: active page templates and styles.
- `src/features/poscan/`: live geometry and educational visualization modules.
- `src/styles/`: shared styles used by the build.
- `public/whitepaper.pdf`: original technical whitepaper.
- `public/whitepaper/read/`: accessible HTML reader for the original whitepaper.
- `scripts/build.mjs`: static build, page metadata and sitemap generation.

## Verification

```sh
npm run check
npm run build
node --check dist/assets/app.js
node tests/live-asteroid.mjs
node tests/finality-meter.mjs
```

Live network availability, browser rendering and responsive behavior require separate verification. The original whitepaper is retained as a historical technical document. Future protocol changes should be documented separately.

## Release 2.84

English only. Removed the language selector, partial dictionaries, RTL overrides and localized route generation. Browser translation is permitted. Existing market tracker animation and PoScan Live are retained. Deploy a clean dist directory; old localized URLs are no longer generated.

## v2.87 — Documentation alignment
Updated About, Mining, Build, Objects, API and validator guide roadmap status using the supplied docs-numen-master English source. Object registration remains planned; live endpoints and validator admission were not independently verified.

## v2.87 release checks
- Official documentation marked completed; Docs precedes API in both menus.
- Mobile CSS safeguards for narrow screens, touch targets, API cards, footer and PoScan Live controls.
- Source and bundled JavaScript syntax, build, asteroid fixture, finality tests and 80 local HTML references passed.
- Browser navigation was blocked by the environment (ERR_BLOCKED_BY_ADMINISTRATOR). Responsive rendering, touch interaction, live RPC and physical-device checks remain unverified. Publish `dist/` only after staging verification.

## 2.88
Developer API reference links redesigned as responsive cards; redundant paragraph removed.
