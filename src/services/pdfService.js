import { jsPDF } from 'jspdf'
import { formatBillDate } from '../utils/dateUtils.js'
import { formatCurrency } from '../utils/formatCurrency.js'

const PAGE_MARGIN = 12
const LINE_HEIGHT = 4.5
const SUMMARY_HEIGHT = 22

function safeText(value, fallback = '') {
  return String(value ?? fallback).replace(/\r\n/g, '\n').replace(/[^\x20-\x7E\u00A0-\u00FF\n]/g, '')
}

function assertFinalizableBill(bill) {
  if (!bill || !Array.isArray(bill.products)) {
    throw new Error('Quantity cannot be zero. Please enter a valid quantity.')
  }
  const invalidProduct = bill.products.find((product) => {
    const quantity = Number(product.quantity)
    return !Number.isFinite(quantity) || quantity <= 0
  })
  if (invalidProduct) {
    throw new Error('Quantity cannot be zero. Please enter a valid quantity.')
  }
}

function formatPdfCurrency(value) {
  return formatCurrency(value).replace(/^₹\s?/, 'INR ')
}

function getShopDetails(bill, settings = {}) {
  return bill.shopDetails || settings
}

function buildCopyPlan(doc, bill, settings) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const contentWidth = pageWidth - PAGE_MARGIN * 2
  const businessWidth = contentWidth * 0.53
  const metaWidth = contentWidth * 0.4
  const productWidth = contentWidth * 0.47
  const shop = getShopDetails(bill, settings)
  const shopLines = doc.splitTextToSize(safeText(shop.shopName, 'My Shop'), businessWidth)
  const addressLines = shop.shopAddress ? doc.splitTextToSize(safeText(shop.shopAddress), businessWidth) : []
  const businessLines = [
    ...addressLines,
    `Mobile: ${safeText(shop.shopMobile)}`,
    ...(shop.shopEmail ? [`Email: ${safeText(shop.shopEmail)}`] : []),
    ...(shop.gstNumber ? [`GST: ${safeText(shop.gstNumber)}`] : []),
  ].flatMap((line) => doc.splitTextToSize(line, businessWidth))
  const metaLines = [
    safeText(bill.invoiceNumber),
    safeText(formatBillDate(bill.createdAt)),
  ].flatMap((line) => doc.splitTextToSize(line, metaWidth))
  const customerLines = [
    `Customer: ${safeText(bill.customer.name)}`,
    `Mobile: ${safeText(bill.customer.mobile)}`,
    ...(bill.customer.address ? [`Address: ${safeText(bill.customer.address)}`] : []),
  ].flatMap((line) => doc.splitTextToSize(line, contentWidth))
  const products = bill.products.map((product) => {
    const nameLines = doc.splitTextToSize(safeText(product.name), productWidth - 8)
    return {
      product,
      nameLines,
      height: Math.max(7, nameLines.length * LINE_HEIGHT + 2),
    }
  })

  const businessHeight = Math.max(shopLines.length * 5, businessLines.length * LINE_HEIGHT, metaLines.length * LINE_HEIGHT)
  const headerHeight = 17 + businessHeight + 8 + customerLines.length * LINE_HEIGHT + 6 + 9
  const productHeight = products.reduce((sum, item) => sum + item.height, 0)

  return {
    pageWidth,
    contentWidth,
    productWidth,
    shopLines,
    businessLines,
    metaLines,
    customerLines,
    products,
    headerHeight,
    height: headerHeight + productHeight + SUMMARY_HEIGHT + 2,
  }
}

