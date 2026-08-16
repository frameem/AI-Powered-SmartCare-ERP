import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api, getStoredToken, getStoredUser, setStoredAuth, clearStoredAuth } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  mustChangePassword: boolean;
  setMustChangePassword: (val: boolean) => void;
  login: (credentials: { username?: string; email?: string; password: string }) => Promise<User>;
  logout: () => void;
  updateUserSession: (updatedUser: Partial<User>) => void;
  hasPermission: (permission: string, moduleAction?: string) => boolean;
  hasModuleAccess: (moduleKey: string) => boolean;
  dbStatus: { connected: boolean; host?: string; name?: string; checked: boolean };
  refreshDbStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState(true);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; host?: string; name?: string; checked: boolean }>({
    connected: false,
    checked: false,
  });

  const refreshDbStatus = async () => {
    try {
      const res = await api.checkHealth();
      setDbStatus({
        connected: res?.database?.connected ?? true,
        host: res?.database?.host,
        name: res?.database?.name,
        checked: true,
      });
    } catch {
      setDbStatus({ connected: false, checked: true });
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      await refreshDbStatus();
      const existingToken = getStoredToken();
      if (existingToken) {
        try {
          const profile = await api.getProfile();
          if (profile && profile.user) {
            setUser(profile.user);
            setStoredAuth(existingToken, profile.user);
            if (profile.user.mustChangePassword || profile.user.isDefaultPassword) {
              setMustChangePassword(true);
            }
          } else {
            clearStoredAuth();
            setUser(null);
            setToken(null);
          }
        } catch {
          // Token expired or invalid: reset session to require explicit login
          clearStoredAuth();
          setUser(null);
          setToken(null);
        }
      } else {
        clearStoredAuth();
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (credentials: { username?: string; email?: string; password: string }): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.login(credentials);
      setToken(res.token);
      setUser(res.user);
      setStoredAuth(res.token, res.user);
      if (res.mustChangePassword || res.user.mustChangePassword || res.user.isDefaultPassword) {
        setMustChangePassword(true);
      } else {
        setMustChangePassword(false);
      }
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await api.logout().catch(() => {});
      }
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
    setMustChangePassword(false);
    clearStoredAuth();
  };

  const updateUserSession = (updatedUser: Partial<User>) => {
    if (!user) return;
    const merged = { ...user, ...updatedUser };
    setUser(merged);
    if (token) {
      setStoredAuth(token, merged);
    }
  };

  const hasPermission = (permission: string, moduleAction?: string): boolean => {
    if (!user) return false;

    // Super Admin has master access to every module and function
    if (user.role === 'Super Admin') return true;

    // Wildcard permissions
    if (user.permissions?.includes('*')) return true;
    if (user.permissions?.includes(permission)) return true;

    const [moduleName, action] = permission.split('.');
    const checkAction = moduleAction || action || 'view';

    // Check granular module permissions
    if (user.modulePermissions) {
      const modPerms: any = user.modulePermissions[moduleName] || user.modulePermissions[moduleName.toLowerCase()];
      if (modPerms) {
        if (modPerms[checkAction] || modPerms.manage || modPerms.view) {
          return true;
        }
      }
    }

    // Check temporary access if within date range
    if (user.temporaryAccess && user.temporaryAccess.length > 0) {
      const now = new Date();
      const temp = user.temporaryAccess.find(
        (t) =>
          t.active &&
          t.module.toLowerCase() === moduleName.toLowerCase() &&
          new Date(t.validFrom) <= now &&
          new Date(t.validTo) >= now
      );
      if (temp && (temp.permissions.includes(checkAction) || temp.permissions.includes('*'))) {
        return true;
      }
    }

    // Module-level wildcard
    if (user.permissions?.includes(`${moduleName}.*`)) return true;

    return false;
  };

  const hasModuleAccess = (moduleKey: string): boolean => {
    if (!user) return false;
    if (user.role === 'Super Admin') return true;

    const key = moduleKey.toLowerCase();
    if (user.modulePermissions) {
      const mod = user.modulePermissions[key];
      if (mod && (mod.view || mod.manage || mod.create || mod.edit)) return true;
    }

    if (user.temporaryAccess && user.temporaryAccess.length > 0) {
      const now = new Date();
      const temp = user.temporaryAccess.find(
        (t) => t.active && t.module.toLowerCase() === key && new Date(t.validFrom) <= now && new Date(t.validTo) >= now
      );
      if (temp) return true;
    }

    return hasPermission(`${key}.view`) || hasPermission(`${key}.manage`);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        mustChangePassword,
        setMustChangePassword,
        login,
        logout,
        updateUserSession,
        hasPermission,
        hasModuleAccess,
        dbStatus,
        refreshDbStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
