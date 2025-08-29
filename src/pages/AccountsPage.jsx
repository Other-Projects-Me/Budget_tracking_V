import { useEffect, useMemo, useState } from 'react'
import { getProjects, createAccount, updateAccount, deleteAccount, getUsers, assignAccountManager, removeAccountManager } from '../services/apiService'
import { useAccounts } from '../context/AccountsContext'

function AccountsPage() {
  // Global accounts state
  const { accounts, accountsLoading: isLoading, accountsError: error, refreshAccounts } = useAccounts()
  const setAccounts = () => {} // noop placeholder for local optimistic updates; global refresh is authoritative

  // Form state (Create)
  const [projectId, setProjectId] = useState('')
  const [projects, setProjects] = useState([])
  const [name, setName] = useState('')
  const [balance, setBalance] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')
  const [formError, setFormError] = useState('')
  const [listError, setListError] = useState('')

  // Edit modal state
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [accountToEdit, setAccountToEdit] = useState(null)
  const [editName, setEditName] = useState('')
  const [editBalance, setEditBalance] = useState('')
  const [editError, setEditError] = useState('')
  const [editBusy, setEditBusy] = useState(false)

  // Role management modal state
  const [managingAccount, setManagingAccount] = useState(null)
  const [allUsers, setAllUsers] = useState([])
  const [managerSelectUserId, setManagerSelectUserId] = useState('')
  const [manageBusy, setManageBusy] = useState(false)
  const [manageError, setManageError] = useState('')

  // Derived validity
  const selectedProject = useMemo(() => projects.find(p => String(p.id) === String(projectId)) || null, [projects, projectId])
  const selectedProjectRemaining = selectedProject ? Number(selectedProject.remainingBudget ?? selectedProject.remaining_budget ?? selectedProject.totalBudget ?? selectedProject.total_budget ?? 0) : 0

  const isValid = useMemo(() => {
    const bal = Number(balance)
    const basic = Boolean(projectId) && Boolean(name && name.trim()) && Number.isFinite(bal)
    if (!basic) return false
    // Enhancement: Initial balance cannot exceed the selected project's remaining budget
    if (selectedProject && bal > selectedProjectRemaining) return false
    return true
  }, [projectId, name, balance, selectedProject, selectedProjectRemaining])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const projs = await getProjects()
        if (active) setProjects(Array.isArray(projs) ? projs : [])
      } catch {}
    }
    load()
    // Accounts are loaded from global context
    // Ensure a refresh on mount in case accounts are stale
    refreshAccounts().catch(() => {})
    return () => { active = false }
  }, [])

  const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(''); setSuccess('')
    if (!isValid) return
    setBusy(true)
    try {
      const bal = Number(balance)
      const payload = { name: name.trim(), balance: bal }
      await createAccount(Number(projectId), payload)
      setSuccess('Account created successfully!')
      setProjectId(''); setName(''); setBalance('')
      // Refresh global accounts on success
      refreshAccounts().catch(() => {})
    } catch (e) {
      setFormError(e?.message || 'Failed to create account')
    } finally {
      setBusy(false)
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    setEditError('')
    if (!accountToEdit) return
    setEditBusy(true)
    try {
      const pid = accountToEdit.project_id ?? accountToEdit.projectId
      await updateAccount(pid, accountToEdit.id, {
        name: editName.trim(),
        balance: Number(editBalance) || 0,
      })
      setSuccess('Account updated successfully.')
      setIsEditOpen(false)
      // Refresh global accounts to reflect changes
      await refreshAccounts().catch(() => {})
    } catch (err) {
      setEditError(err?.message || 'Failed to update account.')
    } finally {
      setEditBusy(false)
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <h1 className="title">Accounts</h1>
      </div>

      {/* Create Account Form */}
      <section className="card" aria-labelledby="create-account-title">
        <h3 id="create-account-title" className="section-title">Create Account</h3>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-control">
            <label htmlFor="acc-project">Project</label>
            <select id="acc-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Select a project</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          {selectedProject && (
            <div className="muted" aria-live="polite" style={{ marginBottom: '0.5rem' }}>
              Selected Project's Remaining Budget: <strong>{fmt.format(selectedProjectRemaining)}</strong>
            </div>
          )}
          <div className="form-control">
            <label htmlFor="acc-name">Account Name</label>
            <input id="acc-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Operations" />
          </div>
          <div className="form-control">
            <label htmlFor="acc-balance">Initial Balance</label>
            <input id="acc-balance" type="number" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0" />
            {selectedProject && Number(balance) > selectedProjectRemaining && (
              <p className="error-text" role="alert">Initial balance exceeds the project's remaining budget.</p>
            )}
          </div>
          {formError && <p className="error-text" role="alert">{formError}</p>}
          {error && <p className="error-text" role="alert">{error}</p>}
          {success && <p className="success-text" role="status">{success}</p>}
          <div className="header-actions">
            <button className="btn btn-primary" type="submit" disabled={busy || !isValid}>Create Account</button>
          </div>
        </form>
     </section>

     {/* Accounts List */}

     {isEditOpen && (
       <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="edit-title" onClick={(e) => { if (e.target.classList.contains('modal-overlay')) setIsEditOpen(false) }}>
         <div className="modal-card">
           <h3 id="edit-title" className="section-title">Edit Account</h3>
           <form className="form" onSubmit={handleEditSubmit}>
             <div className="form-control">
               <label htmlFor="edit-name">Name</label>
               <input id="edit-name" type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required />
             </div>
             <div className="form-control">
               <label htmlFor="edit-balance">Balance</label>
               <input id="edit-balance" type="number" value={editBalance} onChange={(e) => setEditBalance(e.target.value)} />
             </div>
             {editError && <p className="error-text" role="alert">{editError}</p>}
             <div className="header-actions">
               <button type="submit" className="btn btn-primary" disabled={editBusy}>Save</button>
               <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>Cancel</button>
             </div>
           </form>
         </div>
       </div>
     )}

     {managingAccount && (
       <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="manage-title" onClick={(e) => { if (e.target.classList.contains('modal-overlay')) setManagingAccount(null) }}>
         <div className="modal-card">
           <h3 id="manage-title" className="section-title">Manage Managers: {managingAccount.name}</h3>

           {/* Current managers list */}
           <div className="stack" style={{ marginBottom: '1rem' }}>
             <h4>Current Managers</h4>
             <ul className="list">
               {(() => {
                 const managersList = (managingAccount.Managers || managingAccount.managers || managingAccount.AccountManagers || managingAccount.accountManagers || [])
                 return managersList.map((am, idx) => {
                   const user = am.user || am.User || am
                   const userId = user.id ?? user.Id
                   const userName = user.name ?? user.Name
                   const userEmail = user.email ?? user.Email
                   return (
                     <li key={userId || idx} className="list-item">
                       <div>
                         <div>{userName}</div>
                         <div className="muted" style={{ fontSize: '0.85rem' }}>{userEmail}</div>
                       </div>
                       <div>
                         <button className="btn btn-danger" disabled={manageBusy} onClick={async () => {
                           setManageError('')
                           setManageBusy(true)
                           try {
                             await removeAccountManager(userId, managingAccount.id)
                             // update local state: remove from managers in both shapes
                             setAccounts(prev => prev.map(a => a.id === managingAccount.id ? {
                               ...a,
                               AccountManagers: (a.AccountManagers || a.accountManagers || []).filter(amx => ((amx.user?.id ?? amx.User?.Id ?? amx.id ?? amx.Id) !== userId)),
                               Managers: (a.Managers || a.managers || []).filter(u => ((u.id ?? u.Id) !== userId))
                             } : a))
                             setManagingAccount(ma => ma ? {
                               ...ma,
                               AccountManagers: (ma.AccountManagers || ma.accountManagers || []).filter(amx => ((amx.user?.id ?? amx.User?.Id ?? amx.id ?? amx.Id) !== userId)),
                               Managers: (ma.Managers || ma.managers || []).filter(u => ((u.id ?? u.Id) !== userId))
                             } : ma)
                           } catch (e) {
                             setManageError(e?.message || 'Failed to remove account manager')
                           } finally {
                             setManageBusy(false)
                           }
                         }}>Remove</button>
                       </div>
                     </li>
                   )
                 })
               })()}
               {(((managingAccount.Managers || managingAccount.managers || managingAccount.AccountManagers || managingAccount.accountManagers || []).length === 0)) && (
                 <li className="list-item muted">No managers assigned.</li>
               )}
             </ul>
           </div>

           {/* Assign new manager */}
           <form className="form" onSubmit={async (e) => {
             e.preventDefault()
             if (!managerSelectUserId) return
             setManageError('')
             setManageBusy(true)
             try {
               const selected = allUsers.find(u => String(u.id) === String(managerSelectUserId))
               await assignAccountManager(managerSelectUserId, managingAccount.id)
               // update local state: append to managers list in both possible shapes
               const newAm = { user: { id: selected.id, name: selected.name, email: selected.email } }
               const flatUser = { id: selected.id, name: selected.name, email: selected.email }
               setAccounts(prev => prev.map(a => a.id === managingAccount.id ? {
                 ...a,
                 AccountManagers: [...(a.AccountManagers || a.accountManagers || []), newAm],
                 Managers: [...(a.Managers || a.managers || []), flatUser]
               } : a))
               setManagingAccount(ma => ma ? {
                 ...ma,
                 AccountManagers: [...(ma.AccountManagers || ma.accountManagers || []), newAm],
                 Managers: [...(ma.Managers || ma.managers || []), flatUser]
               } : ma)
               setManagerSelectUserId('')
             } catch (e) {
               setManageError(e?.message || 'Failed to assign account manager')
             } finally {
               setManageBusy(false)
             }
           }}>
             <div className="form-control">
               <label htmlFor="assign-user">Assign new manager</label>
               <select id="assign-user" value={managerSelectUserId} onChange={(e) => setManagerSelectUserId(e.target.value)}>
                 <option value="">Select a user</option>
                 {(() => {
                   const managerIds = new Set((managingAccount.Managers || managingAccount.managers || managingAccount.AccountManagers || managingAccount.accountManagers || []).map(m => (m.user?.id ?? m.User?.Id ?? m.id ?? m.Id)))
                   const filtered = allUsers.filter(u => !managerIds.has(u.id))
                   return filtered.map(u => (
                     <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                   ))
                 })()}
               </select>
             </div>
             {manageError && <p className="error-text" role="alert">{manageError}</p>}
             <div className="header-actions">
               <button type="submit" className="btn btn-primary" disabled={manageBusy || !managerSelectUserId}>Assign</button>
               <button type="button" className="btn btn-secondary" onClick={() => setManagingAccount(null)} disabled={manageBusy}>Close</button>
             </div>
           </form>
         </div>
       </div>
     )}

     <section className="card" aria-labelledby="accounts-list-title">
        <h3 id="accounts-list-title" className="section-title">All Accounts</h3>
        {isLoading && <p className="muted">Loading...</p>}
        {error && !isLoading && <p className="error-text" role="alert">{error}</p>}
        {listError && <p className="error-text" role="alert">{listError}</p>}
        {!isLoading && !error && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Balance</th>
                  <th scope="col">Project</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map(a => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>{fmt.format(a.balance)}</td>
                    <td>{a.projectName ?? a.project_name ?? a.projectId}</td>
                    <td className="text-right">
                      <div className="actions">
                        <button className="btn btn-secondary" onClick={() => { setIsEditOpen(true); setAccountToEdit(a); setEditName(a.name || ''); setEditBalance(String(a.balance ?? 0)); setEditError('') }}>Edit</button>
                        <button className="btn" onClick={async () => {
                          setManagingAccount(a)
                          setManageError('')
                          setManagerSelectUserId('')
                          try {
                            const users = await getUsers()
                            setAllUsers(users)
                          } catch (e) {
                            setManageError(e?.message || 'Failed to load users')
                          }
                        }}>Manage Managers</button>
                        <button className="btn btn-danger" onClick={async () => {
                          const ok = window.confirm(`Are you sure you want to delete account "${a.name}"?`)
                          if (!ok) return
                          try {
                            await deleteAccount(a.project_id ?? a.projectId, a.id)
                            await refreshAccounts().catch(() => {})
                            setSuccess('Account deleted successfully.')
                          } catch (err) {
                            setListError(err?.message || 'Failed to delete account.')
                          }
                        }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {accounts.length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">No accounts found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default AccountsPage
