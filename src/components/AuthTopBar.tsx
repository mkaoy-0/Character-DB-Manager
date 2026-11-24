// src/components/AuthTopBar.tsx
'use client';

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AuthTopBar() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isLoading) return null;

  return (
    <div>
      {isLoggedIn ? (
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className="text-xs text-gray-500 hover:text-gray-800 border border-gray-200 rounded-md px-2.5 py-1 bg-white/90 transition disabled:opacity-50"
        >
          {isSigningOut ? "ログアウト中..." : "ログアウト"}
        </button>
      ) : (
        <Link
          href="/login"
          className="text-xs text-gray-400 hover:text-gray-700 border border-gray-200 rounded-md px-2.5 py-1 bg-white/90 transition"
        >
          ログイン
        </Link>
      )}
    </div>
  );
}