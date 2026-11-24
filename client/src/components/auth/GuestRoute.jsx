import { Navigate } from "react-router";
import { homePathForRole, useAuth } from "../../context/AuthContext";

// Login/Register are only for logged-out users.
// If already logged in, send them to their own dashboard.
export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to={homePathForRole(user.role)} replace />;

  return children;
}
