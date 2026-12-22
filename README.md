# Chift

Design a cross stitch photo gift, then make it at home with a step-by-step guide.
Next.js (App Router), GSAP, Zustand and CSS Modules. There is no backend: photos and designs stay in the browser.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # stitch engine, geometry and guide steps
npm run typecheck
npm run build
```

## Where things are

| Folder | What it does |
| --- | --- |
| `src/app` | Routes only: `/`, `/studio`, `/studio/guide`, under `[locale]` |
| `src/i18n`, `src/proxy.ts` | Which languages there are and how addresses pick one |
| `src/features/stitch` | Turns words and shapes into stitch charts, a sewing order and thread drawings |
| `src/features/design` | The card itself: types, sizes, ready-made ideas, saved state, `CardArt` |
| `src/features/studio` | Editor: canvas, dragging and scaling, photo upload, picture export, side panels |
| `src/features/guide` | Steps, needle player and the A4 hole sheet |
| `src/features/landing` | Landing page, one file per section |
| `src/components`, `src/lib` | Shared buttons, form fields and GSAP setup |

## Languages

English is at `/`, Vietnamese at `/vi`, using `next-intl`. All wording is in `messages/en.json` and `messages/vi.json`; keep their keys the same (`npm run typecheck` catches a key the code asks for that English does not have). The words stitched on the ready-made cards have their own Vietnamese versions and positions in `design/ideas.ts`.

## How a pattern is made

1. `rasterize.ts` draws the words with a web font on a hidden canvas.
2. `chart.ts` turns that into squares. Thick strokes come from ink coverage, hairlines from `thin.ts`.
3. `sequence.ts` plans the sewing order: along each row, then back to cross it.
4. `paths.ts` turns that order into SVG paths. Any moment in the guide is a prefix of them.

Everything on the card is measured in millimetres, so the screen, the guide and the printed sheet always match.

## Common changes

- **Lettering:** add a font to `stitch/alphabets.ts`. Pixel fonts also need their number of pixels per em.
- **Shape:** draw it with `#` and `.` in `stitch/motifs.ts`.
- **Thread or card colour:** `stitch/threads.ts` and `design/cards.ts`. A card can also have a `texture`, a square picture in `public/textures`.
- **Ready-made idea:** `design/ideas.ts`. The first one is the hero picture and the starting design.

Sample photos are CC0. Lettering uses open licensed fonts from Google Fonts.
