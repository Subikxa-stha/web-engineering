# Assignment 1.5 — Build tools: Vite code splitting

Project: `frontend-lab` — React 19, Vite 8, React Router 7, TanStack Query 5, Zustand 5.

| Tool | Version |
| --- | --- |
| Vite | 8.3.8 |
| Bundler | Rolldown 1.2.19 (Vite 8 uses Rolldown) |
| Node.js | 24.11.0 |
| rollup-plugin-visualizer | 7.3.0 |

Commands used:

```bash
npm run build          # production build into dist/
npm run preview        # serve dist/ at http://localhost:4173
npm run size           # check existing dist/ against the JS budget
npm run build:check    # build + budget check (CI-style)
```

---

## A. Baseline production build (before)

Run on the unmodified app: every route was imported in `App.jsx`, so the whole app was one JS chunk.

`npm run build` output:

| File | Raw (kB) | Gzip (kB) |
| --- | ---: | ---: |
| `dist/index.html` | 0.46 | 0.30 |
| `dist/assets/index-BaP7oQ5P.css` | 11.70 | 3.20 |
| `dist/assets/index-CLSp-aIk.js` | 299.15 | 94.28 |

**Baseline summary:** 1 JS file, **299.15 kB** raw, **94.28 kB** gzip, 93 modules transformed, largest chunk `index-CLSp-aIk.js` (299.15 kB / 94.28 kB gzip). All routes, React, the router, TanStack Query and Zustand were in that single file. The static `@tanstack/react-query-devtools` import is a no-op in production, so it did not inflate this baseline.

---

## B + C. After: lazy routes, manual chunks and analysis

### What changed

- `src/App.jsx` uses `React.lazy(() => import(...))` for `Home`, `Users`, `UserDetail`, `Login` and `NotFound`, with one `<Suspense fallback={<PageSpinner />}>` around the routes.
- `src/components/Layout.jsx` prefetches the `Users` and `Login` chunks on `mouseenter` / `focus`.
- `src/components/UserChart.jsx` is a heavy, non-route widget. It is lazy-loaded from `Users.jsx` and only requested after clicking **Show activity chart**.
- `vite.config.js` adds the bundle visualizer, sourcemaps, a 250 kB warning limit and explicit Rolldown code-splitting groups.

### Vite 8 / Rolldown note

Vite 8 bundles with Rolldown. `build.rollupOptions` is a deprecated alias and the object form of `manualChunks` is not supported. The equivalent supported API is:

```js
build: {
  rolldownOptions: {
    output: {
      codeSplitting: {
        groups: [
          { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
          { name: 'router', test: /node_modules[\\/](react-router|react-router-dom)[\\/]/, priority: 25 },
          { name: 'query', test: /node_modules[\\/]@tanstack[\\/](react-query|query-core)[\\/]/, priority: 20 },
          { name: 'charts', test: /node_modules[\\/](chart\.js|react-chartjs-2)[\\/]/, priority: 15 },
        ],
      },
    },
  },
}
```

This replaces the assignment's `manualChunks` object. `@tanstack/react-query` is grouped in `query`; React and React DOM are in `react-vendor`; React Router is split into its own `router` chunk, because putting React + React DOM + Router in one group produced a 256.70 kB chunk, above the 250 kB budget.

### `npm run build` output after the change

| File | Raw (kB) | Gzip (kB) | Loaded when |
| --- | ---: | ---: | --- |
| `dist/index.html` | 0.78 | 0.38 | always |
| `dist/assets/index-B5Q6T0z2.css` | 12.51 | 3.35 | always |
| `dist/assets/rolldown-runtime-WkwZ5CU-.js` | 0.59 | 0.36 | always |
| `dist/assets/index-DKzfJ0dS.js` | 6.40 | 2.64 | app entry |
| `dist/assets/react-vendor-DctBZRDK.js` | 218.79 | 68.31 | app entry |
| `dist/assets/router-Duoja7Ks.js` | 37.86 | 13.57 | app entry |
| `dist/assets/query-e1wZj_Jj.js` | 33.17 | 9.93 | app entry |
| `dist/assets/Home-ClEPAtA5.js` | 0.20 | 0.19 | `/` |
| `dist/assets/Users-C_vIuyOp.js` | 5.24 | 2.41 | `/users` |
| `dist/assets/UserDetail-ku7hCJRF.js` | 1.01 | 0.56 | `/users/:id` |
| `dist/assets/Login-xPae1xs_.js` | 1.40 | 0.74 | `/login` |
| `dist/assets/NotFound-22wdYe1V.js` | 0.21 | 0.19 | unmatched route |
| `dist/assets/Card-D0SD3AuP.js` | 0.27 | 0.23 | shared by lazy pages |
| `dist/assets/useUsers-Cf_3S_jE.js` | 0.44 | 0.34 | shared by `/users`, `/users/:id` |
| `dist/assets/UserChart-CtyvGcvC.js` | 1.04 | 0.67 | click **Show activity chart** |
| `dist/assets/charts-B8dk2V3-.js` | 172.84 | 60.49 | click **Show activity chart** |

