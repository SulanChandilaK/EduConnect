import { Navigate, useLocation } from "react-router";
import { homePathForRole, useAuth } from "../../context/AuthContext";

/**
 * <ProtectedRoute roles={["student"]}>...</ProtectedRoute>
 * - not logged in        -> /login
 * - wrong role for page  -> that user's own dashboard
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePathForRole(user.role)} replace />;
  }

  return children;
}
