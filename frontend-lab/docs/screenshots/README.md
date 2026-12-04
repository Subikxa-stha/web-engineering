# Screenshots

Screenshots are captured manually after `npm run build && npm run preview`.

Expected files:

- `01-stats-treemap.png` — open `dist/stats.html` and capture the treemap.
- `02-network-users-chunk.png` — DevTools → Network → JS, navigate to `/users`; show `Users-*.js` (and `useUsers-*.js`) being fetched only on navigation.
- `03-network-chart-chunk.png` — optional: click **Show activity chart** and show `UserChart-*.js` + `charts-*.js` loading on demand.

Tip: disable cache in DevTools while capturing the navigation screenshot so the chunk appears in the list.