Sourcemaps are emitted next to each chunk because `build.sourcemap: true`; they are not counted above.

**After summary:** 14 JS files, **479.46 kB** raw by Vite's per-file rounding (**479.53 kB** by exact byte count), **160.63 kB** gzip, largest JS chunk **218.79 kB** (`react-vendor`, 68.31 kB gzip). No chunk exceeds 250 kB.

### Before / after table

| Metric | Before | After |
| --- | ---: | ---: |
| JS file count | 1 | 14 |
| Total JS (kB) | 299.15 | 479.46 |
| Total JS gzip (kB) | 94.28 | 160.63 |
| Largest chunk | `index` 299.15 kB / 94.28 kB gzip | `react-vendor` 218.79 kB / 68.31 kB gzip |
| Largest chunk change | — | **−80.36 kB raw / −25.97 kB gzip** |
| JS loaded for `/` (gzip) | 94.28 | 95.00 |
| JS loaded for `/users` (gzip) | 94.28 | 97.79 |

The **total** grows because the baseline had no chart feature; `chart.js` (172.84 kB raw / 60.49 kB gzip) and its wrapper are new, on-demand code. Excluding that new feature, the split app is **305.58 kB raw / 99.47 kB gzip** across all chunks vs. 299.15 kB / 94.28 kB in one file. The win is the initial payload and cacheability:

- Initial route (`/`) is 297.01 kB raw / 95.00 kB gzip, slightly smaller raw than the 299.15 kB baseline.
- `/users` adds only ~3 kB gzip (`Users` + `useUsers` + `Card`).
- The 172.84 kB chart chunk is never downloaded unless the user asks for the chart.
- `react-vendor`, `router` and `query` are shared, long-lived chunks; app code changes do not invalidate them.

### Chunk map

| Chunk | Contents |
| --- | --- |
| `index-*.js` | `main.jsx`, `App.jsx`, `Layout.jsx`, `ThemeContext`, `AuthContext`, shared `Button`, Vite preload helper |
| `react-vendor-*.js` | `react`, `react-dom`, `scheduler` |
| `router-*.js` | `react-router`, `react-router-dom`, cookie helpers |
| `query-*.js` | `@tanstack/react-query` and `@tanstack/query-core` |
| `Users-*.js` | `pages/Users.jsx`, `store/ui.js` (Zustand) |
| `UserDetail-*.js` | `pages/UserDetail.jsx` |
| `Login-*.js` | `pages/Login.jsx` |
| `Home-*.js` | `pages/Home.jsx` |
| `NotFound-*.js` | `pages/NotFound.jsx` |
| `Card-*.js` | shared `components/ui/Card.jsx` |
| `useUsers-*.js` | `api/users.js`, `hooks/useUsers.js` |
| `UserChart-*.js` | lazy chart wrapper (`components/UserChart.jsx`) |
| `charts-*.js` | `chart.js`, `react-chartjs-2`, `@kurkle/color` |
| `rolldown-runtime-*.js` | Rolldown runtime |
| `index-*.css` | Tailwind v4 output |

The shared `Card` and `useUsers` chunks were created automatically by Rolldown because both lazy route chunks import them; that is the desired behaviour for shared route dependencies.

---

## D. Bundle analysis

Treemap: `dist/stats.html`, generated by `rollup-plugin-visualizer` on every build.

![Bundle treemap](docs/screenshots/01-stats-treemap.png)

The three largest modules in the treemap are below. Sizes are the visualizer's pre-minification `renderedLength` values, so they are larger than the emitted chunk sizes.

| Module | Rendered (kB) | Gzip (kB) | Action |
| --- | ---: | ---: | --- |
| `react-dom/cjs/react-dom-client.production.js` | 529.54 | 99.09 | **Accept.** This is the React DOM runtime required by every route. It lives in the cached `react-vendor` chunk and cannot be removed without dropping React. |
| `chart.js/dist/chart.js` | 255.81 | 60.09 | **Accept / lazy-load.** It is already behind the **Show activity chart** button and imported only on demand. We register only the line-chart pieces (`CategoryScale`, `LinearScale`, `PointElement`, `LineElement`, `Filler`, `Tooltip`, `Legend`); if the chart becomes a larger part of the product, replace it with a smaller library such as uPlot. |
| `react-router/dist/development/chunk-YDNE64FV.mjs` | 92.62 | 22.81 | **Accept.** Router core used on every navigation; it is isolated in the `router` chunk so its cache lifetime is independent of app code. Migrating routers would not repay the cost here. |

Other notable modules: `chart.js` helpers (65.72 kB / 17.80 kB), React (15.98 kB / 4.21 kB), `@kurkle/color` (14.15 kB / 5.45 kB).

---

## E. Webpack mapping (explanation only)

Webpack needs an entry, output naming, loaders, and `optimization.splitChunks`. Dynamic `import()` is understood natively, so `React.lazy` produces the same route chunks.

