import { Download, Eye, MessageCircle, Pencil, Printer, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BillPreview from '../components/billing/BillPreview'
import Modal from '../components/common/Modal'
import { useBills } from '../hooks/useBills'
import { downloadBillPdf, printBill, shareBillPdf } from '../services/pdfService'
import { deleteBill, getSettings } from '../services/storageService'
import { formatBillDate, getLocalDateKey, parseBillDate } from '../utils/dateUtils'
import { formatCurrency } from '../utils/formatCurrency'

export default function BillingHistory() {
  const bills = useBills()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('')
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const settings = getSettings()

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return bills
      .filter((bill) => (!term || bill.invoiceNumber.toLowerCase().includes(term) || bill.customer.name.toLowerCase().includes(term) || bill.customer.mobile.includes(term)))
      .filter((bill) => !date || getLocalDateKey(bill.createdAt) === date)
      .sort((a, b) => {
        const first = parseBillDate(a.createdAt)?.getTime() || 0
        const second = parseBillDate(b.createdAt)?.getTime() || 0
        return sort === 'newest' ? second - first : first - second
      })
  }, [bills, search, date, sort])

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

  const download = async (bill) => {
    try {
      await downloadBillPdf(bill, settings)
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

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Records</p><h1>Billing History</h1></div></header>
      {status && <p className="success-message" role="status">{status}</p>}
      {actionError && <p className="field-error" role="alert">{actionError}</p>}
      <section className="card">
        <div className="history-tools">
          <label className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, mobile or invoice" /></label>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        </div>
        {filtered.length ? <div className="table-wrap"><table><thead><tr><th>Invoice Number</th><th>Customer</th><th>Mobile</th><th>Bill Date</th><th>Total</th><th>Actions</th></tr></thead><tbody>{filtered.map((bill) => (
          <tr key={bill.id}><td><strong>{bill.invoiceNumber}</strong></td><td>{bill.customer.name}</td><td>{bill.customer.mobile}</td><td>{formatBillDate(bill.createdAt)}</td><td>{formatCurrency(bill.grandTotal)}</td><td><div className="action-row">
            <button className="icon-button" title="View" aria-label={`View ${bill.invoiceNumber}`} onClick={() => setSelected(bill)}><Eye size={17} /></button>
            <button className="icon-button" title="Edit bill" aria-label={`Edit ${bill.invoiceNumber}`} onClick={() => navigate('/new-bill', { state: { editBill: bill } })}><Pencil size={17} /></button>
            <button className="icon-button" title="Download PDF" aria-label={`Download ${bill.invoiceNumber} PDF`} onClick={() => download(bill)}><Download size={17} /></button>
            <button className="icon-button" title="Print" aria-label={`Print ${bill.invoiceNumber}`} onClick={() => print(bill)}><Printer size={17} /></button>
            <button className="icon-button" title="Share via WhatsApp" aria-label={`Share ${bill.invoiceNumber} via WhatsApp`} onClick={() => share(bill)}><MessageCircle size={17} /></button>
            <button className="icon-button danger" title="Delete" aria-label={`Delete ${bill.invoiceNumber}`} disabled={deletingId === bill.id} onClick={() => remove(bill)}><Trash2 size={17} /></button>
          </div></td></tr>
        ))}</tbody></table></div> : <div className="empty-state"><Search /><h3>No bills found</h3><p>Try changing the search or date filter.</p></div>}
      </section>
      <Modal open={Boolean(selected)} title="Bill Preview" onClose={() => setSelected(null)}><BillPreview bill={selected} settings={settings} /></Modal>
    </div>
  )
}
