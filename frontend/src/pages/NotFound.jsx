import { Link } from "react-router-dom";
import Screen from "../components/Screen.jsx";

// Any address the app doesn't have
function NotFound() {
  return (
    <Screen className="justify-center text-center">
      <p className="font-display text-[52px] font-bold text-teal">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold">This page isn't on the map</h1>
      <p className="mt-2 text-muted">The address may be mistyped, or the page has moved.</p>
      <Link to="/" className="mt-6 font-semibold text-teal">
        Back to the start
      </Link>
    </Screen>
  );
}

export default NotFound;
