import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LogoMark } from "../ui/Logo";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div role="status" className="grid min-h-dvh place-items-center">
        <LogoMark className="size-12 animate-pulse" />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
