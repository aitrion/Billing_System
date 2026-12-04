import { Download, Eye, MessageCircle, Plus, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import BillPreview from '../components/billing/BillPreview'
import Modal from '../components/common/Modal'
import { useBilling } from '../hooks/useBilling'
import { downloadBillPdf, printBill, shareBillPdf } from '../services/pdfService'
import { deleteBill, getBills, getSettings, saveBill } from '../services/storageService'
import { formatCurrency } from '../utils/formatCurrency'
import { generateInvoiceNumber } from '../utils/invoiceGenerator'
import { validateCustomer, validateProducts } from '../utils/validators'

const emptyCustomer = { name: '', mobile: '', address: '' }
const initialProduct = () => ({
  id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  name: '',
  quantity: 1,
  price: 0,
})

export default function NewBill() {
  const location = useLocation()
  const initialBill = location.state?.editBill || null
  const billing = useBilling(initialBill?.products?.length ? initialBill.products : [initialProduct()], initialBill?.discount || 0)
  const [customer, setCustomer] = useState({ ...emptyCustomer, ...initialBill?.customer })
  const [errors, setErrors] = useState({})
  const [generatedBill, setGeneratedBill] = useState(null)
  const [editingBill, setEditingBill] = useState(initialBill)
  const [isEditing, setIsEditing] = useState(Boolean(initialBill))
  const [previewOpen, setPreviewOpen] = useState(false)
  const [status, setStatus] = useState('')
  const [actionError, setActionError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const settings = getSettings()

  const updateCustomer = (event) => {
    const { name, value } = event.target
    setCustomer((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setStatus('')
    setActionError('')
  }

  const updateProductNumber = (productId, field, value) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      billing.updateProduct(productId, field, value)
      setErrors((current) => ({ ...current, [`${field}-${productId}`]: undefined }))
    }
  }

  const updateProductText = (productId, field, value) => {
    billing.updateProduct(productId, field, value)
    setErrors((current) => ({ ...current, [`${field}-${productId}`]: undefined }))
  }

  const normalizeProductNumber = (productId, field, value) => {
    if (value !== '' && Number.isFinite(Number(value))) {
      billing.updateProduct(productId, field, Number(value))
    }
  }

  const generateBill = () => {
    const customerErrors = validateCustomer(customer)
    const productErrors = validateProducts(billing.products)
    const nextErrors = { ...customerErrors, ...productErrors }
    if (billing.discount > billing.totals.subtotal) nextErrors.discount = 'Discount cannot exceed subtotal.'
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    const normalizedCustomer = {
      name: String(customer.name || '').trim(),
      mobile: String(customer.mobile || '').trim(),
      address: String(customer.address || '').trim(),
    }
    const bill = {
      ...(editingBill || {}),
      id: editingBill?.id || crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      invoiceNumber: editingBill?.invoiceNumber || generateInvoiceNumber(getBills()),
      createdAt: editingBill?.createdAt || new Date().toISOString(),
      shopDetails: editingBill?.shopDetails || settings,
      customer: normalizedCustomer,
      products: billing.products.map((product) => ({
        ...product,
        name: product.name.trim(),
        quantity: Number(product.quantity),
        price: Number(product.price),
      })),
      subtotal: billing.totals.subtotal,
      discount: billing.totals.discount,
      grandTotal: billing.totals.grandTotal,
    }

    try {
      saveBill(bill)
      setGeneratedBill(bill)
      setEditingBill(editingBill ? bill : null)
      setPreviewOpen(true)
      setStatus(editingBill ? 'Bill updated successfully.' : 'Bill generated successfully.')
      setActionError('')
    } catch (error) {
      setActionError(`Bill could not be saved: ${error.message}`)
    }
  }

  const removeGeneratedBill = () => {
    if (!generatedBill || isDeleting || !window.confirm(`Delete ${generatedBill.invoiceNumber}? This cannot be undone.`)) return

    setIsDeleting(true)
    try {
      deleteBill(generatedBill.id)
      setGeneratedBill(null)
      setEditingBill(null)
      setIsEditing(false)
      setPreviewOpen(false)
      setStatus('Bill deleted successfully.')
      setActionError('')
    } catch (error) {
      setActionError(`Bill could not be deleted: ${error.message}`)
    } finally {
      setIsDeleting(false)
    }
  }

  const download = () => {
    try {
      downloadBillPdf(generatedBill, settings)
      setStatus('PDF downloaded successfully.')
      setActionError('')
    } catch (error) {
      setActionError(`PDF could not be downloaded: ${error.message}`)
    }
  }

  const print = () => {
    try {
      if (!printBill(generatedBill, settings)) {
        setActionError('The print window was blocked. Allow pop-ups and try again.')
        return
      }
      setActionError('')
    } catch (error) {
      setActionError(`Bill could not be prepared for printing: ${error.message}`)
    }
  }

  const share = async () => {
    try {
      const result = await shareBillPdf(generatedBill, settings)
      setStatus(result === 'shared'
        ? 'The bill was shared using your device share sheet.'
        : 'PDF downloaded. Choose a WhatsApp conversation and attach the downloaded PDF.')
      setActionError('')
    } catch (error) {
      if (error.name === 'AbortError') return
      setActionError(`Bill could not be shared: ${error.message}`)
    }
  }

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">{isEditing ? 'Update invoice' : 'Create invoice'}</p><h1>{isEditing ? 'Edit Bill' : 'New Bill'}</h1></div></header>
      <div className="billing-grid">
        <div className="billing-main">
          <section className="card">
            <div className="card-header"><div><p className="eyebrow">Step 1</p><h2>Customer Details</h2></div></div>
            <div className="form-grid">
              <label className="field"><span>Customer Name <b>*</b></span><input name="name" value={customer.name} onChange={updateCustomer} placeholder="Enter customer name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'customer-name-error' : undefined} />{errors.name && <span id="customer-name-error" className="field-error">{errors.name}</span>}</label>
              <label className="field"><span>Mobile Number <b>*</b></span><input name="mobile" type="tel" inputMode="numeric" value={customer.mobile} onChange={updateCustomer} placeholder="10-digit mobile number" aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? 'customer-mobile-error' : undefined} />{errors.mobile && <span id="customer-mobile-error" className="field-error">{errors.mobile}</span>}</label>
              <label className="field full-width"><span>Address</span><textarea name="address" value={customer.address} onChange={updateCustomer} placeholder="Enter address (optional)" /></label>
            </div>
          </section>

          <section className="card">
            <div className="card-header"><div><p className="eyebrow">Step 2</p><h2>Products</h2></div><button type="button" className="button button-secondary" onClick={billing.addProduct}><Plus size={18} /> Add Product</button></div>
            {errors.products && <div className="error-banner" role="alert">{errors.products}</div>}
            <div className="product-list">
              {billing.products.map((product, index) => (
                <div className="product-row" key={product.id}>
                  <label className="field"><span>{index === 0 && 'Product Name'} <b>*</b></span><input value={product.name} onChange={(event) => updateProductText(product.id, 'name', event.target.value)} placeholder="Product name" aria-invalid={Boolean(errors[`name-${product.id}`])} />{errors[`name-${product.id}`] && <span className="field-error">{errors[`name-${product.id}`]}</span>}</label>
                  <label className="field"><span>{index === 0 && 'Quantity'}</span><input type="number" min="0" step="0.1" value={product.quantity ?? ''} onChange={(event) => updateProductNumber(product.id, 'quantity', event.target.value)} onBlur={(event) => normalizeProductNumber(product.id, 'quantity', event.target.value)} aria-invalid={Boolean(errors[`quantity-${product.id}`])} />{errors[`quantity-${product.id}`] && <span className="field-error">{errors[`quantity-${product.id}`]}</span>}</label>
                  <label className="field"><span>{index === 0 && 'Price / Unit'}</span><input type="number" min="0" step="0.1" value={product.price ?? ''} onChange={(event) => updateProductNumber(product.id, 'price', event.target.value)} onBlur={(event) => normalizeProductNumber(product.id, 'price', event.target.value)} aria-invalid={Boolean(errors[`price-${product.id}`])} />{errors[`price-${product.id}`] && <span className="field-error">{errors[`price-${product.id}`]}</span>}</label>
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
          <button type="button" className="button button-primary generate-button" onClick={generateBill}>{isEditing ? 'Save Changes' : 'Generate Bill'}</button>
        </aside>
      </div>

      {status && <p className="success-message" role="status">{status}</p>}
      {actionError && <p className="field-error" role="alert">{actionError}</p>}
      {generatedBill && <div className="bill-actions no-print">
        <button className="button button-secondary" onClick={() => setPreviewOpen(true)}><Eye size={18} /> Preview Bill</button>
        <button className="button button-secondary" onClick={() => { setEditingBill(generatedBill); setIsEditing(true); setStatus('Edit the bill details, then save changes to this invoice.') }}><Eye size={18} /> Edit Bill</button>
        <button className="button button-secondary" onClick={download}><Download size={18} /> Download PDF</button>
        <button className="button button-secondary" onClick={print}><Printer size={18} /> Print Bill</button>
        <button className="button button-secondary" onClick={share}><MessageCircle size={18} /> Share via WhatsApp</button>
        <button className="button button-secondary danger-text" disabled={isDeleting} onClick={removeGeneratedBill}><Trash2 size={18} /> Delete Bill</button>
      </div>}
      <Modal open={previewOpen} title="Generated Bill Preview" onClose={() => setPreviewOpen(false)}><BillPreview bill={generatedBill} settings={settings} /></Modal>
    </div>
  )
}
