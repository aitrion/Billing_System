# Billing Management System

A frontend-only React billing application for generating invoices, maintaining local billing history, configuring shop details, printing, and exporting PDFs.

## Planned Structure

- `src/components/common` — reusable UI controls and overlays
- `src/components/layout` — application shell and navigation
- `src/components/billing` — customer, product, summary, preview, and action components
- `src/pages` — dashboard, new bill, history, and settings screens
- `src/hooks` — reusable state and data workflows
- `src/services` — LocalStorage and PDF responsibilities
- `src/utils` — validation, calculations, invoice numbering, and formatting
- `src/styles` — global, dashboard, billing, and print styles
- `src/assets` — static images and bundled visual assets

## Run

```bash
npm install
npm run dev
```
