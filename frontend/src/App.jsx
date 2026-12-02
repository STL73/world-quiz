import { Route, Routes } from "react-router-dom";
import GuestOnly from "./components/GuestOnly.jsx";
import { useAccount } from "./hooks/useAccount.js";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import SignUp from "./pages/SignUp.jsx";
import "./App.css";

// The pages, and the account they share
function App() {
  const { account, accountLoaded, login, signUp } = useAccount();

  // Until /me answers, it isn't known who is logged in, so no page can be chosen
  if (!accountLoaded) return null;

  return (
    <Routes>
      <Route element={<GuestOnly account={account} />}>
        <Route path="/login" element={<Login login={login} />} />
        <Route path="/sign-up" element={<SignUp signUp={signUp} />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
