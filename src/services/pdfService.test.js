import test from 'node:test'
import assert from 'node:assert/strict'
import { createBillPdfBlob, shareBillPdf } from './pdfService.js'

const settings = {
  shopName: 'North Street Store',
  shopAddress: '12 North Street',
  shopMobile: '9876543210',
}

function makeBill(productCount) {
  const products = Array.from({ length: productCount }, (_, index) => ({
    id: `product-${index}`,
    name: `Product ${index + 1}`,
    quantity: 1,
    price: 1000,
  }))
  const subtotal = products.length * 1000
  return {
    invoiceNumber: 'BILL-2026-0001',
    createdAt: '2026-12-04T10:00:00.000Z',
    customer: { name: 'Jamie Customer', mobile: '1234567890', address: '' },
    products,
    subtotal,
    discount: 0,
    grandTotal: subtotal,
  }
}

async function getPdfText(bill) {
  const blob = await createBillPdfBlob(bill, settings)
  return Buffer.from(await blob.arrayBuffer()).toString('latin1')
}

test('short bills produce one A4 portrait page with both labelled copies', async () => {
  const pdf = await getPdfText(makeBill(1))
  assert.match(pdf, /\/MediaBox \[0 0 595\.279\d+ 841\.889\d+\]/)
  assert.match(pdf, /OWNER COPY/)
  assert.match(pdf, /CUSTOMER COPY/)
  assert.match(pdf, /INR 1,000\.00/)
  assert.doesNotMatch(pdf, /\u00b9/)
  assert.equal((pdf.match(/\/MediaBox \[0 0 595\.279/g) || []).length, 1)
})

test('one, three, four, and five product bills fit on one A4 portrait page', async () => {
  for (const productCount of [1, 3, 4, 5]) {
    const pdf = await getPdfText(makeBill(productCount))
    assert.equal((pdf.match(/\/MediaBox \[0 0 595\.279/g) || []).length, 1)
    assert.match(pdf, /CUSTOMER COPY/)
    assert.match(pdf, /OWNER COPY/)
  }
})

test('longer bills put the two copies on separate A4 portrait pages', async () => {
  const pdf = await getPdfText(makeBill(12))
  assert.match(pdf, /OWNER COPY/)
  assert.match(pdf, /CUSTOMER COPY/)
  assert.equal((pdf.match(/\/MediaBox \[0 0 595\.279/g) || []).length, 2)
})

test('very long bills paginate customer and owner copies independently', async () => {
  const bill = makeBill(120)
  bill.products.forEach((product, index) => {
    product.name = `Long product name ${index + 1} with wrapping text and additional descriptive details`
  })
  const pdf = await getPdfText(bill)
  const pageCount = (pdf.match(/\/MediaBox \[0 0 595\.279/g) || []).length
  assert.ok(pageCount >= 4)
  assert.equal(pageCount % 2, 0)
  assert.match(pdf, /OWNER COPY/)
  assert.match(pdf, /CUSTOMER COPY/)
})

test('unsupported file sharing downloads the PDF and opens WhatsApp with a manual-attachment message', async (context) => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const originalDocument = globalThis.document
  const originalWindow = globalThis.window
  const originalUrl = globalThis.URL
  let downloadedFile
  let openedUrl

  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} })
  globalThis.URL = {
    createObjectURL: () => 'blob:bill-pdf',
    revokeObjectURL: () => {},
  }
  globalThis.document = {
    createElement: () => ({
      click: () => { downloadedFile = anchor.download },
      href: '',
      download: '',
    }),
  }
  const anchor = globalThis.document.createElement()
  globalThis.document.createElement = () => anchor
  globalThis.window = {
    open: (url) => { openedUrl = url },
    setTimeout: (callback) => callback(),
  }

  context.after(() => {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
    else delete globalThis.navigator
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    globalThis.URL = originalUrl
  })

  const result = await shareBillPdf(makeBill(1), settings)
  assert.equal(result, 'fallback')
  assert.equal(downloadedFile, 'BILL-2026-0001.pdf')
  assert.match(openedUrl, /^https:\/\/wa\.me\/\?text=/)
  assert.match(decodeURIComponent(openedUrl), /attach it to this WhatsApp conversation/)
})
