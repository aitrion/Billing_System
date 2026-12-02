import { History, IndianRupee, Plus, ReceiptText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getBills } from '../services/storageService';
import { formatCurrency } from '../utils/formatCurrency';

export default function Dashboard() {
  const navigate = useNavigate();
  const bills = getBills();
  const today = new Date().toLocaleDateString();
  const todaySales = bills
    .filter((bill) => new Date(bill.createdAt).toLocaleDateString() === today)
    .reduce((sum, bill) => sum + bill.grandTotal, 0);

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
      <section className="card recent-card">
        <div className="card-header"><div><p className="eyebrow">Latest activity</p><h2>Recent Bills</h2></div><button className="text-button" onClick={() => navigate('/history')}>View History</button></div>
        {bills.length ? (
          <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th></tr></thead><tbody>{bills.slice(0, 5).map((bill) => <tr key={bill.id}><td>{bill.invoiceNumber}</td><td>{bill.customer.name}</td><td>{bill.createdAt}</td><td>{formatCurrency(bill.grandTotal)}</td></tr>)}</tbody></table></div>
        ) : <div className="empty-state"><ReceiptText /><h3>No bills yet</h3><p>Create your first customer bill.</p><button className="button button-primary" onClick={() => navigate('/new-bill')}><Plus size={18} /> Create Bill</button></div>}
      </section>
    </div>
  )
}
