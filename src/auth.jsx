import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      if (!getToken()) {
        setLoading(false);
        return;
      }

      try {
        setUser(await api.me());
      } catch {
        setToken(null);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function login(email, password) {
    const result = await api.login(email, password);

    setToken(result.token);
    setUser(await api.me());
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
