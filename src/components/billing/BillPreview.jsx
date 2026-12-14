import { formatCurrency } from '../../utils/formatCurrency'
import { formatBillDate } from '../../utils/dateUtils'

function InvoiceCopy({ bill, shop, copyLabel }) {
  return (
    <section className="invoice-copy">
      <p className="invoice-copy-label">{copyLabel}</p>
      <header className="invoice-header">
        <div className="invoice-business">
          {shop.shopLogo && (
            <img
              className="invoice-logo"
              src={shop.shopLogo}
              alt=""
              onError={(event) => { event.currentTarget.style.display = 'none' }}
            />
          )}
          <div>
            <h2>{shop.shopName || 'My Shop'}</h2>
            <p>{shop.shopAddress}</p>
            <p>{shop.shopMobile}</p>
          </div>
        </div>
        <div className="invoice-meta">
          <strong>{bill.invoiceNumber}</strong>
          <span>{formatBillDate(bill.createdAt)}</span>
        </div>
      </header>
      <div className="invoice-customer">
        <div><span>Customer</span><strong>{bill.customer.name}</strong></div>
        <div><span>Mobile</span><strong>{bill.customer.mobile}</strong></div>
        {bill.customer.address && <div><span>Address</span><strong>{bill.customer.address}</strong></div>}
      </div>
      <div className="table-wrap">
        <table className="invoice-table">
          <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
          <tbody>{bill.products.map((product) => (
            <tr key={product.id}><td>{product.name}</td><td>{product.quantity}</td><td>{formatCurrency(product.price)}</td><td>{formatCurrency(product.quantity * product.price)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="invoice-summary">
        <div><span>Subtotal</span><strong>{formatCurrency(bill.subtotal)}</strong></div>
        <div><span>Discount{bill.discountType === 'percentage' ? ` (${bill.discountValue || 0}%)` : ''}</span><strong>{formatCurrency(bill.discount)}</strong></div>
        <div className="grand-total"><span>Grand Total</span><strong>{formatCurrency(bill.grandTotal)}</strong></div>
      </div>
    </section>
  )
}

export default function BillPreview({ bill, settings }) {
  if (!bill) return <div className="empty-state">Generate a bill to preview it here.</div>
  const shop = bill.shopDetails || settings || {}
  return (
    <article className="invoice-preview">
      <InvoiceCopy bill={bill} shop={shop} copyLabel="OWNER COPY" />
      <InvoiceCopy bill={bill} shop={shop} copyLabel="CUSTOMER COPY" />
    </article>
  )
}
