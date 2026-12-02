"use client";

import { useAuth } from "@/components/auth-provider";
import { Dashboard } from "@/components/home/dashboard";
import { Welcome } from "@/components/home/welcome";

export default function HomePage() {
  const { user, loading, available } = useAuth();

  if (loading) {
    return (
      <div className="grid gap-10 lg:grid-cols-2" aria-busy="true">
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-lg bg-muted" />
          <div className="h-12 w-60 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }
  // Without Supabase nobody can sign in, so show the app itself.
  if (user || !available) return <Dashboard user={user} />;
  return <Welcome />;
}
