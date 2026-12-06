import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setCsrf, type User } from "@/lib/api";

interface AuthCtx {
  user: User | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>; setUser: (u: User) => void;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ user: User; csrf_token: string }>("/users/me")
      .then((r) => { setCsrf(r.csrf_token); setUser(r.user); })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ user: User; csrf_token: string }>("/auth/login", { json: { email, password } });
    setCsrf(r.csrf_token); setUser(r.user);
  }, []);
  const register = useCallback(async (name: string, email: string, password: string) => {
    await api("/auth/register", { json: { name, email, password } });
    await login(email, password);
  }, [login]);
  const logout = useCallback(async () => {
    try { await api("/auth/logout", { method: "POST" }); } finally { setCsrf(null); setUser(null); }
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, setUser }), [user, loading, login, register, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
