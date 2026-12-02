import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardLayout from './components/layout/DashboardLayout'
import BillingHistory from './pages/BillingHistory'
import Dashboard from './pages/Dashboard'
import NewBill from './pages/NewBill'
import Settings from './pages/Settings'
import './styles/billing.css'
import './styles/dashboard.css'
import './styles/print.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="new-bill" element={<NewBill />} />
          <Route path="history" element={<BillingHistory />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
