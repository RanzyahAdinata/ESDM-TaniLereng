import { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginAccount,
  registerAccount,
  updateUserProfile,
  updateUserPassword,
} from '../services/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'tanilereng_auth_token';
const USER_KEY = 'tanilereng_auth_user';

function readStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSession(token, user, rememberMe) {
  const target = rememberMe ? localStorage : sessionStorage;
  const other = rememberMe ? sessionStorage : localStorage;
  target.setItem(TOKEN_KEY, token);
  if (user) {
    target.setItem(USER_KEY, JSON.stringify(user));
  }
  other.removeItem(TOKEN_KEY);
  other.removeItem(USER_KEY);
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(readStoredToken() && !readStoredUser()));

  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    let active = true;

    async function verifySession() {
      // Offline-first: keep existing session intact when device has no internet
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await fetchCurrentUser(token);
        if (active && res?.user) {
          setUser(res.user);
          const isPersistent = Boolean(localStorage.getItem(TOKEN_KEY));
          persistSession(token, res.user, isPersistent);
        }
      } catch (err) {
        // ONLY log out if server explicitly rejects token (401/403).
        // Network/offline failures preserve the active offline session!
        if (active && (err?.status === 401 || err?.status === 403)) {
          clearSession();
          setToken('');
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();

    const handleBackOnline = () => verifySession();
    window.addEventListener('online', handleBackOnline);
    return () => {
      active = false;
      window.removeEventListener('online', handleBackOnline);
    };
  }, [token]);

  async function login({ email, password, rememberMe }) {
    const res = await loginAccount({ email, password, rememberMe });
    persistSession(res.token, res.user, Boolean(rememberMe));
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  async function register(payload) {
    const res = await registerAccount(payload);
    // Keep newly registered user signed in across offline field trips
    persistSession(res.token, res.user, true);
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  async function updateProfile(payload) {
    if (!token) throw new Error('Sesi login tidak ditemukan.');
    const res = await updateUserProfile(token, payload);
    if (res?.user) {
      setUser(res.user);
      const isPersistent = Boolean(localStorage.getItem(TOKEN_KEY));
      persistSession(token, res.user, isPersistent);
    }
    return res;
  }

  async function changePassword(payload) {
    if (!token) throw new Error('Sesi login tidak ditemukan.');
    return updateUserPassword(token, payload);
  }

  function logout() {
    clearSession();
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
        updateProfile,
        changePassword,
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
