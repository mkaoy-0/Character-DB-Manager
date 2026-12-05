// src/app/components/PrivateBlockScreen.tsx
'use client';

import Link from "next/link";

type PrivateBlockScreenProps = {
  str: string;
  backToPage: () => void;
};

const actionButtonClass =
  "inline-flex items-center justify-center min-w-[104px] h-8 px-3 rounded-lg text-xs font-medium leading-none transition-colors whitespace-nowrap";

export default function PrivateBlockScreen({
  str,
  backToPage,
}: PrivateBlockScreenProps) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-white text-black">
      <div className="max-w-sm w-full border rounded-xl p-6 text-center space-y-4 bg-white shadow-sm">
        <p className="text-sm font-bold text-slate-800">
          この{str}は現在非公開です
        </p>
        <p className="text-xs text-gray-500">
          公開設定がオフになっているため、閲覧できません。
        </p>
        <div className="flex justify-center items-center gap-2 pt-1">
          <button
            type="button"
            onClick={backToPage}
            className={`${actionButtonClass} bg-black text-white hover:bg-slate-800 cursor-pointer`}
          >
            {str}一覧へ戻る
          </button>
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

// 非公開作品・キャラの先頭に表示するバナー
export function PrivateBanner() {
  return (
    <div className="mb-6 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center justify-between">
      <span>管理者のみ表示中：この作品は現在非公開に設定されています。</span>
    </div>
  );
}