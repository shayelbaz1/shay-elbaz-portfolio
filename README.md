# shay-elbaz.com

Scroll-driven 3D portfolio. Vite, React, TypeScript, React Three Fiber, GSAP.

```bash
npm install
npm run dev
npm run build
```

- `src/content.ts`: all text and links; `src/content.he.ts`: the Hebrew text for `/he/`
- `src/lang.ts`: Hebrew pages mirror the layout and the 3D poses
- `src/timeline.ts`: the single scroll timeline that drives camera, phone and text
- `src/phone.ts`, `src/screen.ts`: the procedural phone and what its screen shows
- `src/Scene.tsx`: lights and per-frame updates

Merging to `main` publishes the site through Netlify.
