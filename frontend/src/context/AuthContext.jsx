import { createContext, useContext, useEffect, useState } from 'react';
import { fetchCurrentUser, loginAccount, registerAccount } from '../services/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'tanilereng_auth_token';

function readStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(readStoredToken()));

  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    let active = true;
    fetchCurrentUser(token)
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(TOKEN_KEY);
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function login({ email, password, rememberMe }) {
    const res = await loginAccount({ email, password, rememberMe });
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, res.token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, res.token);
      localStorage.removeItem(TOKEN_KEY);
    }
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  async function register(payload) {
    const res = await registerAccount(payload);
    sessionStorage.setItem(TOKEN_KEY, res.token);
    localStorage.removeItem(TOKEN_KEY);
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
