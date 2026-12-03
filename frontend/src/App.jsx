import { Route, Routes } from "react-router-dom";
import GuestOnly from "./components/GuestOnly.jsx";
import RequireRole from "./components/RequireRole.jsx";
import { useAccount } from "./hooks/useAccount.js";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import Play from "./pages/Play.jsx";
import RoundSummary from "./pages/RoundSummary.jsx";
import SignUp from "./pages/SignUp.jsx";
import "./App.css";

// The pages, and the account they share
function App() {
  const { account, accountLoaded, refreshAccount, login, signUp, logout } = useAccount();

  // Until /me answers, it isn't known who is logged in, so no page can be chosen
  if (!accountLoaded) return null;

  return (
    <Routes>
      <Route element={<GuestOnly account={account} />}>
        <Route path="/login" element={<Login login={login} />} />
        <Route path="/sign-up" element={<SignUp signUp={signUp} />} />
      </Route>
      <Route element={<RequireRole account={account} role="user" />}>
        <Route path="/" element={<Home account={account} refreshAccount={refreshAccount} logout={logout} />} />
        <Route path="/play" element={<Play account={account} />} />
        <Route path="/rounds/:id" element={<RoundSummary account={account} refreshAccount={refreshAccount} />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
