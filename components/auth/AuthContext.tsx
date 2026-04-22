"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthState {
  user: User | null;
  /** null = still checking, true = profile exists, false = no profile yet */
  hasProfile: boolean | null;
  loading: boolean;
  signingIn: boolean;
  signingUp: boolean;
  changingPassword: boolean;
  sendingReset: boolean;
}

interface AuthActions {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<{ error: string | null }>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
}

type AuthContextValue = AuthState & AuthActions;

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue>({
  user: null,
  hasProfile: null,
  loading: true,
  signingIn: false,
  signingUp: false,
  changingPassword: false,
  sendingReset: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
  changePassword: async () => ({ error: null }),
  sendPasswordReset: async () => ({ error: null }),
});

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [signingUp, setSigningUp] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  async function checkProfile() {
    try {
      await api.get("/candidate-profiles");
      setHasProfile(true);
    } catch {
      setHasProfile(false);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) checkProfile();
      else setHasProfile(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) checkProfile();
      else setHasProfile(false);
    });

    return () => subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * After a successful auth, check if the user has a profile.
   * First-time users → /onboarding, returning users → /dashboard.
   */
  const redirectAfterAuth = useCallback(async () => {
    try {
      await api.get("/candidate-profiles");
      setHasProfile(true);
      router.push("/dashboard");
    } catch {
      setHasProfile(false);
      router.push("/onboarding");
    }
  }, [router]);

  const signIn = useCallback(async (email: string, password: string) => {
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      await redirectAfterAuth();
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not reach authentication server. Check your internet connection." };
    } finally {
      setSigningIn(false);
    }
  }, [redirectAfterAuth]);

  const signUp = useCallback(async (email: string, password: string) => {
    setSigningUp(true);
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      await redirectAfterAuth();
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not reach authentication server. Check your internet connection." };
    } finally {
      setSigningUp(false);
    }
  }, [redirectAfterAuth]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      setUser(null);
      router.push("/auth");
    }
  }, [router]);

  const changePassword = useCallback(async (newPassword: string) => {
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return { error: error?.message ?? null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not reach authentication server. Check your internet connection." };
    } finally {
      setChangingPassword(false);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      return { error: error?.message ?? null };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not reach authentication server. Check your internet connection." };
    } finally {
      setSendingReset(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        hasProfile,
        loading,
        signingIn,
        signingUp,
        changingPassword,
        sendingReset,
        signIn,
        signUp,
        signOut,
        changePassword,
        sendPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth() {
  return useContext(AuthContext);
}
