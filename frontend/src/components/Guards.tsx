import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/primitives";

const Loading = () => <div className="mx-auto max-w-5xl space-y-4 p-6"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-40" /></div>;

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  return user ? <Outlet /> : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}

// UI convenience only: every admin API independently enforces the admin role on the server.
export function AdminRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return user.role === "admin" ? <Outlet /> : <Navigate to="/403" replace />;
}
