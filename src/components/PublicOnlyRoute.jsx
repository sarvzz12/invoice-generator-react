import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function PublicOnlyRoute({ children }) {
  const { session, loading, isRecoveryMode } = useAuth();

  if (loading) {
    return (
      <div className="auth-loading-screen">
        <div className="spinner" aria-label="Loading session" />
        <p>Checking session…</p>
      </div>
    );
  }

  if (isRecoveryMode) {
    return <Navigate to="/reset-password" replace />;
  }

  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default PublicOnlyRoute;
