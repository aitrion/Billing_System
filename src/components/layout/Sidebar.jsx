import { History, LayoutDashboard, ReceiptText, Settings, WalletCards } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/new-bill', label: 'New Bill', icon: ReceiptText },
  { to: '/history', label: 'Billing History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  return (
    <aside className="sidebar no-print">
      <div className="brand">
        <span className="brand-icon"><WalletCards size={22} /></span>
        <span><strong>Billing</strong><small>Management</small></span>
      </div>
      <nav>
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon size={19} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
