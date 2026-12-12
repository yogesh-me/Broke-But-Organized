# Broke But Organized 💵

A clean, framework-free daily income and expense tracker formatted in Indian Rupees (`₹`) with interactive Chart.js analytics and instant browser persistence.
Built purely with static HTML, CSS, and vanilla JavaScript—just open `index.html` or serve it anywhere with zero build step.

https://github.com/user-attachments/assets/5bcd67c1-388d-435d-8b8d-4a684b0da000

## Folder Structure

```text
Broke-But-Organized/
├── index.html          # Clean semantic markup shell loading relative CSS, Chart.js CDN, and app scripts
├── css/
│   └── styles.css      # Light/Dark pure black & white theme tokens, card layout, responsive rules
├── js/
│   ├── state.js        # Default categories, color palette, shared app state, safe localStorage & INR formatters
│   ├── logic.js        # Category CRUD, transaction add/edit/delete logic, dashboard totals & filter queries
│   ├── charts.js       # Chart.js category pie chart, daily expense trend line chart & empty/offline fallbacks
│   └── app.js          # DOM cache, theme toggle, form validation, delete dialog & event wiring
├── .gitignore          # Ignores .DS_Store, .env, and node_modules/
└── README.md           # Project overview, honesty table, local run instructions & customization pointers
```

## Real vs. Estimated

| Capability | Status | What Actually Happens |
| --- | --- | --- |
| Balance, Income & Expense Totals | **Real (client-side)** | Computed directly from the user's saved transactions in `js/logic.js`. |
| Today's Expense & Entry Count | **Real (client-side)** | Summed dynamically using the browser's local date (`YYYY-MM-DD`). |
| Category & Month/Date Filtering | **Real (client-side)** | Filters both the transaction list and both Chart.js charts in real time. |
| Persistence (`localStorage`) | **Browser-only (no cloud sync)** | Data stays in browser `localStorage` (`expenseTracker_*_v1` keys); there is no cloud sync or backend, and entries clear if browser site data is wiped. |
| Default Categories & Chart Colors | **Hardcoded config** | Seeded from `DEFAULT_CATEGORIES` and `PIE_COLORS` in `js/state.js` (custom categories are stored in `localStorage`). |
| Currency & Formatting | **Hardcoded locale** | Fixed to `₹` and `en-IN` number formatting; no live FX conversion or multi-currency backend. |
| Charts & Typography | **External CDN** | Chart.js `4.4.1` (`cdnjs`) and `Inter` (`Google Fonts`) require internet; offline mode falls back to system fonts and shows `"Charts require internet to load Chart.js"`. |

## Run Locally

### Option 1: Open directly
Double-click `index.html` (or open it in any modern browser). Because all scripts are ordered classic `<script src="./js/...">` files with relative paths, everything works over `file://` as well as HTTP.

### Option 2: Local static server
```bash
cd Broke-But-Organized
python3 -m http.server 8000
```
Then visit `http://localhost:8000`.

## Where to Edit Config & Data

- **Default categories, `localStorage` keys, and pie chart palette**: edit `DEFAULT_CATEGORIES`, `STORAGE_KEYS`, and `PIE_COLORS` at the top of `js/state.js`.
- **Currency symbol or locale formatting**: edit `formatINR` and date formatters in `js/state.js`.
- **Theme colors (Light `#ffffff` / Dark `#000000`) and card spacing**: edit the CSS custom properties in `:root` and `[data-theme="dark"]` at the top of `css/styles.css`.
- **Sample/seed data**: none is shipped—the app starts empty until you add entries (custom defaults can be seeded in `loadSavedState()` inside `js/state.js`).
