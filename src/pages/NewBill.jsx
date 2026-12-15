import { Download, Eye, MessageCircle, Plus, Printer, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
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
  quantity: 0,
  price: 0,
})

export default function NewBill() {
  const location = useLocation()
  const initialBill = location.state?.editBill || null
  const billing = useBilling(
    initialBill?.products?.length ? initialBill.products : [initialProduct()],
    initialBill?.discountValue ?? initialBill?.discount ?? 0,
    initialBill?.discountType === 'percentage' ? 'percentage' : 'fixed',
  )
  const [customer, setCustomer] = useState({ ...emptyCustomer, ...initialBill?.customer })
  const [errors, setErrors] = useState(() => {
    const initialErrors = {}
    billing.products.forEach((product) => {
      if (!String(product.name || '').trim()) {
        initialErrors[`name-${product.id}`] = 'Product name is required.'
      }
      const quantity = Number(product.quantity)
      if (!Number.isFinite(quantity) || quantity <= 0) {
        initialErrors[`quantity-${product.id}`] = 'Quantity cannot be zero or negative.'
      }
    })
    return initialErrors
  })
  const [generatedBill, setGeneratedBill] = useState(null)
  const [editingBill, setEditingBill] = useState(initialBill)
  const [isEditing, setIsEditing] = useState(Boolean(initialBill))
  const [previewOpen, setPreviewOpen] = useState(false)
  const [status, setStatus] = useState('')
  const [actionError, setActionError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const settings = getSettings()

  useEffect(() => {
    setErrors((current) => {
      const next = { ...current }
      billing.products.forEach((product) => {
        if (!String(product.name || '').trim()) {
          next[`name-${product.id}`] = 'Product name is required.'
        }
        const quantity = Number(product.quantity)
        if (!Number.isFinite(quantity) || quantity <= 0) {
          next[`quantity-${product.id}`] = 'Quantity cannot be zero or negative.'
        }
      })
      return next
    })
  }, [billing.products])

  const updateCustomer = (event) => {
    const { name, value } = event.target
    if (name === 'mobile') {
      const digitsOnly = value.replace(/\D/g, '')
      setCustomer((current) => ({ ...current, mobile: digitsOnly }))
      setErrors((current) => ({
        ...current,
        mobile: digitsOnly.length === 10
          ? undefined
          : 'Mobile number must contain exactly 10 digits.',
      }))
      setStatus('')
      setActionError('')
      return
    }
    setCustomer((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: value.trim() ? undefined : 'Customer name is required.' }))
    setStatus('')
    setActionError('')
  }

  const updateProductNumber = (productId, field, value) => {
    if (value === '' || /^-?\d*\.?\d*$/.test(value)) {
      if (field === 'price' && value !== '' && Number(value) < 0) {
        billing.updateProduct(productId, field, 0)
      } else {
        billing.updateProduct(productId, field, value)
      }
      if (field === 'quantity') {
        const numericQuantity = value === '' ? 0 : Number(value)
        setErrors((current) => ({
          ...current,
          [`quantity-${productId}`]: !Number.isFinite(numericQuantity) || numericQuantity <= 0
            ? 'Quantity cannot be zero or negative.'
            : undefined,
        }))
      } else {
        setErrors((current) => ({ ...current, [`${field}-${productId}`]: undefined }))
      }
    }
  }

  const clearDefaultZero = (productId, field, value) => {
    if (Number(value) === 0) {
      billing.updateProduct(productId, field, '')
      if (field === 'quantity') {
        setErrors((current) => ({
          ...current,
          [`quantity-${productId}`]: 'Quantity cannot be zero or negative.',
        }))
      }
    }
  }

  const updateProductText = (productId, field, value) => {
    billing.updateProduct(productId, field, value)
    setErrors((current) => ({
      ...current,
      [`${field}-${productId}`]: field === 'name' && !value.trim()
        ? 'Product name is required.'
        : undefined,
    }))
  }

  const normalizeProductNumber = (productId, field, value) => {
    const numericValue = value === '' ? 0 : Number(value)
    const normalized = Number.isFinite(numericValue) ? numericValue : 0
    billing.updateProduct(productId, field, normalized)
  }

  const validateCurrentBill = () => {
    const productErrors = validateProducts(billing.products)
    if (Object.values(productErrors).some(Boolean)) {
      setErrors((current) => ({ ...current, ...productErrors }))
      setActionError('Correct the highlighted quantities before generating or sharing the bill.')
      return false
    }
    setActionError('')
    return true
  }

  const validateFinalizedBill = (bill) => {
    if (!bill) return false
    const productErrors = validateProducts(bill.products)
    if (Object.values(productErrors).some(Boolean)) {
      const invalidNames = bill.products
        .filter((product) => productErrors[`quantity-${product.id}`])
        .map((product) => product.name?.trim())
        .filter(Boolean)
      setErrors((current) => ({ ...current, ...productErrors }))
      setActionError(invalidNames.length
        ? `Quantity cannot be zero. Please enter a valid quantity. Invalid products: ${invalidNames.join(', ')}.`
        : 'Quantity cannot be zero. Please enter a valid quantity.')
      setPreviewOpen(false)
      return false
    }
    return true
  }

  const addProduct = () => {
    const productErrors = validateProducts(billing.products)
    if (Object.values(productErrors).some(Boolean)) {
      setErrors((current) => ({ ...current, ...productErrors }))
      setActionError('Enter a valid product name and quantity greater than zero before adding another product.')
      return
    }
    const duplicate = billing.products.find((product) =>
      product.name?.trim() && billing.products.filter((item) =>
        item.name?.trim().toLowerCase() === product.name.trim().toLowerCase(),
      ).length > 1,
    )
    if (duplicate) {
      setErrors((current) => ({
        ...current,
        duplicateProduct: `${duplicate.name.trim()} product is already added to this bill.`,
      }))
      return
    }
    billing.addProduct()
    setErrors((current) => ({ ...current, duplicateProduct: undefined }))
  }

  const generateBill = () => {
    const customerErrors = validateCustomer(customer)
    const productErrors = validateProducts(billing.products)
    const nextErrors = { ...customerErrors, ...productErrors }
    const normalizedNames = billing.products.map((product) => String(product.name || '').trim().toLowerCase())
    const duplicateName = normalizedNames.find((name, index) => name && normalizedNames.indexOf(name) !== index)
    if (duplicateName) {
      const product = billing.products.find((item) => String(item.name || '').trim().toLowerCase() === duplicateName)
      nextErrors.duplicateProduct = `${product.name.trim()} product is already added to this bill.`
    }
    if (billing.discountType === 'percentage' && billing.discount > 100) {
      nextErrors.discount = 'Percentage discount cannot exceed 100%.'
    }
    if (billing.discountType === 'fixed' && billing.discount > billing.totals.subtotal) {
      nextErrors.discount = 'Fixed discount cannot exceed the subtotal.'
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      const invalidNames = billing.products
        .filter((product) => productErrors[`quantity-${product.id}`])
        .map((product) => product.name?.trim())
        .filter(Boolean)
      if (invalidNames.length) {
        setActionError(`Quantity cannot be zero. Please enter a valid quantity. Invalid products: ${invalidNames.join(', ')}.`)
      } else {
        setActionError('')
      }
      return
    }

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
      discountType: billing.discountType,
      discountValue: Number(billing.discount) || 0,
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

  const download = async () => {
    if (!validateFinalizedBill(generatedBill)) return
    try {
      await downloadBillPdf(generatedBill, settings)
      setStatus('PDF downloaded successfully.')
      setActionError('')
    } catch (error) {
      setActionError(`PDF could not be downloaded: ${error.message}`)
    }
  }

  const print = () => {
    if (!validateFinalizedBill(generatedBill)) return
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
    if (!validateFinalizedBill(generatedBill)) return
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
              <label className="field reserved-error-field"><span>Customer Name <b>*</b></span><input name="name" value={customer.name} onChange={updateCustomer} placeholder="Enter customer name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'customer-name-error' : undefined} /><span className="field-error-slot">{errors.name && <span id="customer-name-error" className="field-error">{errors.name}</span>}</span></label>
              <label className="field reserved-error-field"><span>Mobile Number <b>*</b></span><input name="mobile" type="tel" inputMode="numeric" maxLength={15} value={customer.mobile} onChange={updateCustomer} placeholder="10-digit mobile number" aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? 'customer-mobile-error' : undefined} /><span className="field-error-slot">{errors.mobile && <span id="customer-mobile-error" className="field-error">{errors.mobile}</span>}</span></label>
              <label className="field full-width"><span>Address</span><textarea name="address" value={customer.address} onChange={updateCustomer} placeholder="Enter address (optional)" /></label>
            </div>
          </section>

          <section className="card">
            <div className="card-header"><div><p className="eyebrow">Step 2</p><h2>Products</h2></div><button type="button" className="button button-secondary" onClick={addProduct}><Plus size={18} /> Add Product</button></div>
            {errors.products && <div className="error-banner" role="alert">{errors.products}</div>}
            {errors.duplicateProduct && <div className="error-banner" role="alert">{errors.duplicateProduct}</div>}
            <div className="product-list">
              {billing.products.map((product, index) => (
                <div className="product-row" key={product.id}>
                  <label className="field reserved-error-field"><span>{index === 0 && 'Product Name'} <b>*</b></span><input value={product.name} onChange={(event) => updateProductText(product.id, 'name', event.target.value)} placeholder="Product name" aria-invalid={Boolean(errors[`name-${product.id}`])} /><span className="field-error-slot">{errors[`name-${product.id}`] && <span className="field-error">{errors[`name-${product.id}`]}</span>}</span></label>
                  <label className="field quantity-field reserved-error-field"><span>{index === 0 && 'Quantity'}</span><input type="number" min="0" step="1" value={product.quantity ?? ''} onFocus={(event) => { event.target.select(); clearDefaultZero(product.id, 'quantity', product.quantity) }} onChange={(event) => updateProductNumber(product.id, 'quantity', event.target.value)} onBlur={(event) => normalizeProductNumber(product.id, 'quantity', event.target.value)} aria-invalid={Boolean(errors[`quantity-${product.id}`])} /><span className="quantity-error-slot">{errors[`quantity-${product.id}`] && <span className="field-error">{errors[`quantity-${product.id}`]}</span>}</span></label>
                  <label className="field reserved-error-field"><span>{index === 0 && 'Price / Unit'}</span><input type="number" min="0" step="1" value={product.price ?? ''} onFocus={(event) => { event.target.select(); clearDefaultZero(product.id, 'price', product.price) }} onChange={(event) => updateProductNumber(product.id, 'price', event.target.value)} onBlur={(event) => normalizeProductNumber(product.id, 'price', event.target.value)} aria-invalid={Boolean(errors[`price-${product.id}`])} /><span className="field-error-slot">{errors[`price-${product.id}`] && <span className="field-error">{errors[`price-${product.id}`]}</span>}</span></label>
                  <div className="product-total"><span>{index === 0 && 'Total'}</span><strong>{formatCurrency(Math.max(0, Number(product.quantity) || 0) * Math.max(0, Number(product.price) || 0))}</strong></div>
                  <button type="button" className="icon-button danger remove-product" disabled={billing.products.length === 1} onClick={() => billing.removeProduct(product.id)} aria-label="Remove product"><Trash2 size={17} /></button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="summary-card card">
          <p className="eyebrow">Bill summary</p><h2>Payment Details</h2>
          <dl>
            <div><dt>Products</dt><dd>{billing.products.filter((product) => String(product.name || '').trim()).length}</dd></div>
            <div><dt>Total Quantity</dt><dd>{billing.totals.totalQuantity}</dd></div>
            <div><dt>Subtotal</dt><dd>{formatCurrency(billing.totals.subtotal)}</dd></div>
          </dl>
          <div className="discount-field">
            <span className="discount-label">Discount</span>
            <div className="discount-controls">
              <select value={billing.discountType} onChange={(event) => { billing.setDiscountType(event.target.value); billing.setDiscount(0); setErrors((current) => ({ ...current, discount: undefined })) }} aria-label="Discount type">
                <option value="fixed">Fixed Amount (₹)</option>
                <option value="percentage">Percentage (%)</option>
              </select>
              <input
                type="number"
                min="0"
                max={billing.discountType === 'percentage' ? 100 : billing.totals.subtotal}
                step="1"
                value={billing.discount}
                onFocus={(event) => {
                  event.target.select()
                  if (Number(billing.discount) === 0) billing.setDiscount('')
                }}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === '') {
                    billing.setDiscount('')
                  } else {
                    const maximum = billing.discountType === 'percentage' ? 100 : billing.totals.subtotal
                    billing.setDiscount(Math.min(maximum, Math.max(0, Number(value) || 0)))
                  }
                  setErrors((current) => ({ ...current, discount: undefined }))
                }}
                onBlur={() => { if (billing.discount === '') billing.setDiscount(0) }}
                aria-label={billing.discountType === 'percentage' ? 'Discount percentage' : 'Fixed discount amount'}
              />
            </div>
            <small>{billing.discountType === 'percentage' ? 'Maximum 100%' : `Maximum ${formatCurrency(billing.totals.subtotal)}`}</small>
            {errors.discount && <span className="field-error">{errors.discount}</span>}
          </div>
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
