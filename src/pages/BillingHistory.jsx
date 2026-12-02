import { Download, Eye, Printer, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import BillPreview from '../components/billing/BillPreview'
import Modal from '../components/common/Modal'
import { downloadBillPdf, printBill } from '../services/pdfService'
import { deleteBill, getBills, getSettings } from '../services/storageService'
import { formatCurrency } from '../utils/formatCurrency'

export default function BillingHistory() {
  const [bills, setBills] = useState(getBills);
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [selected, setSelected] = useState(null);
  const settings = getSettings();

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return bills
      .filter((bill) => (!term || bill.invoiceNumber.toLowerCase().includes(term) || bill.customer.name.toLowerCase().includes(term) || bill.customer.mobile.includes(term)))
      .filter((bill) => !date || new Date(bill.createdAt).toISOString().slice(0, 10) === date)
      .sort((a, b) => sort === 'newest' ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt));
  }, [bills, search, date, sort]);

  const remove = (bill) => {
    if (window.confirm(`Delete ${bill.invoiceNumber}?`)) {
      deleteBill(bill.id);
      setBills(getBills());
    }
  };

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Records</p><h1>Billing History</h1></div></header>
      <section className="card">
        <div className="history-tools">
          <label className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, mobile or invoice" /></label>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        </div>
        {filtered.length ? <div className="table-wrap"><table><thead><tr><th>Invoice Number</th><th>Customer</th><th>Mobile</th><th>Bill Date</th><th>Total</th><th>Actions</th></tr></thead><tbody>{filtered.map((bill) => (
          <tr key={bill.id}><td><strong>{bill.invoiceNumber}</strong></td><td>{bill.customer.name}</td><td>{bill.customer.mobile}</td><td>{bill.createdAt}</td><td>{formatCurrency(bill.grandTotal)}</td><td><div className="action-row"><button className="icon-button" title="View" onClick={() => setSelected(bill)}><Eye size={17} /></button><button className="icon-button" title="Download PDF" onClick={() => downloadBillPdf(bill, settings)}><Download size={17} /></button><button className="icon-button" title="Print" onClick={() => printBill(bill, settings)}><Printer size={17} /></button><button className="icon-button danger" title="Delete" onClick={() => remove(bill)}><Trash2 size={17} /></button></div></td></tr>
        ))}</tbody></table></div> : <div className="empty-state"><Search /><h3>No bills found</h3><p>Try changing the search or date filter.</p></div>}
      </section>
      <Modal open={Boolean(selected)} title="Bill Preview" onClose={() => setSelected(null)}><BillPreview bill={selected} settings={settings} /></Modal>
    </div>
  )
}
