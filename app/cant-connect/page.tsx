"use client";

import { useEffect } from "react";
import { WifiOff } from "lucide-react";

const RETRY_MS = 5000;

// proxy.ts shows this at the address the visitor asked for, so a reload
// returns to that page once Supabase answers again.
export default function CantConnectPage() {
  useEffect(() => {
    const timer = setTimeout(() => window.location.reload(), RETRY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <WifiOff className="h-12 w-12 text-muted-foreground" />
      <h1 className="mt-4 text-2xl font-semibold text-foreground">
        Can&apos;t connect
      </h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        You are still signed in. This page tries again every few seconds.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
