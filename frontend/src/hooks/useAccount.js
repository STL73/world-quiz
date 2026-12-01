import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api.js";

// The logged-in account from /auth/me, or null, and the handlers that change it. Each handler
// throws the ApiError for its form to show
export function useAccount() {
  const [account, setAccount] = useState(null);
  // Nothing is shown until /me answers, so a refresh doesn't flash the log in page first
  const [accountLoaded, setAccountLoaded] = useState(false);

  // Only a 401 means logged out. A dropped connection keeps the account the tab already has
  const refreshAccount = useCallback(
    () =>
      api("/auth/me")
        .then(({ data }) => setAccount(data))
        .catch((error) => {
          if (error.status === 401) setAccount(null);
        }),
    [],
  );

  useEffect(() => {
    refreshAccount().finally(() => setAccountLoaded(true));
  }, [refreshAccount]);

  async function login(fields) {
    const { data } = await api("/auth/login", { method: "POST", body: fields });
    setAccount(data);
  }

  async function signUp(fields) {
    const { data } = await api("/auth/sign-up", { method: "POST", body: fields });
    setAccount(data);
  }

  // The tab logs out even if the request fails; the server's session then just expires
  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setAccount(null);
  }

  return { account, accountLoaded, refreshAccount, login, signUp, logout };
}