```js
// webpack.config.js — illustration only, not used by this project
const path = require('node:path');

module.exports = {
  mode: 'production',
  entry: './src/main.jsx',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].js',
    clean: true,
  },
  devtool: 'source-map',
  module: {
    rules: [
      { test: /\.jsx?$/, exclude: /node_modules/, use: 'babel-loader' },
      { test: /\.css$/, use: ['style-loader', 'css-loader'] },
    ],
  },
  optimization: {
    runtimeChunk: 'single',
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        reactVendor: {
          test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
          name: 'react-vendor',
          priority: 30,
        },
        router: {
          test: /[\\/]node_modules[\\/]react-router(-dom)?[\\/]/,
          name: 'router',
          priority: 25,
        },
        query: {
          test: /[\\/]node_modules[\\/]@tanstack[\\/](react-query|query-core)[\\/]/,
          name: 'query',
          priority: 20,
        },
        charts: {
          test: /[\\/]node_modules[\\/](chart\.js|react-chartjs-2)[\\/]/,
          name: 'charts',
          priority: 15,
        },
      },
    },
  },
};
```

Mapping of the Vite concepts:

| Vite / Rolldown | Webpack |
| --- | --- |
| `build.rolldownOptions.input` (implicit `index.html`) | `entry` |
| `build.rolldownOptions.output` | `output` |
| `output.codeSplitting.groups` | `optimization.splitChunks.cacheGroups` |
| automatic shared chunks | `splitChunks.chunks: 'all'` |
| `rollup-plugin-visualizer` | `webpack-bundle-analyzer` |
| `@vitejs/plugin-react` (Oxc) | `babel-loader` + `@babel/preset-react` |
| built-in CSS handling | `style-loader` + `css-loader` |

---

## F. Cache note

Every emitted file contains a content hash: `react-vendor-DctBZRDK.js`, `Users-C_vIuyOp.js`, `charts-B8dk2V3-.js`. If the content changes, the hash changes; if it does not, the URL stays stable. That makes the assets safe to cache for a year:

```nginx
location /assets/ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}

location = /index.html {
  add_header Cache-Control "no-cache";
}
```

`index.html` must stay revalidated because it is the file that points at the new hashed asset names. The long-lived hashed chunks let us use `immutable`: a redeploy only invalidates the chunks that actually changed. That is why splitting React, the router and the query library into separate chunks helps — they change rarely, while route code changes often.

---

## G. Budget guard (bonus)

`scripts/check-bundle-size.mjs` reads every `dist/assets/*.js` file, prints raw and gzip sizes, and exits with code 1 if any chunk is above **250 kB raw**. It is wired up as:

```bash
npm run size        # check the current dist/
npm run build:check # production build, then check (use this in CI)
```

The current largest chunk is 218.80 kB, so the check passes. To tighten it temporarily:

```bash
node scripts/check-bundle-size.mjs 200
```

Example failure message:

```text
BUDGET FAILED:
  some-chunk-abc123.js is 260.12 kB (limit 250 kB)
```

This is the same guard as `build.chunkSizeWarningLimit: 250` in `vite.config.js`, but it is deterministic and CI-friendly: Vite's warning is informational, the script fails the job.

---

## H. Screenshots

The two required screenshots are captured manually and should be committed under `docs/screenshots/`:

1. `docs/screenshots/01-stats-treemap.png` — open `dist/stats.html` after `npm run build` and capture the treemap.
2. `docs/screenshots/02-network-users-chunk.png` — DevTools → Network, filter to JS, open `/users`; show `Users-*.js` (and `useUsers-*.js`) arriving only after navigation.

A third optional screenshot for the non-route lazy widget:

3. `docs/screenshots/03-network-chart-chunk.png` — click **Show activity chart** on `/users` and show `UserChart-*.js` + `charts-*.js` loading at that moment.

---

## I. Short answers

**Why does Vite dev start faster than Webpack?**

Vite serves source files directly as native ES modules. It does not walk and bundle the whole application graph before the first request; it transforms a module when the browser asks for it, and pre-bundles dependencies once with a fast native tool (Oxc/esbuild in Vite 8). Webpack must build the dependency graph and produce a bundle before the dev server can serve the app, which gets slower as the app grows. Vite's HMR also updates along the module graph instead of re-bundling the whole app.

**What does tree-shaking need from your code?**

It needs statically analysable ES modules: `import` / `export` syntax, no CommonJS `require`, and modules that declare `"sideEffects": false` (or otherwise do not execute import-time side effects). Top-level code should not read or mutate things through dynamic property access that the bundler cannot prove unused. In this build the unused query-devtools production stub is removed because the package is ESM and side-effect free; only the imported exports survive.

**Why do vendor chunks help caching?**

Vendor code changes much less often than application code. A content-hashed `react-vendor` chunk keeps the same URL across deploys, so browsers and CDNs can keep serving it from a one-year `immutable` cache while only the changed app/route chunks are re-downloaded. It also keeps the frequently changing route code out of the same cache entry as React.

---

## Optional environment check

I also ran:

```bash
npx vite build --mode development --outDir dist-devcheck
```

Result: the chunk names and sizes were identical to `--mode production` (same hashes, same 172.84 kB chart chunk). `vite build` still minifies in both modes; the mode only changes `import.meta.env.MODE` and which `.env` files are loaded. To get unminified development output, use the dev server (`npm run dev`), not `vite build --mode development`.
