import { useMemo } from "react";
import { Routes, Route, Navigate, Outlet, useNavigate } from "react-router-dom";
import Login from "./components/Login";
import AdminDashboard from "./components/AdminDashboard";
import ManagerDashboard from "./components/ManagerDashboard";
import AccountsPage from "./pages/AccountsPage";
import Navbar from "./components/Navbar";
import ProjectsPage from "./pages/ProjectsPage";
import TransactionsPage from "./pages/TransactionsPage";
// import PaymentRequestsPage from "./pages/PaymentRequestsPage";
import Homescreen from "./pages/Homescreen";
// import AccountsPage from './pages/AccountsPage'
import db from "./data/db1.json";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

function ProtectedLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };
  return (
    <>
      <Navbar onLogout={handleLogout} />
      <Outlet />
    </>
  );
}

function App() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading } = useAuth();
  console.log("User for routing check:", user);

  // Normalize role to be case/whitespace/punctuation insensitive
  const isAdminRole = (() => {
    const norm = (user?.role || "").toLowerCase().replace(/[^a-z]/g, "");
    return norm === "superadmin" || norm === "projectadmin";
  })();

  const selectedProjectId = 1; // Placeholder/assumption until selection UI is built

  const accountsElement = useMemo(
    () =>
      user?.role === "Project Admin" ? (
        <AdminDashboard user={user} users={db.users} projects={db.projects} accounts={db.accounts} />
      ) : (
        <ManagerDashboard user={user} />
      ),
    [user]
  );

  if (isLoading) {
    return (
      <div className="full-viewport-center">
        <div className="card login-card">
          <p className="muted">Loading session...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login onSuccess={() => navigate("/")} /> : <Navigate to="/" replace />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <ProtectedLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Homescreen user={user} />} />
        <Route path="projects" element={<ProjectsPage selectedProjectId={selectedProjectId} db={db} />} />
        <Route path="accounts" element={isAdminRole ? <AccountsPage /> : <ManagerDashboard user={user} />} />
        <Route path="transactions" element={isAdminRole ? <TransactionsPage /> : <Navigate to="/" replace />} />
        {/* Payment Requests route removed per new prompt */}
      </Route>

      <Route path="*" element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />} />
    </Routes>
  );
}

export default App;
