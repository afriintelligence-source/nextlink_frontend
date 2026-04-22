"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";

/**
 * Redirect to /auth if there is no authenticated session.
 * Use this at the top of any protected page component.
 *
 * @example
 * export default function DashboardPage() {
 *   const { user, loading } = useRequireAuth();
 *   if (loading) return null;
 *   return <Dashboard />;
 * }
 */
export function useRequireAuth() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth");
    }
  }, [user, loading, router]);

  return { user, loading };
}
