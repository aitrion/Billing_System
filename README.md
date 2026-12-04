# Billing Management System

A frontend-only React and Vite application for generating customer bills, storing billing history locally, configuring shop information, previewing invoices, downloading PDFs, and printing copies.

## Features

- Responsive dashboard with bill count, live today's sales, and recent-bill actions
- Customer details and product entry forms
- Automatic product and bill calculations
- Editable discount with subtotal validation
- Unique invoice-number generation
- LocalStorage billing history and shop settings
- Bill preview, A4 portrait PDF download, browser printing, and WhatsApp sharing
- Owner and customer copies with content-aware bill pagination
- Billing history search, date filtering, sorting, editing, sharing, and deletion
- Mobile, tablet, laptop, and desktop layouts

## Project Structure

```text
src/
├── assets/
├── components/
│   ├── billing/
│   │   └── BillPreview.jsx
│   ├── common/
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   └── Modal.jsx
│   └── layout/
│       ├── DashboardLayout.jsx
│       └── Sidebar.jsx
├── hooks/
│   └── useBilling.js
├── pages/
│   ├── BillingHistory.jsx
│   ├── Dashboard.jsx
│   ├── NewBill.jsx
│   └── Settings.jsx
├── services/
│   ├── pdfService.js
│   └── storageService.js
├── styles/
│   ├── billing.css
│   ├── dashboard.css
│   ├── global.css
│   └── print.css
├── utils/
│   ├── calculations.js
│   ├── formatCurrency.js
│   ├── invoiceGenerator.js
│   └── validators.js
├── App.jsx
└── main.jsx
```

## Run Locally

```powershell
cd "e:\workarea\Aitrion\Billing_System"
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173/`.

## Build

```powershell
npm.cmd run build
npm.cmd run preview
npm.cmd test
```
