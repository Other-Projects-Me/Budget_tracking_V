// Centralized API service using axios with JWT handling and standardized error propagation
// Follows prompts/1_prompt.md and prompts/0_promptGuidelines.md

import axios from "axios";

// Storage key for JWT
export const TOKEN_STORAGE_KEY = "jwt";

// Resolve baseURL from environment, allow empty string fallback (relative requests)
const envBaseUrl = String(import.meta.env?.VITE_API_BASE_URL || "").trim();
const baseURL = envBaseUrl || "http://localhost:5066"; // Fallback for dev per prompts/3_Debug.md
if (!envBaseUrl) {
  console.warn("VITE_API_BASE_URL is not set; falling back to http://localhost:5066 (http). Update your .env for other environments.");
}
console.log("API Base URL:", baseURL);

// Create a pre-configured axios instance
const api = axios.create({
  baseURL,
  // You may add default headers here if required
});

// Request interceptor: Attach JWT if present
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (token) {
        // Ensure headers object exists
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // localStorage access may fail in some environments; ignore silently
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Normalize API errors to a clean Error(message)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network errors (no response)
    if (!error?.response) {
      return Promise.reject(new Error("Network error. Please try again."));
    }

    const { status, data } = error.response || {};
    let message = `Request failed with status ${status}`;

    // Handle ASP.NET Core ProblemDetails or string responses
    if (data) {
      if (typeof data === 'string' && data.trim()) {
        message = data.trim();
      } else if (typeof data === 'object') {
        if (typeof data.message === 'string' && data.message.trim()) {
          message = data.message.trim();
        } else if (typeof data.title === 'string' && data.title.trim()) {
          message = data.title.trim();
        } else if (data.errors && typeof data.errors === 'object') {
          const firstKey = Object.keys(data.errors)[0];
          const errArr = firstKey ? data.errors[firstKey] : null;
          if (Array.isArray(errArr) && errArr[0]) {
            message = String(errArr[0]);
          }
        }
      }
    }

    if (status === 401 && !message) {
      message = 'Unauthorized. Please log in again.';
    }

    return Promise.reject(new Error(message));
  }
);

// Auth APIs
export async function login(email, password) {
  const res = await api.post("/api/auth/login", { email, password });
  const raw = res.data || {};
  const token = raw.token ?? raw.Token ?? raw.access_token ?? raw.accessToken ?? null;
  if (token) {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch (e) {
      // If storage fails (e.g., private mode), still return data
    }
  }
  return { token };
}

export function logout() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (e) {
    // ignore
  }
}

// Payment Requests APIs
export async function getPendingPaymentRequests() {
  const res = await api.get('/api/payment-requests/pending')
  return res.data || []
}

export async function createPaymentRequest(requestData) {
  if (!requestData || typeof requestData !== 'object') throw new Error('Invalid request data')
  const { accountId, requesterId, amount, remarks } = requestData
  if (!accountId) throw new Error('Account is required')
  if (!requesterId) throw new Error('Requester is required')
  const amt = Number(amount)
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Amount must be a positive number')
  const payload = { accountId, requesterId, amount: amt, remarks: remarks ?? '' }
  const res = await api.post('/api/payment-requests', payload)
  return res.data
}

// Accounts APIs
export async function getAllAccounts() {
  const res = await api.get('/api/accounts')
  return res.data || []
}

// Users API (for role management UI)
export async function getUsers() {
  const res = await api.get('/api/users')
  return Array.isArray(res.data) ? res.data : []
}

// Role management: Account Managers
export async function assignAccountManager(userId, accountId) {
  if (!userId || !accountId) throw new Error('userId and accountId are required')
  const payload = { userId: Number(userId), accountId: Number(accountId) }
  const res = await api.post('/api/roles/account-managers', payload)
  return res.data
}

export async function removeAccountManager(userId, accountId) {
  if (!userId || !accountId) throw new Error('userId and accountId are required')
  const payload = { userId: Number(userId), accountId: Number(accountId) }
  const res = await api.delete('/api/roles/account-managers', { data: payload })
  return res.data
}

export async function getProjectAccounts(projectId) {
  if (!projectId) throw new Error('projectId is required')
  const res = await api.get(`/api/projects/${projectId}/accounts`)
  return res.data || []
}

