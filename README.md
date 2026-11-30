# Inkpad — Next.js full-source compatibility build

This package keeps the complete original Inkpad application available inside a Next.js 15 application. The original source is preserved as `public/inkpad.html` rather than replaced with a reduced demo.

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

This is a **full-source compatibility migration**, not yet a full internal rewrite into React components and TypeScript modules. The Next.js route hosts the original app unchanged at `/inkpad.html`. This approach preserves the original UI and browser-side behavior as a safer first step, including its IndexedDB storage and pointer-event drawing engine. It does not, by itself, fix the drawing latency or convert the drawing engine to React/TypeScript.

## Original app features retained in `public/inkpad.html`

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
