import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar({ onLogout }) {
  const { user } = useAuth()

  const normRole = (user?.role || '').toString().toLowerCase().replace(/[^a-z]/g, '')
  const isAdmin = normRole === 'superadmin' || normRole === 'projectadmin'
  const isAccountManager = normRole === 'accountmanager'

  const link = (to, label) => (
    <NavLink
      to={to}
      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
    >
      {label}
    </NavLink>
  )

  return (
    <nav className="navbar" role="navigation" aria-label="Main Navigation">
      <div className="brand">Project Budget Tracking</div>
      <div className="nav-links" role="tablist">
        {link('/', 'Homescreen')}
        {isAdmin && link('/projects', 'Projects')}
        {link('/accounts', isAccountManager ? 'Transactions' : 'Account')}
        {isAdmin && link('/transactions', 'Transactions')}
      </div>
      <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span className="muted" aria-live="polite">
          {user?.name ? `${user.name}` : ''}{user?.role ? ` (${user.role})` : ''}
        </span>
        <button className="btn btn-secondary" onClick={onLogout}>Logout</button>
      </div>
    </nav>
  )
}

export default Navbar