function drawCopyHeader(doc, bill, plan, copyLabel, startY, logoDataUrl) {
  const right = plan.pageWidth - PAGE_MARGIN
  let y = startY + 5

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(safeText(copyLabel), right, y, { align: 'right' })

  y += 7
  if (logoDataUrl) {
    try {
      const type = logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG'
      doc.addImage(logoDataUrl, type, PAGE_MARGIN, y - 2, 18, 14, undefined, 'FAST')
    } catch {}
  }
  const businessX = logoDataUrl ? PAGE_MARGIN + 20 : PAGE_MARGIN
  doc.setFontSize(13)
  doc.text(plan.shopLines, businessX, y)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  if (plan.metaLines.length) {
    doc.text(plan.metaLines, right, y, { align: 'right' })
  }

  y += Math.max(plan.shopLines.length * 5, plan.metaLines.length * LINE_HEIGHT)
  if (plan.businessLines.length) {
    doc.text(plan.businessLines, businessX, y)
    y += plan.businessLines.length * LINE_HEIGHT
  }

  y += 2
  doc.setDrawColor(85, 95, 112)
  doc.line(PAGE_MARGIN, y, right, y)
  y += 5
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(plan.customerLines, PAGE_MARGIN, y)
  y += plan.customerLines.length * LINE_HEIGHT + 3

  doc.setFillColor(245, 247, 251)
  doc.rect(PAGE_MARGIN, y, plan.contentWidth, 7, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('Product', PAGE_MARGIN + 2, y + 4.8)
  doc.text('Qty', PAGE_MARGIN + plan.contentWidth * 0.65, y + 4.8, { align: 'right' })
  doc.text('Unit Price', PAGE_MARGIN + plan.contentWidth * 0.83, y + 4.8, { align: 'right' })
  doc.text('Total', right - 2, y + 4.8, { align: 'right' })
  doc.setDrawColor(190, 198, 210)
  doc.line(PAGE_MARGIN, y + 7, right, y + 7)
  doc.setFont('helvetica', 'normal')
  return y + 9
}

function drawProductRow(doc, item, y, plan, showAmounts) {
  const right = plan.pageWidth - PAGE_MARGIN
  const nameX = PAGE_MARGIN + 2
  const qtyX = PAGE_MARGIN + plan.contentWidth * 0.65
  const priceX = PAGE_MARGIN + plan.contentWidth * 0.83
  const totalX = right - 2
  const lines = item.nameLines.length ? item.nameLines : ['']

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(lines, nameX, y + 4)
  if (showAmounts) {
    const total = Number(item.product.quantity) * Number(item.product.price)
    doc.text(safeText(item.product.quantity), qtyX, y + 4, { align: 'right' })
    doc.text(formatPdfCurrency(item.product.price), priceX, y + 4, { align: 'right' })
    doc.text(formatPdfCurrency(total), totalX, y + 4, { align: 'right' })
  }
  const rowHeight = Math.max(7, lines.length * LINE_HEIGHT + 2)
  doc.setDrawColor(225, 229, 236)
  doc.line(PAGE_MARGIN, y + rowHeight, right, y + rowHeight)
  return rowHeight
}

function drawSummary(doc, bill, y, plan) {
  const right = plan.pageWidth - PAGE_MARGIN
  const rows = [
    ['Subtotal', bill.subtotal, false],
    ['Discount', bill.discount, false],
    ['Grand Total', bill.grandTotal, true],
  ]

  y += 8
  rows.forEach(([label, amount, isGrand]) => {
    doc.setFont('helvetica', isGrand ? 'bold' : 'normal')
    doc.setFontSize(isGrand ? 10 : 8)
    if (isGrand) {
      doc.setDrawColor(23, 32, 51)
      doc.line(right - 60, y - 4, right, y - 4)
    }
    doc.text(label, right - 58, y)
    doc.text(formatPdfCurrency(amount), right, y, { align: 'right' })
    y += isGrand ? 6 : 5
  })
}

function drawCopy(doc, bill, plan, copyLabel, startY) {
  const pageHeight = doc.internal.pageSize.getHeight()
  const bottom = pageHeight - PAGE_MARGIN
  const products = plan.products.map((item) => ({ ...item, nameLines: [...item.nameLines] }))
  let y = drawCopyHeader(doc, bill, plan, copyLabel, startY, plan.logoDataUrl)
  let index = 0
  let pageHasRows = false
  let pageCount = 1

  while (index < products.length) {
    const item = products[index]
    const isLast = index === products.length - 1
    const rowHeight = item.height
    const reservedHeight = isLast ? SUMMARY_HEIGHT : 4

    if (y + rowHeight + reservedHeight > bottom && pageHasRows) {
      doc.addPage('a4', 'portrait')
      y = drawCopyHeader(doc, bill, plan, `${copyLabel} - CONTINUED`, PAGE_MARGIN)
      pageHasRows = false
      pageCount += 1
    }

    if (rowHeight > bottom - y - reservedHeight) {
      const lineCapacity = Math.max(1, Math.floor((bottom - y - 2) / LINE_HEIGHT))
      const lines = item.nameLines.length ? item.nameLines : ['']
      const remainingLines = lines.slice(lineCapacity)
      const firstPart = { ...item, nameLines: lines.slice(0, lineCapacity) }
      if (firstPart.nameLines.length) {
        y += drawProductRow(doc, firstPart, y, plan, true)
        item.nameLines = remainingLines
        if (remainingLines.length) {
          doc.addPage('a4', 'portrait')
          y = drawCopyHeader(doc, bill, plan, `${copyLabel} - CONTINUED`, PAGE_MARGIN)
          item.height = Math.max(7, remainingLines.length * LINE_HEIGHT + 2)
          pageHasRows = false
          pageCount += 1
          continue
        }
      }
      pageHasRows = true
      index += 1
      continue
    }

    y += drawProductRow(doc, item, y, plan, true)
    pageHasRows = true
    index += 1
  }

  if (y + SUMMARY_HEIGHT > bottom) {
    doc.addPage('a4', 'portrait')
    y = drawCopyHeader(doc, bill, plan, `${copyLabel} - SUMMARY`, PAGE_MARGIN)
    pageCount += 1
  }
  drawSummary(doc, bill, y, plan)
  return pageCount
}

async function loadLogoDataUrl(url) {
  if (!url || typeof fetch === 'undefined') return null
  try {
    const response = await fetch(url)
    if (!response.ok) return null
    const blob = await response.blob()
    if (!/^image\/(png|jpeg|jpg)$/i.test(blob.type)) return null
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function drawShortCopy(doc, bill, plan, copyLabel, startY, logoDataUrl) {
  let y = drawCopyHeader(doc, bill, plan, copyLabel, startY, logoDataUrl)
  const bottom = startY + plan.sectionHeight
  for (const item of plan.products) {
    if (y + item.height + SUMMARY_HEIGHT > bottom) {
      return false
    }
    y += drawProductRow(doc, item, y, plan, true)
  }
  if (y + SUMMARY_HEIGHT <= bottom) {
    drawSummary(doc, bill, y, plan)
    return true
  }
  return false
}

async function createBillDocument(bill, settings) {
  assertFinalizableBill(bill)
  const shop = getShopDetails(bill, settings)
  const logoDataUrl = await loadLogoDataUrl(shop.shopLogo)

  const portrait = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const portraitPlan = buildCopyPlan(portrait, bill, shop)
  portraitPlan.logoDataUrl = logoDataUrl
  portraitPlan.sectionHeight = portrait.internal.pageSize.getHeight() / 2

  if (portraitPlan.height <= portraitPlan.sectionHeight) {
    const firstY = 0
    const secondY = portraitPlan.sectionHeight

    const customerFits = drawShortCopy(portrait, bill, portraitPlan, 'CUSTOMER COPY', firstY, logoDataUrl)
    const ownerFits = drawShortCopy(portrait, bill, portraitPlan, 'OWNER COPY', secondY, logoDataUrl)
    if (customerFits && ownerFits) {
    portrait.setDrawColor(140, 148, 160)
    portrait.setLineDashPattern([2, 2], 0)
      portrait.line(PAGE_MARGIN, portraitPlan.sectionHeight, portraitPlan.pageWidth - PAGE_MARGIN, portraitPlan.sectionHeight)
    portrait.setLineDashPattern([], 0)
      return portrait
    }
  }

  drawCopy(portrait, bill, portraitPlan, 'CUSTOMER COPY', PAGE_MARGIN)
  portrait.addPage('a4', 'portrait')
  drawCopy(portrait, bill, portraitPlan, 'OWNER COPY', PAGE_MARGIN)
  return portrait
}

function filenameFor(bill) {
  return `${String(bill.invoiceNumber || 'bill').replace(/[^\w.-]/g, '_')}.pdf`
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character])
}

function estimatePrintHeight(doc, bill, settings) {
  return buildCopyPlan(doc, bill, getShopDetails(bill, settings)).height
}

function copyMarkup(bill, settings, copyLabel) {
  const shop = getShopDetails(bill, settings)
  return `
    <section class="copy">
      <div class="copy-label">${escapeHtml(copyLabel)}</div>
      <header>
        <div class="shop">
          ${shop.shopLogo ? `<img class="shop-logo" src="${escapeHtml(shop.shopLogo)}" alt="" onerror="this.style.display='none'">` : ''}
          <div class="shop-details">
            <h1>${escapeHtml(shop.shopName || 'My Shop')}</h1>
            ${shop.shopAddress ? `<p>${escapeHtml(shop.shopAddress)}</p>` : ''}
            <p>Mobile: ${escapeHtml(shop.shopMobile || '')}</p>
            ${shop.shopEmail ? `<p>Email: ${escapeHtml(shop.shopEmail)}</p>` : ''}
            ${shop.gstNumber ? `<p>GST: ${escapeHtml(shop.gstNumber)}</p>` : ''}
          </div>
        </div>
        <div class="invoice-meta"><strong>${escapeHtml(bill.invoiceNumber)}</strong><span>${escapeHtml(formatBillDate(bill.createdAt))}</span></div>
      </header>
      <div class="customer">Customer: ${escapeHtml(bill.customer.name)}<br>Mobile: ${escapeHtml(bill.customer.mobile)}${bill.customer.address ? `<br>Address: ${escapeHtml(bill.customer.address)}` : ''}</div>
      <table>
        <thead>
          <tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
          <tr class="table-gap" aria-hidden="true"><td colspan="4"></td></tr>
        </thead>
        <tbody>${bill.products.map((product) => `
          <tr><td>${escapeHtml(product.name)}</td><td>${escapeHtml(product.quantity)}</td><td>${escapeHtml(formatPdfCurrency(product.price))}</td><td>${escapeHtml(formatPdfCurrency(Number(product.quantity) * Number(product.price)))}</td></tr>
        `).join('')}</tbody>
      </table>
      <div class="totals">
        <div><span>Subtotal</span><strong>${escapeHtml(formatPdfCurrency(bill.subtotal))}</strong></div>
        <div><span>Discount${bill.discountType === 'percentage' ? ` (${bill.discountValue || 0}%)` : ''}</span><strong>${escapeHtml(formatPdfCurrency(bill.discount))}</strong></div>
        <div class="grand"><span>Grand Total</span><strong>${escapeHtml(formatPdfCurrency(bill.grandTotal))}</strong></div>
      </div>
    </section>`
}

export function downloadBillPdf(bill, settings = {}) {
  return createBillDocument(bill, settings).then((doc) => doc.save(filenameFor(bill)))
}

export function createBillPdfBlob(bill, settings = {}) {
  return createBillDocument(bill, settings).then((doc) => doc.output('blob'))
}

export function printBill(bill, settings = {}) {
  try {
    assertFinalizableBill(bill)
  } catch (error) {
    throw error
  }
  const preview = window.open('', '_blank', 'width=900,height=700')
  if (!preview) return false

  const probe = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const copyHeight = estimatePrintHeight(probe, bill, settings)
  const sectionHeight = probe.internal.pageSize.getHeight() / 2
  const separateCopies = copyHeight > sectionHeight
  const html = `<!doctype html><html><head><title>${escapeHtml(bill.invoiceNumber)}</title><style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    html, body { width: 210mm; margin: 0; }
    body { color: #172033; font-family: Helvetica, Arial, sans-serif; font-size: 8pt; line-height: 4.5mm; }
    ${separateCopies ? 'body { min-height: 297mm; }' : `body { height: ${sectionHeight * 2}mm; }`}
    .copy { display: flow-root; position: relative; width: 210mm; ${separateCopies ? 'padding: 12mm; break-inside: auto;' : `height: ${sectionHeight}mm; padding: 0 12mm; break-inside: avoid; page-break-inside: avoid;`} }
    ${separateCopies
      ? '.copy + .copy { break-before: page; page-break-before: always; }'
      : '.copy + .copy::before { position: absolute; top: 0; right: 12mm; left: 12mm; border-top: 1px dashed #7b8494; content: ""; }'}
    .copy-label { position: absolute; right: 12mm; top: ${separateCopies ? '14mm' : '2mm'}; font-size: 9pt; line-height: 4.5mm; font-weight: bold; }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 7%; margin-top: 9mm; border-bottom: 1px solid #172033; padding: 0 0 5mm; }
    .shop { display: flex; align-items: flex-start; gap: 2mm; width: 53%; min-width: 0; overflow-wrap: anywhere; }
    .shop-logo { flex: none; width: 18mm; height: 14mm; margin-top: 1mm; object-fit: contain; }
    .shop-details { min-width: 0; }
    .shop h1 { margin: 0; font-size: 13pt; line-height: 5mm; }
    .shop p { margin: 0; font-size: 8pt; line-height: 4.5mm; }
    .shop-details p:first-of-type { margin-top: 4mm; }
    .invoice-meta { display: grid; width: 40%; text-align: right; overflow-wrap: anywhere; font-size: 8pt; line-height: 4.5mm; }
    .customer { margin: 2mm 0 6mm; line-height: 4.5mm; overflow-wrap: anywhere; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8pt; }
    thead { display: table-header-group; }
    th, td { border-bottom: 1px solid #dfe4ec; padding: 1.25mm 0; text-align: right; vertical-align: middle; line-height: 4.5mm; overflow-wrap: anywhere; }
    th:first-child, td:first-child { width: 47%; padding-left: 2mm; text-align: left; }
    th:nth-child(2), td:nth-child(2) { width: 18%; padding-right: 0; }
    th:nth-child(3), td:nth-child(3) { width: 18%; padding-right: 0; }
    th:last-child, td:last-child { width: 17%; padding-right: 2mm; }
    th { height: 7mm; padding-top: 0; padding-bottom: 0; background: #f5f7fb; }
    .table-gap td { height: 2mm; padding: 0; border: 0; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    .totals { width: 60mm; margin: 5mm 0 0 auto; padding-left: 2mm; }
    .totals div { display: flex; justify-content: space-between; gap: 4mm; padding: 0; line-height: 5mm; }
    .totals .grand { margin-top: -1mm; border-top: 1px solid #172033; font-size: 10pt; font-weight: bold; line-height: 6mm; }
    @media print { .copy { orphans: 3; widows: 3; } }
  </style></head><body>${copyMarkup(bill, settings, 'CUSTOMER COPY')}${copyMarkup(bill, settings, 'OWNER COPY')}<script>window.onload=()=>window.print();<\/script></body></html>`

  preview.document.open()
  preview.document.write(html)
  preview.document.close()
  return true
}

export async function shareBillPdf(bill, settings = {}) {
  const blob = await createBillPdfBlob(bill, settings)
  const filename = filenameFor(bill)

  if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
    const file = new File([blob], filename, { type: 'application/pdf' })
    if (navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `Bill ${bill.invoiceNumber}`,
        text: `Bill ${bill.invoiceNumber}`,
      })
      return 'shared'
    }
  }

  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  const text = `Please find bill ${bill.invoiceNumber}. The PDF has been downloaded; attach it to this WhatsApp conversation.`
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  return 'fallback'
}
