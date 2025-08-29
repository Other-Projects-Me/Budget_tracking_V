import { useEffect, useMemo, useState } from 'react'
import { getPendingPaymentRequests, processPaymentRequest, makeWithdrawal, makeDeposit, makePayment, createPaymentRequest, getProjectAccounts, getProjects } from '../services/apiService'
import { useAuth } from '../context/AuthContext'
import { useAccounts } from '../context/AccountsContext'
import Input from '../components/FormInput'

function Homescreen({ user }) {
  const { user: authUser } = useAuth()
  const role = (authUser?.role || user?.role || '').toLowerCase()
  const isAccountManager = role.replace(/[^a-z]/g, '') === 'accountmanager'
  const isAdmin = ['superadmin','projectadmin'].includes(role.replace(/[^a-z]/g, ''))
  const [requests, setRequests] = useState([])
  const [refreshToken, setRefreshToken] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // Internal transfer (Pay) form state
  const [transferFromId, setTransferFromId] = useState('')
  const [transferToId, setTransferToId] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [requestToPay, setRequestToPay] = useState(null)
  const [transferBusy, setTransferBusy] = useState(false)
  const [transferError, setTransferError] = useState('')
  const [transferSuccess, setTransferSuccess] = useState('')

  // Accounts come from projects fetch and are used here for dropdowns; accounts list is globally refreshed on tx success
  const [accounts, setAccounts] = useState([])
  const [managedAccounts, setManagedAccounts] = useState([])
  const [selectedManagedAccountId, setSelectedManagedAccountId] = useState('')
  const { accounts: ctxAccounts, refreshAccounts } = useAccounts()
  const [prAccountId, setPrAccountId] = useState('')
  const [prAmount, setPrAmount] = useState('')
  const [prRemarks, setPrRemarks] = useState('')
  const [prBusy, setPrBusy] = useState(false)
  const [prError, setPrError] = useState('')
  const [prSuccess, setPrSuccess] = useState('')

  // Admin actions (Deposit/Withdraw)
  const [depositAccountId, setDepositAccountId] = useState('')
  const [depositAmount, setDepositAmount] = useState('')
  const [depositBusy, setDepositBusy] = useState(false)
  const [depositError, setDepositError] = useState('')
  const [depositSuccess, setDepositSuccess] = useState('')

  const [withdrawAccountId, setWithdrawAccountId] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawBusy, setWithdrawBusy] = useState(false)
  const [withdrawError, setWithdrawError] = useState('')
  const [withdrawSuccess, setWithdrawSuccess] = useState('')

  // Projects for contextual budgets
  const [projects, setProjects] = useState([])
  useEffect(() => {
    let active = true
    const loadProjects = async () => {
      try {
        const list = await getProjects()
        if (active) setProjects(Array.isArray(list) ? list : [])
      } catch (e) {
        // Non-blocking for UI
      }
    }
    loadProjects()
    return () => { active = false }
  }, [])

  // Derived validity for Payment Request form
  const isRequestFormValid = useMemo(() => {
    const amt = Number(prAmount)
    return Boolean(prAccountId) && Number.isFinite(amt) && amt > 0 && Boolean(prRemarks && prRemarks.trim())
  }, [prAccountId, prAmount, prRemarks])

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const data = await getPendingPaymentRequests()
        const projectId = 1 // TODO: replace with selected project when UI exists
        const accountsList = await getProjectAccounts(projectId).catch(() => [])
        if (active) {
          setRequests(Array.isArray(data) ? data : [])
          const accs = Array.isArray(accountsList) ? accountsList : []
          setAccounts(accs)
          // derive managed subset for current AccountManager
          const uid = authUser?.id || user?.id
          const managed = isAccountManager
            ? accs.filter(a => Array.isArray(a.accountManagers) && a.accountManagers.some(am => String(am.userId) === String(uid)))
            : accs
          setManagedAccounts(managed)
        }
      } catch (e) {
        if (active) setError(e?.message || 'Failed to load pending requests')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [refreshToken])

  const pending = useMemo(() => requests || [], [requests])
  // Autofill amount when requestToPay changes
  useEffect(() => {
    if (requestToPay && (transferAmount === '' || transferAmount === null || transferAmount === undefined)) {
      setTransferAmount(String(requestToPay.amount ?? ''))
    }
  }, [requestToPay])

  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // Prepare-to-Pay: load into Pay form instead of backend processing
  const handlePrepareApprove = (id) => {
    setActionError('')
    const req = requests.find(r => r.id === id)
    if (!req) {
      setActionError('Selected request not found.')
      return
    }
    setRequestToPay({
      id: req.id,
      accountId: req.accountId,
      amount: req.amount,
      remarks: req.remarks,
      requesterName: req.requesterName || req.requesterEmail,
      accountName: req.accountName,
      projectName: req.projectName,
    })
    // Autofill amount immediately for better UX
    setTransferAmount(String(req.amount ?? ''))
    // Optionally scroll to top or focus the Pay form
  }

  const handleReject = async (id) => {
    setActionError('')
    setBusyId(id)
    try {
      await processPaymentRequest(id, 'reject')
      setRequests(prev => prev.filter(r => r.id !== id))
    } catch (e) {
      setActionError(e?.message || 'Failed to reject request')
    } finally {
      setBusyId(null)
    }
  }

  // moved to src/components/FormInput.jsx to avoid re-renders causing focus loss


  // Manager-specific view
  if (isAccountManager) {
    const selectedAcc = managedAccounts.find(a => String(a.id) === String(selectedManagedAccountId))
    return (
      <main className="container">
        <section className="card">
          <h1 className="title">My Accounts</h1>
          <p className="muted">Welcome, {authUser?.name || user?.name}. This view is tailored for Account Managers.</p>

          {/* Display managed accounts as cards */}
          <div className="cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {managedAccounts.map(acc => (
              <div key={acc.id} className="card" style={{ border: '1px solid var(--border)', padding: '0.75rem' }}>
                <h3 style={{ margin: '0 0 0.25rem' }}>{acc.name}</h3>
                <p className="muted" style={{ margin: 0 }}>Balance: ₹{acc.balance}</p>
              </div>
            ))}
            {managedAccounts.length === 0 && <p className="muted">No accounts assigned to you.</p>}
          </div>
        </section>

        {/* Payment Request focused form */}
        <section className="card">
          <h2 className="section-title">Payment Request</h2>
          <form className="form" onSubmit={(e) => {
            e.preventDefault()
            setPrError(''); setPrSuccess('')
            const doSubmit = async () => {
              try {
                if (!selectedManagedAccountId) { setPrError('Please select one of your accounts'); return }
                const amt = Number(prAmount)
                if (!Number.isFinite(amt) || amt <= 0) { setPrError('Enter a valid amount > 0'); return }
                if (!prRemarks || !prRemarks.trim()) { setPrError('Please include remarks'); return }
                const payload = {
                  accountId: Number(selectedManagedAccountId),
                  requesterId: authUser?.id || user?.id,
                  amount: amt,
                  remarks: prRemarks.trim(),
                }
                setPrBusy(true)
                await createPaymentRequest(payload)
                setPrSuccess('Request submitted successfully!')
                setSelectedManagedAccountId(''); setPrAmount(''); setPrRemarks('')
              } catch (e) {
                setPrError(e?.message || 'Failed to submit')
              } finally {
                setPrBusy(false)
              }
            }
            doSubmit()
          }}>
            <div className="form-control">
              <label htmlFor="mgr-account">Account</label>
              <select id="mgr-account" value={selectedManagedAccountId} onChange={e => setSelectedManagedAccountId(e.target.value)}>
                <option value="">Select your account</option>
                {managedAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name}</option>
                ))}
              </select>
            </div>

            {/* Show balance when account selected */}
            {selectedAcc && (
              <div className="muted">Available Balance: ₹{selectedAcc.balance}</div>
            )}

            <div className="form-control">
              <label htmlFor="mgr-amount">Amount</label>
              <input id="mgr-amount" type="number" value={prAmount} placeholder="0" onChange={e => setPrAmount(e.target.value)} />
            </div>

            <div className="form-control">
              <label htmlFor="mgr-remarks">Remarks</label>
              <input id="mgr-remarks" type="text" value={prRemarks} placeholder="Reason" onChange={e => setPrRemarks(e.target.value)} />
            </div>

            {prError && <p className="error-text" role="alert">{prError}</p>}
            {prSuccess && <p className="success-text" role="status">{prSuccess}</p>}

            <div className="header-actions">
              <button className="btn btn-primary" type="submit" disabled={prBusy || !selectedManagedAccountId || !(Number(prAmount) > 0) || !(prRemarks && prRemarks.trim())}>Submit Request</button>
            </div>
          </form>
        </section>
      </main>
    )
  }

  return (
    <main className="container">
      {/* Row 1: User Actions - two column grid: Pay | Payment Request */}
      <div className="grid-two">
        {/* Card 1: Pay (Approve-to-Pay) */}
        <section className="card" aria-labelledby="pay-title">
          <h3 id="pay-title" className="section-title">Pay</h3>
          <form className="form" onSubmit={(e) => {
            e.preventDefault()
            const amt = Number(transferAmount)
            if (!requestToPay?.accountId) { setTransferError('Select a request to pay from the table below.'); return }
            if (!Number.isFinite(amt) || amt <= 0) { setTransferError('Enter a valid amount > 0'); return }
            const doPay = async () => {
              setTransferError(''); setTransferSuccess(''); setTransferBusy(true)
              try {
                await makeWithdrawal(requestToPay.accountId, amt, requestToPay.remarks || 'Payment request payout')
                // Reject the original request so it disappears from pending
                await processPaymentRequest(requestToPay.id, 'reject').catch(() => {})
                setTransferSuccess('Payment executed!')
                setTransferAmount('')
                setRequestToPay(null)
                // Refresh pending list from backend
                setRefreshToken(x => x + 1)
                // refresh global accounts for cross-page sync
                await refreshAccounts().catch(() => {})
              } catch (e) {
                setTransferError(e?.message || 'Payment failed')
              } finally {
                setTransferBusy(false)
              }
            }
            doPay()
          }}>
            <div className="form-control">
              <label htmlFor="pay-from">Account (from request)</label>
              <select id="pay-from" value={requestToPay?.accountId || ''} disabled>
                <option value="">Select a request from table</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name} (#{acc.id})</option>
                ))}
              </select>
            </div>
            <Input id="pay-amount" label="Amount" type="number" placeholder="0" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} />
            {requestToPay && (
              <div className="muted" aria-live="polite">
                Paying for: {requestToPay.requesterName} | Account: {requestToPay.accountName} | Project: {requestToPay.projectName}
              </div>
            )}
            {!requestToPay && (
              <div className="muted" aria-live="polite">
                Select a request from the table below to populate this form.
              </div>
            )}
            {transferError && <p className="error-text" role="alert">{transferError}</p>}
            {transferSuccess && <p className="success-text" role="status">{transferSuccess}</p>}
            <div className="header-actions">
              <button className="btn btn-primary" type="submit" disabled={transferBusy || !requestToPay || !(Number(transferAmount) > 0)}>Pay</button>
            </div>
          </form>
        </section>

        {/* Card 2: Payment Request (kept at top) */}
        <section className="card" aria-labelledby="pr-title">
          <h3 id="pr-title" className="section-title">Payment Request</h3>
          <form className="form" onSubmit={(e) => {
            e.preventDefault()
            const doSubmit = async () => {
              try {
                if (!prAccountId) { setPrError('Please select an account'); return }
                const amt = Number(prAmount)
                if (!Number.isFinite(amt) || amt <= 0) { setPrError('Please enter a valid amount > 0'); return }
                if (!prRemarks || !prRemarks.trim()) { setPrError('Please include remarks'); return }
                const payload = {
                  accountId: Number(prAccountId),
                  requesterId: authUser?.id || user?.id,
                  amount: amt,
                  remarks: prRemarks.trim(),
                }
                setPrBusy(true)
                await createPaymentRequest(payload)
                setPrSuccess('Request submitted successfully!')
                setPrAccountId(''); setPrAmount(''); setPrRemarks('')
                const refreshed = await getPendingPaymentRequests().catch(() => null)
                if (refreshed) setRequests(Array.isArray(refreshed) ? refreshed : [])
              } catch (e) {
                setPrError(e?.message || 'Failed to submit request')
              } finally {
                setPrBusy(false)
              }
            }
            doSubmit()
          }}>
            <div className="form-control">
              <label htmlFor="pr-account">Account</label>
              <select id="pr-account" value={prAccountId} onChange={(e) => setPrAccountId(e.target.value)}>
                <option value="">Select an account</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name} (#{acc.id})</option>
                ))}
              </select>
            </div>
            <Input id="pr-amount" label="Amount" type="number" placeholder="0"
                   value={prAmount} onChange={(e) => setPrAmount(e.target.value)} />
            <Input id="pr-remarks" label="Remarks" placeholder="Reason for request"
                   value={prRemarks} onChange={(e) => setPrRemarks(e.target.value)} />
            {prError && <p className="error-text" role="alert">{prError}</p>}
            {prSuccess && <p className="success-text" role="status">{prSuccess}</p>}
            <div className="header-actions">
              <button className="btn btn-primary" type="submit" disabled={prBusy || !isRequestFormValid}>Request Payment</button>
            </div>
          </form>
        </section>
      </div>

      {/* Row 2: Payment Requests - full width */}
      <section className="card" aria-labelledby="pr-list-title">
        <h3 id="pr-list-title" className="section-title">Payment Requests</h3>
        {isLoading && <p className="muted">Loading...</p>}
        {error && !isLoading && <p className="error-text" role="alert">{error}</p>}
        {actionError && !isLoading && <p className="error-text" role="alert">{actionError}</p>}
        {!isLoading && !error && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">Account</th>
                  <th scope="col">Manager</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Remarks</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending.map(item => (
                  <tr key={item.id}>
                    <td>{item.projectName}</td>
                    <td>{item.accountName}</td>
                    <td>{item.requesterName || item.requesterEmail}</td>
                    <td>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(item.amount)}</td>
                    <td>{item.remarks}</td>
                    <td>{new Date(item.timestamp).toLocaleString()}</td>
                    <td className="text-right">
                      <div className="actions">
                        <button className="btn btn-success" type="button" onClick={() => handlePrepareApprove(item.id)} disabled={busyId === item.id}>Approve</button>
                        <button className="btn btn-danger" type="button" onClick={() => handleReject(item.id)} disabled={busyId === item.id}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {pending.length === 0 && (
                  <tr>
                    <td colSpan={5} className="muted">No pending requests to review.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Row 3: Admin Actions - two column grid: Deposit | Withdraw placed below table */}
      {isAdmin && (
        <div className="grid-two">
          {/* Card 4: Deposit (Admin Action) */}
          <section className="card" aria-labelledby="deposit-title">
            <h3 id="deposit-title" className="section-title">Deposit</h3>
            <form className="form" onSubmit={(e) => {
              e.preventDefault()
              const doDeposit = async () => {
                try {
                  setDepositError(''); setDepositSuccess(''); setDepositBusy(true)
                  const amt = Number(depositAmount)
                  if (!depositAccountId) { setDepositError('Please select an account'); return }
                  if (!Number.isFinite(amt) || amt <= 0) { setDepositError('Enter a valid amount > 0'); return }
                  await makeDeposit({ accountId: Number(depositAccountId), amount: amt, remarks: 'Admin deposit' })
                  setDepositSuccess('Deposit successful!')
                  setDepositAccountId(''); setDepositAmount('')
                  await refreshAccounts().catch(() => {})
                } catch (e) {
                  setDepositError(e?.message || 'Deposit failed')
                } finally {
                  setDepositBusy(false)
                }
              }
              doDeposit()
            }}>
              <div className="form-control">
                <label htmlFor="deposit-account">Account</label>
                <select id="deposit-account" value={depositAccountId} onChange={(e) => setDepositAccountId(e.target.value)}>
                  <option value="">Select an account</option>
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} (#{acc.id})</option>
                  ))}
                </select>
              </div>

              {/* Context: Project and balances */}
              {depositAccountId && (() => {
                const acc = accounts.find(a => String(a.id) === String(depositAccountId)) || ctxAccounts.find(a => String(a.id) === String(depositAccountId))
                if (!acc) return null
                const project = projects.find(p => String(p.id) === String(acc.projectId))
                return (
                  <div className="muted" aria-live="polite">
                    Project: {project?.name || 'Unknown'} | Remaining Budget: 








{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(project?.remainingBudget ?? project?.totalBudget ?? 0)} | Account Balance: 








{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(acc.balance ?? 0)}
                  </div>
                )
              })()}

              <Input id="deposit-amount" label="Amount" type="number" placeholder="0" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} />
              {depositError && <p className="error-text" role="alert">{depositError}</p>}
              {depositSuccess && <p className="success-text" role="status">{depositSuccess}</p>}
              <div className="header-actions">
                <button className="btn btn-primary" type="submit" disabled={depositBusy || !depositAccountId || !(Number(depositAmount) > 0)}>Deposit</button>
              </div>
            </form>
          </section>

          {/* Card 5: Withdraw (Admin Action) */}
          <section className="card" aria-labelledby="withdraw-title">
            <h3 id="withdraw-title" className="section-title">Withdraw</h3>
            <form className="form" onSubmit={(e) => {
              e.preventDefault()
              const doWithdraw = async () => {
                try {
                  setWithdrawError(''); setWithdrawSuccess(''); setWithdrawBusy(true)
                  const amt = Number(withdrawAmount)
                  if (!withdrawAccountId) { setWithdrawError('Please select an account'); return }
                  if (!Number.isFinite(amt) || amt <= 0) { setWithdrawError('Enter a valid amount > 0'); return }
                  await makeWithdrawal(withdrawAccountId, amt, 'Admin withdrawal')
                  setWithdrawSuccess('Withdrawal successful!')
                  setWithdrawAccountId(''); setWithdrawAmount('')
                  await refreshAccounts().catch(() => {})
                } catch (e) {
                  setWithdrawError(e?.message || 'Withdrawal failed')
                } finally {
                  setWithdrawBusy(false)
                }
              }
              doWithdraw()
            }}>
              <div className="form-control">
                <label htmlFor="withdraw-account">Account</label>
                <select id="withdraw-account" value={withdrawAccountId} onChange={(e) => setWithdrawAccountId(e.target.value)}>
                  <option value="">Select an account</option>
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} (#{acc.id})</option>
                  ))}
                </select>
              </div>

              {/* Context: Project and balances */}
              {withdrawAccountId && (() => {
                const acc = accounts.find(a => String(a.id) === String(withdrawAccountId)) || ctxAccounts.find(a => String(a.id) === String(withdrawAccountId))
                if (!acc) return null
                const project = projects.find(p => String(p.id) === String(acc.projectId))
                return (
                  <div className="muted" aria-live="polite">
                    Project: {project?.name || 'Unknown'} | Remaining Budget: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(project?.remainingBudget ?? project?.totalBudget ?? 0)} | Account Balance: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(acc.balance ?? 0)}
                  </div>
                )
              })()}

              <Input id="withdraw-amount" label="Amount" type="number" placeholder="0" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} />
              {withdrawError && <p className="error-text" role="alert">{withdrawError}</p>}
              {withdrawSuccess && <p className="success-text" role="status">{withdrawSuccess}</p>}
              <div className="header-actions">
                <button className="btn btn-primary" type="submit" disabled={withdrawBusy || !withdrawAccountId || !(Number(withdrawAmount) > 0)}>Withdraw</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default Homescreen
