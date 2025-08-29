import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { AccountsProvider } from './context/AccountsContext.jsx'

import { BrowserRouter } from 'react-router-dom'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <AccountsProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AccountsProvider>
    </AuthProvider>
  </StrictMode>,
)