export async function createAccount(projectId, accountData) {
  if (!projectId) throw new Error('projectId is required')
  if (!accountData || typeof accountData !== 'object') throw new Error('Invalid account data')
  const { name, balance } = accountData
  const bal = Number(balance)
  if (!name || !name.trim()) throw new Error('Account name is required')
  if (!Number.isFinite(bal)) throw new Error('Balance must be a number')
  const payload = { name: name.trim(), balance: bal }
  const res = await api.post(`/api/projects/${projectId}/accounts`, payload)
  return res.data
}

export async function processPaymentRequest(requestId, action) {
  if (!requestId) throw new Error('Missing requestId')
  if (action !== 'approve' && action !== 'reject') throw new Error('Action must be approve or reject')
  const res = await api.post(`/api/payment-requests/${requestId}/process`, { action })
  return res.data
}

// New: direct withdrawal per prompts/1_prompt.md
export async function makeWithdrawal(accountId, amount, remarks) {
  if (!accountId) throw new Error('Missing accountId')
  const amt = Number(amount)
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Amount must be a positive number')
  const res = await api.post('/api/transactions/withdraw', { accountId, amount: amt, remarks })
  return res.data
}

// Direct Transactions APIs
export async function makeDeposit(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid deposit data')
  const accountId = Number(data.accountId)
  const amt = Number(data.amount)
  const remarks = (data.remarks ?? '').toString().trim()
  if (!Number.isFinite(accountId) || accountId <= 0) throw new Error('Valid accountId is required')
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Amount must be a positive number')
  if (!remarks) throw new Error('Remarks are required')
  const res = await api.post('/api/transactions/deposit', { accountId, amount: amt, remarks })
  return res.data
}

export async function makePayment(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid payment data')
  const fromAccountId = Number(data.fromAccountId)
  const toAccountId = Number(data.toAccountId)
  const amt = Number(data.amount)
  const remarks = (data.remarks ?? '').toString().trim()
  if (!Number.isFinite(fromAccountId) || fromAccountId <= 0) throw new Error('Valid fromAccountId is required')
  if (!Number.isFinite(toAccountId) || toAccountId <= 0) throw new Error('Valid toAccountId is required')
  if (fromAccountId === toAccountId) throw new Error('From and To accounts must be different')
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Amount must be a positive number')
  if (!remarks) throw new Error('Remarks are required')
  const res = await api.post('/api/transactions/pay', { fromAccountId, toAccountId, amount: amt, remarks })
  return res.data
}

export async function getProjectTransactions(projectId) {
  if (!projectId) throw new Error('projectId is required')
  const res = await api.get(`/api/projects/${projectId}/transactions`)
  return Array.isArray(res.data) ? res.data : []
}

// Projects APIs
// Projects APIs
export async function getProjects() {
  const res = await api.get('/api/projects')
  return res.data || []
}

export async function getProjectDetails(projectId) {
  if (!projectId) throw new Error('projectId is required')
  const res = await api.get(`/api/projects/${projectId}`)
  return res.data
}

export async function createProject(projectData) {
  if (!projectData || typeof projectData !== 'object') throw new Error('Invalid project data')
  const { name, totalBudget, status } = projectData
  const amt = Number(totalBudget)
  if (!name || !name.trim()) throw new Error('Project name is required')
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Total budget must be a positive number')
  const payload = { name: name.trim(), totalBudget: amt, status: status ?? 'Active' }
  const res = await api.post('/api/projects', payload)
  return res.data
}

export async function updateProject(projectId, projectData) {
  if (!projectId) throw new Error('projectId is required')
  if (!projectData || typeof projectData !== 'object') throw new Error('Invalid project data')
  const { name, totalBudget, status } = projectData
  const amt = Number(totalBudget)
  if (!name || !name.trim()) throw new Error('Project name is required')
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Total budget must be a positive number')
  const payload = { id: projectId, name: name.trim(), totalBudget: amt, status: status ?? 'Active' }
  const res = await api.put(`/api/projects/${projectId}`, payload)
  return res.data
}

export async function deleteProject(projectId) {
  if (!projectId) throw new Error('projectId is required')
  const res = await api.delete(`/api/projects/${projectId}`)
  return res.data
}

// Accounts API
export async function updateAccount(projectId, accountId, accountData) {
  const url = `/api/projects/${encodeURIComponent(projectId)}/accounts/${encodeURIComponent(accountId)}`
  const payload = { name: accountData?.name, balance: Number(accountData?.balance) }
  await api.put(url, payload)
}

export async function deleteAccount(projectId, accountId) {
  const url = `/api/projects/${encodeURIComponent(projectId)}/accounts/${encodeURIComponent(accountId)}`
  await api.delete(url)
}

export default api;
