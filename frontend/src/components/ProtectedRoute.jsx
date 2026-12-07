import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, checked } = useAuth();
  if (!checked || user === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#0B2D4A]/20 border-t-[#0B2D4A] animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/admin" replace />;
  return children;
}
