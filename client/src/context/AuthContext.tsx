import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";
import Cookies from "js-cookie";
import type { AuthUser } from "../types";
import { API } from "../api";

interface AuthContextValue {
  user: AuthUser | null;
  login: (token: string) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const decode = (token: string): AuthUser | null => {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part));
    if (!payload.role) {
      Cookies.remove("token");
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

// The token is signed with { expiresIn: "7d" }, so this is only a keepalive.
// A 15s poll spent 60 of the 100 req/15min global rate-limit budget on
// background traffic and got users logged out when the limiter tripped.
const REFRESH_INTERVAL_MS = 300_000; // 5 minutes

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const token = Cookies.get("token");
    return token ? decode(token) : null;
  });

  const login = (token: string) => {
    Cookies.set("token", token, { expires: 7 });
    setUser(decode(token));
  };

  const logout = () => {
    Cookies.remove("token");
    setUser(null);
  };

  const refreshUser = async () => {
    if (!Cookies.get("token")) return;
    try {
      const res = await API.get("/auth/refresh-token");
      login(res.data.token);
    } catch (err) {
      // Only a 401 means the token is genuinely no longer good. A 429 (rate
      // limited) or a dropped connection says nothing about the session, so
      // signing the user out here would evict people at random.
      const status = (err as { response?: { status?: number } }).response?.status;
      if (status === 401) logout();
    }
  };

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(refreshUser, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};