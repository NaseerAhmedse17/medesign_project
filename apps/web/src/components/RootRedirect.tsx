import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** `/` → `/dashboard` when signed in, otherwise `/login`. */
export function RootRedirect() {
  const { token } = useAuth();
  return <Navigate to={token ? "/dashboard" : "/login"} replace />;
}
