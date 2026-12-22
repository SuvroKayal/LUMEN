import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAuthStatus,
  fetchCurrentUser,
  logoutStudent,
  signInWithGoogleIdToken,
} from '../services/authService';

const AuthContext = createContext({
  user: null,
  loading: false,
  authConfigured: false,
  authUnavailable: false,
  googleClientId: null,
  authError: null,
  signInWithGoogle: async () => null,
  logout: async () => {},
  refreshAuth: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [authUnavailable, setAuthUnavailable] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(null);
  const [authError, setAuthError] = useState(null);

  const refreshAuth = useCallback(async () => {
    setLoading(true);
    try {
      const status = await fetchAuthStatus();
      const unavailable = Boolean(status.unavailable);
      setAuthUnavailable(unavailable);
      setAuthConfigured(Boolean(status.configured));
      setGoogleClientId(status.googleClientId || null);

      if (unavailable) {
        setUser(null);
        setAuthError('Authentication service is temporarily unavailable.');
        return;
      }

      const me = await fetchCurrentUser();
      if (me.authenticated && me.user) {
        setUser(me.user);
        setAuthError(null);
      } else {
        setUser(null);
        setAuthError(null);
      }
    } catch {
      setAuthUnavailable(true);
      setUser(null);
      setAuthError('Authentication service is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const signInWithGoogle = useCallback(async (idToken) => {
    setAuthError(null);
    const data = await signInWithGoogleIdToken(idToken);
    setUser(data.user || null);
    return data.user || null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutStudent();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authConfigured,
        authUnavailable,
        googleClientId,
        authError,
        signInWithGoogle,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
