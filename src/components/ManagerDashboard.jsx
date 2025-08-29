import { useAuth } from '../context/AuthContext'

import { useEffect, useMemo, useState } from 'react'
import { getProjectAccounts, getProjectTransactions } from '../services/apiService'

function ManagerDashboard({ user, onLogout }) {
  const [accounts, setAccounts] = useState([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [transactions, setTransactions] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // For now the spec says use placeholder projectId=1
  const projectId = 1

  // Fetch accounts and filter by manager assignment (accountManagers contains { userId, accountId })
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true); setError('')
      try {
        const all = await getProjectAccounts(projectId)
        const myAccounts = Array.isArray(all)
          ? all.filter(acc => Array.isArray(acc.accountManagers)
              ? acc.accountManagers.some(am => String(am.userId) === String(user?.id))
              : false)
          : []
        if (!cancelled) setAccounts(myAccounts)
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load accounts')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user?.id])

  const selectedAccount = useMemo(
    () => accounts.find(a => String(a.id) === String(selectedAccountId)) || null,
    [accounts, selectedAccountId]
  )

  // Load project transactions when an account is chosen, then filter for that account
  useEffect(() => {
    let cancelled = false
    const fetchTx = async () => {
      if (!selectedAccountId) { setTransactions([]); return }
      setLoading(true); setError('')
      try {
        const tx = await getProjectTransactions(projectId)
        const filtered = Array.isArray(tx)
          ? tx.filter(t => String(t.fromAccountId) === String(selectedAccountId) || String(t.toAccountId) === String(selectedAccountId))
          : []
        if (!cancelled) setTransactions(filtered)
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load transactions')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchTx()
    return () => { cancelled = true }
  }, [selectedAccountId])

  return (
    <main className="container">
      <section className="card">
        <h1 className="title">Transactions</h1>
        <p className="muted">Welcome, {user?.name || user?.username || user?.email} (Account Manager)</p>

        {/* Account selector */}
        <div className="form-control">
          <label htmlFor="acct-select">Select Account</label>
          <select id="acct-select" value={selectedAccountId} onChange={e => setSelectedAccountId(e.target.value)}>
            <option value="">-- Choose your account --</option>
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>{acc.name} (Balance: ₹{acc.balance})</option>
            ))}
          </select>
        </div>

        {/* Account details */}
        {selectedAccount && (
          <div className="muted" style={{ marginTop: '0.75rem' }}>
            <strong>Selected:</strong> {selectedAccount.name} | <strong>Current Balance:</strong> ₹{selectedAccount.balance}
          </div>
        )}

        {loading && <p className="muted">Loading...</p>}
        {error && <p className="error-text" role="alert">{error}</p>}

        {/* Status filter */}
        {selectedAccount && (
          <div className="form-control" style={{ marginTop: '1rem' }}>
            <label htmlFor="status-filter">Filter by Status</label>
            <select id="status-filter" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="All">All</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        )}

        {/* Transactions table */}
        {selectedAccount && (
          <div className="table-wrapper" style={{ marginTop: '1rem' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Remarks</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions
                  .filter(tx => {
                    if (statusFilter === 'All') return true
                    const s = (tx.status || '').toString()
                    return s === statusFilter
                  })
                  .map(tx => (
                    <tr key={tx.id}>
                      <td>{tx.id}</td>
                      <td>{tx.type}</td>
                      <td>₹{tx.amount}</td>
                      <td>{tx.remarks}</td>
                      <td>{tx.status || (tx.type === 'Deposit' ? 'Approved' : tx.type === 'Withdrawal' ? 'Approved' : '')}</td>
                      <td>{new Date(tx.date).toLocaleString()}</td>
                    </tr>
                  ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">No transactions for this account.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ marginTop: '1rem' }}>
          <LogoutButton onLogout={onLogout} />
        </div>
      </section>
    </main>
  )
}

function LogoutButton({ onLogout }) {
  const { logout } = useAuth()
  return (
    <button className="btn btn-secondary" onClick={() => (onLogout ? onLogout() : logout())}>Logout</button>
  )
}

export default ManagerDashboard
