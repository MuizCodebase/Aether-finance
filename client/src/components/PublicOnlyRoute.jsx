import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Spinner from "./Spinner";

// The inverse of ProtectedRoute: a page meant only for signed-out visitors. A
// signed-in person who lands on /login (a bookmark, the back button) is taken to
// the overview instead of being shown a sign-in form for an account they already
// have open.
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <Spinner label="Restoring your session" />;
  if (user) return <Navigate to="/" replace />;

  return children;
}