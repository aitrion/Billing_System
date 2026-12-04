import { Download, Eye, History, IndianRupee, MessageCircle, Plus, Printer, ReceiptText, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BillPreview from '../components/billing/BillPreview'
import Modal from '../components/common/Modal'
import { useBills } from '../hooks/useBills'
import { deleteBill, getSettings } from '../services/storageService'
import { downloadBillPdf, printBill, shareBillPdf } from '../services/pdfService'
import { formatBillDate } from '../utils/dateUtils'
import { formatCurrency } from '../utils/formatCurrency'
import { calculateTodaySales } from '../utils/calculations'

export default function Dashboard() {
  const navigate = useNavigate()
  const bills = useBills()
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('')
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const settings = getSettings()
  const todaySales = calculateTodaySales(bills)

  const download = (bill) => {
    try {
      downloadBillPdf(bill, settings)
      setStatus(`${bill.invoiceNumber} PDF downloaded.`)
      setActionError('')
    } catch (error) {
      setActionError(`PDF could not be downloaded: ${error.message}`)
    }
  }

  const print = (bill) => {
    try {
      if (!printBill(bill, settings)) {
        setActionError('The print window was blocked. Allow pop-ups and try again.')
        return
      }
      setActionError('')
    } catch (error) {
      setActionError(`Bill could not be prepared for printing: ${error.message}`)
    }
  }

  const share = async (bill) => {
    try {
      const result = await shareBillPdf(bill, settings)
      setStatus(result === 'shared'
        ? `${bill.invoiceNumber} was shared using your device share sheet.`
        : `${bill.invoiceNumber} PDF downloaded. Attach it in the WhatsApp conversation.`)
      setActionError('')
    } catch (error) {
      if (error.name === 'AbortError') return
      setActionError(`Bill could not be shared: ${error.message}`)
    }
  }

  const remove = (bill) => {
    if (deletingId || !window.confirm(`Delete ${bill.invoiceNumber}? This cannot be undone.`)) return

    setDeletingId(bill.id)
    try {
      deleteBill(bill.id)
      setStatus(`${bill.invoiceNumber} deleted.`)
      setActionError('')
    } catch (error) {
      setActionError(`Bill could not be deleted: ${error.message}`)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <header className="page-header no-print">
        <div><p className="eyebrow">Overview</p><h1>Dashboard</h1></div>
        <button className="button button-primary" onClick={() => navigate('/new-bill')}><Plus size={18} /> New Bill</button>
      </header>
      <section className="stats-grid">
        <article className="stat-card"><span className="stat-icon blue"><ReceiptText /></span><div><p>Total Bills</p><strong>{bills.length}</strong></div></article>
        <article className="stat-card"><span className="stat-icon green"><IndianRupee /></span><div><p>Today's Sales</p><strong>{formatCurrency(todaySales)}</strong></div></article>
        <article className="stat-card"><span className="stat-icon violet"><History /></span><div><p>Recent Bills</p><strong>{bills.slice(0, 5).length}</strong></div></article>
      </section>
      {status && <p className="success-message" role="status">{status}</p>}
      {actionError && <p className="field-error" role="alert">{actionError}</p>}
      <section className="card recent-card">
        <div className="card-header"><div><p className="eyebrow">Latest activity</p><h2>Recent Bills</h2></div><button className="text-button" onClick={() => navigate('/history')}>View History</button></div>
        {bills.length ? (
          <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Actions</th></tr></thead><tbody>{bills.slice(0, 5).map((bill) => (
            <tr key={bill.id}>
              <td>{bill.invoiceNumber}</td><td>{bill.customer.name}</td><td>{formatBillDate(bill.createdAt)}</td><td>{formatCurrency(bill.grandTotal)}</td>
              <td><div className="action-row">
                <button className="icon-button" title="View bill" aria-label={`View ${bill.invoiceNumber}`} onClick={() => setSelected(bill)}><Eye size={17} /></button>
                <button className="icon-button" title="Download PDF" aria-label={`Download ${bill.invoiceNumber} PDF`} onClick={() => download(bill)}><Download size={17} /></button>
                <button className="icon-button" title="Print bill" aria-label={`Print ${bill.invoiceNumber}`} onClick={() => print(bill)}><Printer size={17} /></button>
                <button className="icon-button" title="Share via WhatsApp" aria-label={`Share ${bill.invoiceNumber} via WhatsApp`} onClick={() => share(bill)}><MessageCircle size={17} /></button>
                <button className="icon-button danger" title="Delete bill" aria-label={`Delete ${bill.invoiceNumber}`} disabled={deletingId === bill.id} onClick={() => remove(bill)}><Trash2 size={17} /></button>
              </div></td>
            </tr>
          ))}</tbody></table></div>
        ) : <div className="empty-state"><ReceiptText /><h3>No bills yet</h3><p>Create your first customer bill.</p><button className="button button-primary" onClick={() => navigate('/new-bill')}><Plus size={18} /> Create Bill</button></div>}
      </section>
      <Modal open={Boolean(selected)} title="Bill Preview" onClose={() => setSelected(null)}><BillPreview bill={selected} settings={settings} /></Modal>
    </div>
  )
}
