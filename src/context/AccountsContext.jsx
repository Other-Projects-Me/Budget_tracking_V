import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getAllAccounts } from '../services/apiService'

const AccountsContext = createContext({
  accounts: [],
  accountsLoading: false,
  accountsError: '',
  refreshAccounts: async () => {},
})

export function AccountsProvider({ children }) {
  const [accounts, setAccounts] = useState([])
  const [accountsLoading, setAccountsLoading] = useState(false)
  const [accountsError, setAccountsError] = useState('')

  const refreshAccounts = useCallback(async () => {
    setAccountsError('')
    setAccountsLoading(true)
    try {
      const data = await getAllAccounts()
      setAccounts(Array.isArray(data) ? data : [])
      return true
    } catch (e) {
      setAccountsError(e?.message || 'Failed to load accounts')
      return false
    } finally {
      setAccountsLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial load; if unauthenticated this may 401 which will set error; consumers can call refresh after login
    refreshAccounts()
  }, [refreshAccounts])

  return (
    <AccountsContext.Provider value={{ accounts, accountsLoading, accountsError, refreshAccounts }}>
      {children}
    </AccountsContext.Provider>
  )
}

export function useAccounts() {
  return useContext(AccountsContext)
}
