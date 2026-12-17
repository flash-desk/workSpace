import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// roles (optional): e.g. roles={["owner"]}. Signed-in users without a matching role go Home.
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="d-flex vh-100 align-items-center justify-content-center"><div className="spinner-border" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
