import { useEffect, useMemo, useState } from 'react'
import { getProjects, getProjectDetails } from '../services/apiService'

function TransactionsPage() {
  const [projects, setProjects] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setError('')
      try {
        const list = await getProjects()
        if (active) setProjects(Array.isArray(list) ? list : [])
      } catch (e) {
        if (active) setError(e?.message || 'Failed to load projects')
      }
    }
    load()
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!selectedProjectId) { setDetails(null); return }
      setLoading(true); setError('')
      try {
        const data = await getProjectDetails(Number(selectedProjectId))
        if (active) setDetails(data)
      } catch (e) {
        if (active) setError(e?.message || 'Failed to load project details')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [selectedProjectId])

  const accounts = useMemo(() => details?.accounts || [], [details])
  const transactions = useMemo(() => details?.recentTransactions || [], [details])
  const project = details?.project || null

  return (
    <main className="container">
      <h1 className="title">Transactions</h1>

      <section className="card">
        <div className="form-control">
          <label htmlFor="project-select">Select Project</label>
          <select id="project-select" value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}>
            <option value="">Choose a project</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </section>

      {project && (
        <section className="card">
          <h2 className="section-title">Project Details</h2>
          <div className="muted">Name: {project.name}</div>
          <div className="muted">Total Budget: ₹{project.totalBudget}</div>
          <div className="muted">Status: {project.status}</div>
        </section>
      )}

      {accounts.length > 0 && (
        <section className="card">
          <h2 className="section-title">Accounts Summary</h2>
          <div className="cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {accounts.map(acc => (
              <div key={acc.id} className="card" style={{ border: '1px solid var(--border)', padding: '0.75rem' }}>
                <h3 style={{ margin: '0 0 0.25rem' }}>{acc.name}</h3>
                <p className="muted" style={{ margin: 0 }}>Balance: ₹{acc.balance}</p>
                <p className="muted" style={{ margin: 0 }}>Expenditure: ₹{acc.expenditure}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {transactions.length > 0 && (
        <section className="card">
          <h2 className="section-title">Recent Transactions</h2>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Type</th>
                  <th scope="col">Amount</th>
                  <th scope="col">From</th>
                  <th scope="col">To</th>
                  <th scope="col">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 10).map(t => (
                  <tr key={t.id}>
                    <td>{new Date(t.timestamp || t.date).toLocaleString()}</td>
                    <td>{t.type}</td>
                    <td>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(t.amount)}</td>
                    <td>{t.fromAccountName || (t.fromAccountId ? `#${t.fromAccountId}` : '-')}</td>
                    <td>{t.toAccountName || (t.toAccountId ? `#${t.toAccountId}` : '-')}</td>
                    <td>{t.remarks}</td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr><td colSpan={6} className="muted">No transactions found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
    </main>
  )
}

export default TransactionsPage
