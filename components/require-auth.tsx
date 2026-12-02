"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { SignInButton } from "@/components/account-menu";
import { EmptyPanel } from "@/components/empty-panel";

/**
 * Shows children only to signed-in users. This is a UX gate: the data itself
 * is protected by Supabase RLS. When Supabase is not configured (local dev
 * without env vars) nobody can sign in, so the gate lets everything through.
 */
export function RequireAuth({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) {
  const { user, loading, available } = useAuth();

  if (!available) return <>{children}</>;
  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Checking your sign-in">
        <div className="h-9 w-48 animate-pulse rounded-full bg-muted" />
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }
  if (!user) {
    return (
      <EmptyPanel
        icon={LockKeyhole}
        title={title}
        body={body}
        action={
          <div className="flex flex-col items-center gap-3">
            <SignInButton size="lg" variant="default" />
            <Link href="/" className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              See what 2Dinteract does first
            </Link>
          </div>
        }
      />
    );
  }
  return <>{children}</>;
}
