import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authService from "../services/authService";
import { connectSocket, disconnectSocket } from "../services/socketService";
import { setStoredToken } from "../config/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user) {
      connectSocket();
    } else {
      disconnectSocket();
    }
  }, [user]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    if (data.token) setStoredToken(data.token);
    setUser(data.user || null);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.registerUser(payload);
    if (data.token) setStoredToken(data.token);
    setUser(data.user || null);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear client state even if server cookie already expired
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  };

  const role = (user?.role || "user").toLowerCase();
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || isSuperAdmin;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];

  const hasPermission = useCallback(
    (perm) => isSuperAdmin || permissions.includes(perm),
    [isSuperAdmin, permissions]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isSuperAdmin,
        permissions,
        hasPermission,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
