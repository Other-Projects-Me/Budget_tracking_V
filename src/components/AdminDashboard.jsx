import { useMemo, useState } from 'react'

function currency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0)
}

import { useAuth } from '../context/AuthContext'

function AdminDashboard({ user, projects = [], users = [], accounts = [], onLogout }) {
  // Indexes for quick lookup
  const projectsById = useMemo(() => {
    const m = new Map()
    for (const p of projects) m.set(p.id, p)
    return m
  }, [projects])

  const usersById = useMemo(() => {
    const m = new Map()
    for (const u of users) m.set(u.id, u)
    return m
  }, [users])

  const usersByEmail = useMemo(() => {
    const m = new Map()
    for (const u of users) m.set(u.email.toLowerCase(), u)
    return m
  }, [users])

  // Local state for accounts so we can create/update/delete in-memory
  const [accountList, setAccountList] = useState(accounts)

  // Form state (Create/Update)
  const [editingAccountId, setEditingAccountId] = useState(null)
  const [accountName, setAccountName] = useState('')
  const [projectName, setProjectName] = useState('')
  const [managerEmail, setManagerEmail] = useState('')
  const [formError, setFormError] = useState('')

  // Delete confirmation state
  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  // Derived view rows combining account + project + manager
  const viewRows = useMemo(() => {
    return accountList.map(acc => {
      const proj = projectsById.get(acc.project_id)
      const mgr = usersById.get(acc.manager_id)
      return {
        id: acc.id,
        name: acc.name,
        projectName: proj?.name || '—',
        managerName: mgr?.name || '—',
        managerRole: mgr?.role || '—',
        balance: acc.balance ?? 0,
        raw: acc,
      }
    })
  }, [accountList, projectsById, usersById])

  const resetForm = () => {
    setEditingAccountId(null)
    setAccountName('')
    setProjectName('')
    setManagerEmail('')
    setFormError('')
  }

  const handleCreateNewClick = () => {
    resetForm()
  }

  const handleEdit = (acc) => {
    setEditingAccountId(acc.id)
    setAccountName(acc.name)
    const proj = projectsById.get(acc.project_id)
    const mgr = usersById.get(acc.manager_id)
    setProjectName(proj?.name || '')
    setManagerEmail(mgr?.email || '')
    setFormError('')
  }

  const handleDeleteRequest = (acc) => {
    setPendingDeleteId(acc.id)
    setDeleteError('')
  }

  const handleConfirmDelete = () => {
    const acc = accountList.find(a => a.id === pendingDeleteId)
    if (!acc) return setPendingDeleteId(null)
    if ((acc.balance ?? 0) !== 0) {
      setDeleteError('Account must have 0 balance to be able to delete.')
      return
    }
    setAccountList(prev => prev.filter(a => a.id !== acc.id))
    setPendingDeleteId(null)
  }

  const handleCancelDelete = () => {
    setPendingDeleteId(null)
    setDeleteError('')
  }

  const handleSave = (e) => {
    e.preventDefault()
    setFormError('')

    const proj = projects.find(p => p.name.trim().toLowerCase() === projectName.trim().toLowerCase())
    if (!proj) {
      setFormError('Project not found. Please enter a valid Project Name.')
      return
    }

    const mgr = usersByEmail.get(managerEmail.trim().toLowerCase())
    if (!mgr) {
      setFormError('Manager not found. Please enter a valid Manager Email.')
      return
    }

    if (!accountName.trim()) {
      setFormError('Account Name is required.')
      return
    }

    if (editingAccountId) {
      setAccountList(prev => prev.map(a => a.id === editingAccountId ? {
        ...a,
        name: accountName.trim(),
        project_id: proj.id,
        manager_id: mgr.id,
      } : a))
    } else {
      const newId = (Math.max(0, ...accountList.map(a => a.id)) + 1)
      setAccountList(prev => prev.concat({
        id: newId,
        project_id: proj.id,
        name: accountName.trim(),
        manager_id: mgr.id,
        balance: 0,
      }))
    }

    resetForm()
  }

  const handleCancel = (e) => {
    e.preventDefault()
    resetForm()
  }

  return (
    <main className="container">
      <header className="page-header">
        <div>
          <h1 className="title">Accounts</h1>
          <p className="muted">Welcome, {user?.name || user?.username || user?.email}</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={handleCreateNewClick}>Create New Account</button>
          <LogoutButton onLogout={onLogout} />
        </div>
      </header>

      {/* Accounts List */}
      <section className="card" aria-labelledby="accounts-list-title">
        <h3 id="accounts-list-title" className="section-title">Accounts List</h3>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Account Name</th>
                <th scope="col">Project Name</th>
                <th scope="col">Manager</th>
                <th scope="col">Role</th>
                <th scope="col">Balance</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {viewRows.map(row => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.projectName}</td>
                  <td>{row.managerName}</td>
                  <td>{row.managerRole}</td>
                  <td>{currency(row.balance)}</td>
                  <td className="text-right">
                    <div className="actions">
                      <button className="btn btn-secondary" onClick={() => handleEdit(row.raw)}>Edit</button>
                      <button className="btn btn-danger" onClick={() => handleDeleteRequest(row.raw)}>Delete</button>
                      <button className="btn btn-secondary" onClick={() => { /* to be wired later */ }}>Deposit</button>
                      <button className="btn btn-secondary" onClick={() => { /* to be wired later */ }}>Withdrawal</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create/Update + Delete Confirmation Row */}
      <div className="two-col">
        <section className="card" aria-labelledby="create-update-title">
          <h3 id="create-update-title" className="section-title">Create/Update account</h3>
          <form className="form" onSubmit={handleSave}>
            <div className="form-control">
              <label htmlFor="accountName">Account Name</label>
              <input id="accountName" type="text" value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Marketing" required />
            </div>
            <div className="form-control">
              <label htmlFor="projectName">Project Name</label>
              <input id="projectName" type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Website Redesign" required />
            </div>
            <div className="form-control">
              <label htmlFor="managerEmail">Manager Email</label>
              <input id="managerEmail" type="email" value={managerEmail} onChange={(e) => setManagerEmail(e.target.value)} placeholder="manager@example.com" required />
            </div>

            {formError && <p className="error-text" role="alert">{formError}</p>}

            <div className="header-actions">
              <button type="submit" className="btn btn-primary">Save</button>
              <button className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
            </div>
          </form>
        </section>

        <section className="card" aria-labelledby="delete-confirmation-title" style={{ display: pendingDeleteId ? 'block' : 'none' }}>
          <h3 id="delete-confirmation-title" className="section-title">Delete confirmation</h3>
          <p>Are you sure you want to delete the account? Account must have 0 balance to be able to delete.</p>
          {deleteError && <p className="error-text" role="alert">{deleteError}</p>}
          <div className="header-actions">
            <button className="btn btn-danger" onClick={handleConfirmDelete}>Yes</button>
            <button className="btn btn-secondary" onClick={handleCancelDelete}>No</button>
          </div>
        </section>
      </div>
    </main>
  )
}

function LogoutButton({ onLogout }) {
  const { logout } = useAuth()
  return (
    <button className="btn btn-secondary" onClick={() => (onLogout ? onLogout() : logout())}>Logout</button>
  )
}

export default AdminDashboard
