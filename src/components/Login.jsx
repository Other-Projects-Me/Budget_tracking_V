import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

function Login({ onSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { login } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await login(email.trim(), password)
    if (!result?.success) {
      setError(result?.message || 'Login failed. Please try again.')
    } else {
      setError('')
      onSuccess?.()
    }
  }

  return (
    <div className="full-viewport-center">
      <div className="card login-card">
        <h1 className="title">Stay within your planned budget!</h1>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-control">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-control">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className="error-text" role="alert">{error}</p>}

          <button type="submit" className="btn btn-primary">Login</button>
        </form>

        <div className="muted-links">
          <a href="#" aria-disabled>Forgot password</a>
          <span>•</span>
          <a href="#" aria-disabled>Register new users</a>
        </div>
      </div>
    </div>
  )
}

export default Login
