import type { JSX } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function PublicRoute({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  if (user && user.user.role === "super_admin") {
    return <Navigate to="/super-admin/users" replace />;
  } else if(user && user.user.role !== "super_admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
