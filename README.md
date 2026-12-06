# Tourism SME Suitability

React and TypeScript frontend for evaluating Grama Niladhari divisions within a selected Divisional Secretariat division in Sri Lanka. The backend catalogue controls which business categories can be assessed.

Run `npm ci` and `npm run dev` from this directory. Vite proxies `/api` to the local DSS API at `http://127.0.0.1:8000`. Follow the [backend setup guide](../tourism-sme-ssdss/docs/web-evaluation.md) to start the API and worker.

Run `npm run build` to type-check and build the static site into `dist/`. Serve the built site alongside a same-origin `/api` proxy. Evaluation URLs use hash routing, so opening one directly does not require a static-host route rewrite. Use Node.js 20 or later.
