"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/AuthContext";
import { LayoutDashboard } from "lucide-react";

export function Navbar() {
  const { user, hasProfile } = useAuth();

  const loggedIn = !!user;
  const needsOnboarding = loggedIn && hasProfile === false;
  const hasDashboard = loggedIn && hasProfile === true;

  return (
    <div className="fixed top-4 md:top-6 left-0 right-0 z-50 flex justify-center px-4">
      <nav className="flex items-center justify-between w-full max-w-5xl bg-black/95 backdrop-blur-sm text-white px-4 md:px-6 py-3 rounded-full shadow-2xl border border-white/10">
        {/* Logo */}
        <Link href="/" className="text-lg md:text-xl font-bold tracking-tight flex items-center gap-2">
          <span className="text-white">Nextlink</span>
        </Link>

        {/* Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300 absolute left-1/2 -translate-x-1/2">
          <Link href="#features" className="hover:text-white transition-colors">
            Features
          </Link>
        </div>

        {/* CTA */}
        <div className="flex items-center gap-2">
          {/* "Get started" always visible — destination changes based on auth state */}
          <Link href={needsOnboarding ? "/onboarding" : "/create"}>
            <Button
              size="sm"
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 md:px-6 h-9 border-0"
            >
              {needsOnboarding ? "Get started" : <>Get started <span className="hidden sm:inline ml-1">free</span></>}
            </Button>
          </Link>

          {/* Dashboard — only when onboarding is complete */}
          {hasDashboard && (
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full text-slate-300 hover:text-white hover:bg-white/10 font-medium px-4 h-9 gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
            </Link>
          )}

          {/* Sign in — only when logged out */}
          {!loggedIn && (
            <Link href="/auth">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full text-slate-300 hover:text-white hover:bg-white/10 font-medium px-4 h-9"
              >
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
