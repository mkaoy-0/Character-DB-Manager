// src/components/AdminGuard.tsx
'use client';

import { ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import LoadingScreen from "@/app/components/LoadingScreen";

type AdminGuardProps = {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
};

export default function AdminGuard({
  children,
  backHref = "/works",
  backLabel = "一覧へ戻る",
}: AdminGuardProps) {
  const { isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen message="権限を確認中..." />;
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-white text-black">
        <div className="max-w-sm w-full border rounded-xl p-6 text-center space-y-4 bg-white shadow-sm">
          <p className="text-sm font-bold text-slate-800">
            追加・編集する権限がありません
          </p>
          <p className="text-xs text-gray-500">
            閲覧のみ利用できる状態です。編集する場合はログインしてください。
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <Link
              href={backHref}
              className="text-xs px-3 py-2 rounded-lg bg-black text-white"
            >
              {backLabel}
            </Link>
            <Link
              href="/login"
              className="text-xs px-3 py-2 rounded-lg border border-gray-300 text-gray-700"
            >
              ログイン
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}