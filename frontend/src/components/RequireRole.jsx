import { Navigate, Outlet } from "react-router-dom";
import { homeFor } from "../lib/roles.js";

// Shows its pages only to one role: a visitor goes to log in, the other role to its own start
// page. The API checks the role again on every request
function RequireRole({ account, role }) {
  if (!account) return <Navigate to="/login" replace />;
  if (account.role !== role) return <Navigate to={homeFor(account.role)} replace />;
  return <Outlet />;
}

export default RequireRole;
