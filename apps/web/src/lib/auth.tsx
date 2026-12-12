"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "./api";
import type { Me, User } from "./types";

interface AuthCtx {
  me: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const token = tokenStore.get();
    const result = token ? await api<Me>("/auth/me").catch(() => null) : null;
    setMe(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void loadMe(), 0);
    return () => clearTimeout(t);
  }, [loadMe]);

  const handleToken = async (r: { access_token: string; user: User }) => {
    tokenStore.set(r.access_token);
    setLoading(true);
    await loadMe();
  };

  const value: AuthCtx = {
    me,
    loading,
    login: async (email, password) =>
      handleToken(await api("/auth/login", { method: "POST", json: { email, password } })),
    register: async (email, password, name) =>
      handleToken(await api("/auth/register", { method: "POST", json: { email, password, name } })),
    logout: () => {
      tokenStore.clear();
      setMe(null);
      window.location.assign("/login");
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
