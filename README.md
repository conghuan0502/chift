# Chift

Design a cross stitch photo gift, then make it at home with a step-by-step guide.
Next.js (App Router), GSAP, Zustand and CSS Modules. Photos and designs stay in the browser. The server only keeps the thanks count and the cards people choose to share.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # stitch engine, geometry and guide steps
npm run typecheck
npm run build
```

## Shared cards

A shared card waits until the owner approves it on `/review` (or `/vi/review`). The same page also picks the TikTok, Instagram and Threads posts on the landing page, and the shops. It only exists when `REVIEW_PASSWORD` is set to at least 20 characters.

On your own computer the posts are kept in `data/posts.json`, the shops in `data/shops.json` and the cards in `data/cards`, and you can also approve a card by moving its folder from `waiting` to `shown`. Put `REVIEW_PASSWORD=...` in `.env.local` to use the page.

On Vercel, which does not let the app write files:

1. **Storage → Create → Blob**, access **Private**, and connect it to the project.
2. **Settings → Environment Variables**: add `REVIEW_PASSWORD`, long and random, from a password manager.
3. **Firewall → Rules**: add a rate limit for `POST` requests to `/api/review/login` or `/api/cards`, for example 5 a minute for each IP address.
4. Redeploy.

The thanks count needs a database of its own: connect Upstash Redis under **Storage**. It also counts shared cards, so that at most 20 a day are taken in (`MOST_A_DAY` in `explore/shareLimit.ts`). Without Redis there is no daily limit.

## Where things are

| Folder | What it does |
| --- | --- |
| `src/app` | Routes only: `/`, `/studio`, `/studio/guide`, under `[locale]` |
| `src/i18n`, `src/proxy.ts` | Which languages there are and how addresses pick one |
| `src/features/stitch` | Turns words and shapes into stitch charts, a sewing order and thread drawings |
| `src/features/explore` | The Explore page and where shared cards are kept |
| `src/features/review` | The review page: signing in, shared cards, the posts on the landing page and the shops |
| `src/features/design` | The card itself: types, sizes, ready-made ideas, saved state, `CardArt` |
| `src/features/studio` | Editor: canvas, dragging and scaling, photo upload, picture export, side panels |
| `src/features/tour` | The way through a first card: four steps above the tools, and the hints that show once |
| `src/features/splash` | The six cards that are dealt over the homepage for new visitors, and land in their envelopes |
| `src/features/bookmark` | The reminder to bookmark the site: when it comes up, and the toast that hangs from the header |
| `src/features/guide` | Steps with their progress, needle player and the A4 hole sheet |
| `src/features/shops` | Shops people can buy from: the section on the landing page, the Shops page and the flags |
| `src/features/landing` | Landing page, one file per section |
| `src/components`, `src/lib` | Shared buttons, form fields, notices and GSAP setup |

## Languages

English is at `/`, Vietnamese at `/vi`, using `next-intl`. All wording is in `messages/en.json` and `messages/vi.json`; keep their keys the same (`npm run typecheck` catches a key the code asks for that English does not have). The words stitched on the ready-made cards have their own Vietnamese versions and positions in `design/ideas.ts`.

## How a pattern is made

1. `rasterize.ts` draws the words with a web font on a hidden canvas.
2. `chart.ts` turns that into squares. Thick strokes come from ink coverage, hairlines from `thin.ts`.
3. `sequence.ts` plans the sewing order: along each row, then back to cross it.
4. `paths.ts` turns that order into SVG paths. Any moment in the guide is a prefix of them.

Words the site shows by itself skip steps 1 and 2: their charts are saved in `stitch/readyCharts.ts`. After changing those words, their size or their font, run `npm run charts` while `npm run dev` is running (Node 24, and Chrome or Edge).

Everything on the card is measured in millimetres, so the screen, the guide and the printed sheet always match.

## Common changes

- **Lettering:** add a font to `stitch/alphabets.ts`. Pixel fonts also need their number of pixels per em.
- **Shape:** draw it with `#` and `.` in `stitch/motifs.ts`.
- **Thread or card colour:** `stitch/threads.ts` and `design/cards.ts`. A card can also have a `texture`, a square picture in `public/textures`.
- **Ready-made idea:** `design/ideas.ts`. The first one is the hero picture and the starting design.

- **Shops:** the last part of `/review`. `SHOPS` in `shops/shopList.ts` is what shows until something is saved there. The top of each card is Instagram's own profile frame, so a private or removed account shows an error: take that shop off. TikTok, Threads and the website can each be turned on or off. A shop that is marked as coming soon keeps its details there, and visitors only get an empty card without its name. The flags in `public/flags` and some of the signs are from [Diggicons](https://diggicons.devs.dev), which are free and need no credit.
- **Posts on the landing page:** the third part of `/review`. `POSTS` in `landing/posts.ts` is what shows until something is saved there. TikTok limits how many videos each domain may show, and `localhost` is often over that limit. A video it refuses is replaced by a placeholder with a link. Look at a deployed version to be sure of what visitors see.

Sample photos are CC0. Lettering uses open licensed fonts from Google Fonts.
