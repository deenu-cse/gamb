# gamb

The Gamb player app: Next.js 16, Tailwind, shadcn/ui, TanStack Query, Zustand and Socket.IO. It talks only to `gambknd`, never to the cricket data provider.

Tokens are play money with no cash value.

## Look and wording

- **Theme:** colours are tokens in `src/app/globals.css`. The game look comes from `.text-gold`, `.btn-game`, `.btn-gold` and the poster classes. Posters stay dark in both themes, so anything on them uses `.on-art`.
- **Art:** the images in `public/art/` are original SVGs for this project. Match posters are built from the team logos and colours in `src/lib/team-art.ts`.
- **Plain English:** `src/lib/market-copy.ts` turns the engine's market names into questions and answers, for example "Over 145.5" into "146 or more". Add new market types there. Staff screens keep the engine's names.

```bash
cp .env.example .env.local
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm test
```

Setup for the whole platform is in the root `README.md`.
