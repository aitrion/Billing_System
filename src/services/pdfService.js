import { jsPDF } from 'jspdf'
import { formatCurrency } from '../utils/formatCurrency'

function safeText(value, fallback = '') {
  return String(value ?? fallback).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
}

function drawHeader(doc, bill, settings, copyLabel, startY = 8) {
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(safeText(settings.shopName, 'My Shop'), 12, startY + 10)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(safeText(settings.shopAddress), 12, startY + 15)
  doc.text(`Mobile: ${safeText(settings.shopMobile)}`, 12, startY + 19)
  if (settings.shopEmail) doc.text(`Email: ${safeText(settings.shopEmail)}`, 12, startY + 23)
  if (settings.gstNumber) doc.text(`GST: ${safeText(settings.gstNumber)}`, 12, startY + 27)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text(safeText(copyLabel), pageWidth - 12, startY + 5, { align: 'right' })
  doc.setFontSize(11)
  doc.text(safeText(bill.invoiceNumber), pageWidth - 12, startY + 12, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(safeText(bill.createdAt), pageWidth - 12, startY + 17, { align: 'right' })

  doc.line(12, startY + 31, pageWidth - 12, startY + 31)
  doc.text(`Customer: ${safeText(bill.customer.name)}`, 12, startY + 37)
  doc.text(`Mobile: ${safeText(bill.customer.mobile)}`, 12, startY + 42)
  if (bill.customer.address) {
    const addressLines = doc.splitTextToSize(`Address: ${safeText(bill.customer.address)}`, pageWidth - 24)
    doc.text(addressLines, 12, startY + 47)
  }

  return startY + (bill.customer.address ? 54 : 50)
}

function drawTableHeader(doc, y) {
  const pageWidth = doc.internal.pageSize.getWidth()
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('Product', 12, y)
  doc.text('Qty', pageWidth * 0.58, y, { align: 'right' })
  doc.text('Unit Price', pageWidth * 0.77, y, { align: 'right' })
  doc.text('Total', pageWidth - 12, y, { align: 'right' })
  doc.line(12, y + 2, pageWidth - 12, y + 2)
  doc.setFont('helvetica', 'normal')
  return y + 7
}

function drawSummary(doc, bill, y) {
  const pageWidth = doc.internal.pageSize.getWidth()
  doc.line(12, y + 1, pageWidth - 12, y + 1)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Subtotal: ${formatCurrency(bill.subtotal)}`, pageWidth - 12, y, { align: 'right' })
  y += 5
  doc.text(`Discount: ${formatCurrency(bill.discount)}`, pageWidth - 12, y, { align: 'right' })
  y += 5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(`Grand Total: ${formatCurrency(bill.grandTotal)}`, pageWidth - 12, y, { align: 'right' })
}

function getEstimatedLandscapeHeight(doc, bill) {
  const pageWidth = doc.internal.pageSize.getWidth()
  let height = 58

  bill.products.forEach((product) => {
    const nameLines = doc.splitTextToSize(safeText(product.name), pageWidth * 0.42)
    height += Math.max(5, nameLines.length * 4 + 2)
  })

  return height + 16
}

function drawLandscapeCopy(doc, bill, settings, copyLabel, startY) {
  const pageWidth = doc.internal.pageSize.getWidth()
  let y = drawHeader(doc, bill, settings, copyLabel, startY)
  y = drawTableHeader(doc, y)

  bill.products.forEach((product) => {
    const total = Number(product.quantity) * Number(product.price)
    const nameLines = doc.splitTextToSize(safeText(product.name), pageWidth * 0.42)
    doc.setFontSize(8)
    doc.text(nameLines, 12, y)
    doc.text(safeText(product.quantity), pageWidth * 0.58, y, { align: 'right' })
    doc.text(formatCurrency(product.price), pageWidth * 0.77, y, { align: 'right' })
    doc.text(formatCurrency(total), pageWidth - 12, y, { align: 'right' })
    y += Math.max(5, nameLines.length * 4 + 2)
  })

  drawSummary(doc, bill, y)
}

function drawPortraitCopy(doc, bill, settings, copyLabel) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  let y = drawHeader(doc, bill, settings, copyLabel, 8)
  y = drawTableHeader(doc, y)

  for (let index = 0; index < bill.products.length; index += 1) {
    const product = bill.products[index]
    const nameLines = doc.splitTextToSize(safeText(product.name), pageWidth * 0.42)
    const rowHeight = Math.max(6, nameLines.length * 4 + 3)

    if (y + rowHeight > pageHeight - 35) {
      doc.addPage('a4', 'portrait')
      y = drawHeader(doc, bill, settings, `${copyLabel} - CONTINUED`, 8)
      y = drawTableHeader(doc, y)
    }

    const total = Number(product.quantity) * Number(product.price)
    doc.setFontSize(8)
    doc.text(nameLines, 12, y)
    doc.text(safeText(product.quantity), pageWidth * 0.58, y, { align: 'right' })
    doc.text(formatCurrency(product.price), pageWidth * 0.77, y, { align: 'right' })
    doc.text(formatCurrency(total), pageWidth - 12, y, { align: 'right' })
    y += rowHeight
  }

  if (y + 18 > pageHeight) {
    doc.addPage('a4', 'portrait')
    y = drawHeader(doc, bill, settings, `${copyLabel} - SUMMARY`, 8)
  }

  drawSummary(doc, bill, y)
}

export function downloadBillPdf(bill, settings) {
  const probe = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const estimatedHeight = getEstimatedLandscapeHeight(probe, bill)
  const normalBill = estimatedHeight <= 95

  if (normalBill) {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    drawLandscapeCopy(doc, bill, settings, 'CUSTOMER COPY', 2)
    doc.setLineDashPattern([2, 2], 0)
    doc.line(0, 105, 297, 105)
    doc.setLineDashPattern([], 0)
    drawLandscapeCopy(doc, bill, settings, 'SHOPKEEPER COPY', 107)
    doc.save(`${bill.invoiceNumber}.pdf`)
    return
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  drawPortraitCopy(doc, bill, settings, 'CUSTOMER COPY')
  doc.addPage('a4', 'portrait')
  drawPortraitCopy(doc, bill, settings, 'SHOPKEEPER COPY')
  doc.save(`${bill.invoiceNumber}.pdf`)
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character])
}

export function printBill(bill, settings = {}) {
  const preview = window.open('', '_blank', 'width=900,height=700')
  if (!preview) return

  const copyMarkup = (copyLabel) => `
    <section class="copy">
      <div class="copy-label">${escapeHtml(copyLabel)}</div>
      <header>
        <div>
          <h1>${escapeHtml(settings.shopName || 'My Shop')}</h1>
          <p>${escapeHtml(settings.shopAddress || '')}</p>
          <p>${escapeHtml(settings.shopMobile || '')}</p>
          ${settings.shopEmail ? `<p>${escapeHtml(settings.shopEmail)}</p>` : ''}
          ${settings.gstNumber ? `<p>GST: ${escapeHtml(settings.gstNumber)}</p>` : ''}
        </div>
        <div class="invoice-meta"><strong>${escapeHtml(bill.invoiceNumber)}</strong><span>${escapeHtml(bill.createdAt)}</span></div>
      </header>
      <div class="customer">
        <div><b>Customer</b><span>${escapeHtml(bill.customer.name)}</span></div>
        <div><b>Mobile</b><span>${escapeHtml(bill.customer.mobile)}</span></div>
        <div><b>Address</b><span>${escapeHtml(bill.customer.address || '-')}</span></div>
      </div>
      <table>
        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
        <tbody>${bill.products.map((product) => `
          <tr><td>${escapeHtml(product.name)}</td><td>${escapeHtml(product.quantity)}</td><td>${escapeHtml(formatCurrency(product.price))}</td><td>${escapeHtml(formatCurrency(Number(product.quantity) * Number(product.price)))}</td></tr>
        `).join('')}</tbody>
      </table>
      <div class="totals">
        <div><span>Subtotal</span><strong>${escapeHtml(formatCurrency(bill.subtotal))}</strong></div>
        <div><span>Discount</span><strong>${escapeHtml(formatCurrency(bill.discount))}</strong></div>
        <div class="grand"><span>Grand Total</span><strong>${escapeHtml(formatCurrency(bill.grandTotal))}</strong></div>
      </div>
    </section>`

  const landscape = getEstimatedLandscapeHeight(new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), bill) <= 95
  const html = `<!doctype html><html><head><title>${escapeHtml(bill.invoiceNumber)}</title><style>
    @page { size: ${landscape ? 'A4 landscape' : 'A4 portrait'}; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #172033; font-family: Arial, sans-serif; }
    .print-layout { display: flex; flex-direction: column; }
    ${landscape
      ? '.copy { height: 97mm; padding: 4mm 6mm; overflow: hidden; }.copy:first-child { border-bottom: 1px dashed #777; }'
      : '.copy { min-height: 281mm; padding: 8mm 10mm; page-break-after: always; }.copy:last-child { page-break-after: auto; }'}
    .copy { position: relative; }
    .copy-label { position: absolute; right: 6mm; top: 3mm; font-size: 11px; font-weight: bold; }
    header { display: flex; justify-content: space-between; border-bottom: 2px solid #172033; padding-bottom: 3mm; }
    h1 { margin: 0 0 1mm; font-size: 16px; } header p { margin: .5mm 0; font-size: 9px; }
    .invoice-meta { display: grid; text-align: right; font-size: 10px; }
    .customer { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin: 4mm 0; }
    .customer div { display: grid; font-size: 9px; }.customer b { margin-bottom: 1mm; }
    table { width: 100%; border-collapse: collapse; font-size: 9px; table-layout: fixed; }
    th, td { border-bottom: 1px solid #dfe4ec; padding: 2mm 1.5mm; text-align: right; overflow-wrap: anywhere; }
    th:first-child, td:first-child { width: 46%; text-align: left; } th { background: #f5f7fb; }
    .totals { width: 55mm; margin: 4mm 0 0 auto; font-size: 10px; }
    .totals div { display: flex; justify-content: space-between; padding: 1.5mm 0; }
    .totals .grand { border-top: 2px solid #172033; font-size: 12px; }
  </style></head><body><main class="print-layout">${copyMarkup('CUSTOMER COPY')}${copyMarkup('SHOPKEEPER COPY')}</main><script>window.onload=()=>window.print();<\/script></body></html>`

  preview.document.open()
  preview.document.write(html)
  preview.document.close()
}
