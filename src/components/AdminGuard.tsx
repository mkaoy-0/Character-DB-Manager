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

const actionButtonClass =
  "inline-flex items-center justify-center min-w-[104px] h-8 px-3 rounded-lg text-xs font-medium leading-none transition-colors whitespace-nowrap";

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
          <div className="flex justify-center items-center gap-2 pt-1">
            <Link
              href={backHref}
              className={`${actionButtonClass} bg-black text-white hover:bg-slate-800`}
            >
              {backLabel}
            </Link>
            <Link
              href="/login"
              className={`${actionButtonClass} border border-gray-300 text-gray-700 hover:bg-slate-50`}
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