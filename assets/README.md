# Assets

Non-code material for SettleMate, kept here so nothing is lost.

## `brand/facebook/`

Logo and social images (navy `#0f2a4f` + green `#16a05a`, Inter 800, the roof-over-tick mark from the app's `LogoMark`).

| File | Use |
|---|---|
| `settlemate-fb-profile-720.png` | Facebook profile picture |
| `settlemate-fb-cover-1640x624.png` | Facebook cover photo |
| `settlemate-icon-512/1024-transparent.png`, `settlemate-icon.svg` | App icon / favicon source |
| `settlemate-logo-horizontal-dark-transparent.png` | Logo for light backgrounds |
| `settlemate-logo-horizontal-white-transparent.png` | Logo for dark backgrounds |
| `preview-profile-circle-crop.png` | Preview of how the profile picture looks in Facebook's circle |
| `render-source.js` | Script that regenerates the images (Playwright). Its output path points at the old project folder; change `OUT` before running. |

## `presentation/`

15-slide client presentation (`SettleMate-Client-Presentation.pptx` and `.pdf`).
`prep.py` crops the screenshots in `docs/screenshots/` and `build.js` (pptxgenjs) builds the deck.
Both scripts have the old project folder paths at the top; point them at `docs/screenshots/` and `assets/brand/facebook/` before rebuilding.
