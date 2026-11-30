# SweetNotes — Next.js full-source compatibility build

This package keeps the complete original SweetNotes application available inside a Next.js 15 application. The app is served from `public/index.html`, with its styles and browser-side code organized under `public/css/` and `public/js/inkpad/`. Next.js exposes separate `/library`, `/notebook/[id]`, and `/settings` routes while retaining the app in a persistent iframe.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import the repository into Vercel.
3. Framework preset: Next.js (normally detected automatically).
4. Build command: `npm run build`.
5. Deploy.

## Important architecture note

This is a **full-source compatibility migration**, not yet a full internal rewrite into React components and TypeScript modules. The `/library` and `/notebook/[id]` routes host the original app at `/index.html`; `/settings` provides a separate input settings page. The persistent iframe keeps the original DOM-driven UI and behavior, including IndexedDB storage and the pointer-event drawing engine, across library/editor route changes. Its browser-side code is split into sequential feature scripts. Active strokes reuse the rendered page between frames, and offscreen page canvases release their backing stores. These optimizations reduce redraw and memory costs but do not replace a full drawing-engine rewrite.

## Original app features retained in `public/index.html`

The source contains the original library/notebook UI, nested folders, page management, paper templates and colors, pen/pencil/highlighter/eraser/laser, shape tools and recognition, lasso selection and transforms, text objects, image/PDF-related handling, ruler/zoom window, stylus/touch input settings, handwriting recognition/beautification integrations, undo/redo, IndexedDB persistence, backup/restore, and cloud-sync UI/integration code.

Some integrations still depend on user configuration, browser support, and their external services. A feature being present in the source does not guarantee that its remote service is configured or available.

## Next migration steps

1. Add browser regression tests around the existing app before changing behavior.
2. Extract storage/data models into typed modules while preserving the existing IndexedDB schema.
3. Extract the pointer and drawing engine into isolated TypeScript modules.
4. Move the renderer to a layered canvas architecture and profile on target devices.
5. Extract notebook/library UI and tools into React components.
6. Add Playwright tests for mouse, touch, stylus-capable browser paths, backup/restore, and persistence.

Do not delete or rename the existing IndexedDB database (`inkpad`) or stores without a versioned migration and backup strategy.
# SweetNode
