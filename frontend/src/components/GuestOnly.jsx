import { Navigate, Outlet } from "react-router-dom";
import { homeFor } from "../lib/roles.js";

// Log in and sign up are for visitors. Someone logged in goes to their start page, which is also
// how a successful login leaves the form
function GuestOnly({ account }) {
  return account ? <Navigate to={homeFor(account.role)} replace /> : <Outlet />;
}

export default GuestOnly;
