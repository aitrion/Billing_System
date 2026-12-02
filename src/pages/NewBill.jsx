import { Download, Eye, Plus, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import BillPreview from '../components/billing/BillPreview'
import Modal from '../components/common/Modal'
import { useBilling } from '../hooks/useBilling'
import { downloadBillPdf, printBill } from '../services/pdfService'
import { getBills, getSettings, saveBill } from '../services/storageService'
import { formatCurrency } from '../utils/formatCurrency'
import { generateInvoiceNumber } from '../utils/invoiceGenerator'
import { validateCustomer, validateProducts } from '../utils/validators'

export default function NewBill() {
  const billing = useBilling([{ id: crypto.randomUUID?.() || `${Date.now()}`, name: '', quantity: 1, price: 0 }])
  const [customer, setCustomer] = useState({ name: '', mobile: '', address: '' })
  const [errors, setErrors] = useState({})
  const [generatedBill, setGeneratedBill] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const settings = getSettings()

  const updateCustomer = (event) => {
    setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const generateBill = () => {
    const customerErrors = validateCustomer(customer)
    const productErrors = validateProducts(billing.products)
    const nextErrors = { ...customerErrors, ...productErrors }
    if (billing.discount > billing.totals.subtotal) nextErrors.discount = 'Discount cannot exceed subtotal.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const bill = {
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      invoiceNumber: generateInvoiceNumber(getBills()),
      createdAt: new Date().toLocaleString('en-IN'),
      customer: { ...customer },
      products: billing.products.map((product) => ({ ...product, quantity: Number(product.quantity), price: Number(product.price) })),
      subtotal: billing.totals.subtotal,
      discount: billing.totals.discount,
      grandTotal: billing.totals.grandTotal,
    }
    saveBill(bill)
    setGeneratedBill(bill)
    setPreviewOpen(true)
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Create invoice</p><h1>New Bill</h1></div></header>
      <div className="billing-grid">
        <div className="billing-main">
          <section className="card">
            <div className="card-header"><div><p className="eyebrow">Step 1</p><h2>Customer Details</h2></div></div>
            <div className="form-grid">
              <label className="field"><span>Customer Name <b>*</b></span><input name="name" value={customer.name} onChange={updateCustomer} placeholder="Enter customer name" />{errors.name && <span className="field-error">{errors.name}</span>}</label>
              <label className="field"><span>Mobile Number <b>*</b></span><input name="mobile" value={customer.mobile} onChange={updateCustomer} placeholder="Enter mobile number" />{errors.mobile && <span className="field-error">{errors.mobile}</span>}</label>
              <label className="field full-width"><span>Address</span><textarea name="address" value={customer.address} onChange={updateCustomer} placeholder="Enter address (optional)" /></label>
            </div>
          </section>

          <section className="card">
            <div className="card-header"><div><p className="eyebrow">Step 2</p><h2>Products</h2></div><button type="button" className="button button-secondary" onClick={billing.addProduct}><Plus size={18} /> Add Product</button></div>
            {errors.products && <div className="error-banner">{errors.products}</div>}
            <div className="product-list">
              {billing.products.map((product, index) => (
                <div className="product-row" key={product.id}>
                  <label className="field"><span>{index === 0 && 'Product Name'} <b>*</b></span><input value={product.name} onChange={(event) => billing.updateProduct(product.id, 'name', event.target.value)} placeholder="Product name" />{errors[`name-${product.id}`] && <span className="field-error">{errors[`name-${product.id}`]}</span>}</label>
                  <label className="field"><span>{index === 0 && 'Quantity'}</span><input type="number" min="0" step="0.01" value={product.quantity} onChange={(event) => billing.updateProduct(product.id, 'quantity', Math.max(0, Number(event.target.value)))} />{errors[`quantity-${product.id}`] && <span className="field-error">{errors[`quantity-${product.id}`]}</span>}</label>
                  <label className="field"><span>{index === 0 && 'Price / Unit'}</span><input type="number" min="0" step="0.01" value={product.price} onChange={(event) => billing.updateProduct(product.id, 'price', Math.max(0, Number(event.target.value)))} />{errors[`price-${product.id}`] && <span className="field-error">{errors[`price-${product.id}`]}</span>}</label>
                  <div className="product-total"><span>{index === 0 && 'Total'}</span><strong>{formatCurrency(product.quantity * product.price)}</strong></div>
                  <button type="button" className="icon-button danger remove-product" disabled={billing.products.length === 1} onClick={() => billing.removeProduct(product.id)} aria-label="Remove product"><Trash2 size={17} /></button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="summary-card card">
          <p className="eyebrow">Bill summary</p><h2>Payment Details</h2>
          <dl>
            <div><dt>Products</dt><dd>{billing.products.length}</dd></div>
            <div><dt>Total Quantity</dt><dd>{billing.totals.totalQuantity}</dd></div>
            <div><dt>Subtotal</dt><dd>{formatCurrency(billing.totals.subtotal)}</dd></div>
          </dl>
          <label className="field discount-field"><span>Discount (₹)</span><input type="number" min="0" max={billing.totals.subtotal} step="0.01" value={billing.discount} onChange={(event) => billing.setDiscount(Math.max(0, Math.min(Number(event.target.value), billing.totals.subtotal)))} />{errors.discount && <span className="field-error">{errors.discount}</span>}</label>
          <div className="payable"><span>Grand Total</span><strong>{formatCurrency(billing.totals.grandTotal)}</strong></div>
          <button type="button" className="button button-primary generate-button" onClick={generateBill}>Generate Bill</button>
        </aside>
      </div>

      {generatedBill && <div className="bill-actions no-print"><button className="button button-secondary" onClick={() => setPreviewOpen(true)}><Eye size={18} /> Preview Bill</button><button className="button button-secondary" onClick={() => downloadBillPdf(generatedBill, settings)}><Download size={18} /> Download PDF</button><button className="button button-secondary" onClick={() => printBill(generatedBill, settings)}><Printer size={18} /> Print Bill</button></div>}
      <Modal open={previewOpen} title="Generated Bill Preview" onClose={() => setPreviewOpen(false)}><BillPreview bill={generatedBill} settings={settings} /></Modal>
    </div>
  )
}
