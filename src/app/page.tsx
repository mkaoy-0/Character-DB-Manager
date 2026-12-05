// src/app/page.tsx
import type { ReactNode } from "react";
import Link from "next/link";
import HomeAuthButton from "@/components/HomeAuthButton";

type NavCardItem = {
  href: string;
  title: string;
  icon: ReactNode;
};

const NAV_CARDS: NavCardItem[] = [
  {
    href: "/works",
    title: "作品一覧",
    icon: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"
        />
      </svg>
    ),
  },
  {
    href: "/characters",
    title: "キャラクター一覧",
    icon: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1"
        />
        <circle cx="10" cy="7" r="4" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 19v-1a4 4 0 0 0-3-3.87"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 3.13a4 4 0 0 1 0 7.75"
        />
      </svg>
    ),
  },
];

function renderNavCard({ href, title, icon }: NavCardItem) {
  return (
    <Link
      key={href}
      href={href}
      className="group flex items-center justify-between border border-slate-200 rounded-2xl px-5 py-6 sm:px-6 sm:py-7 bg-white hover:bg-slate-50 hover:border-slate-300 shadow-sm transition"
    >
      <div className="flex items-center gap-3.5 sm:gap-4">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition shrink-0">
          {icon}
        </span>
        <h2 className="text-sm md:text-base font-bold text-slate-800">
          {title}
        </h2>
      </div>
      <span className="text-xs text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition shrink-0">
        一覧を見る →
      </span>
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="relative min-h-dvh w-full bg-white text-black flex flex-col justify-between">
      {/* 画面中央揃え */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 md:px-6">
        <div className="w-full max-w-xl md:max-w-2xl space-y-5 sm:space-y-7">
          {/* サイト説明エリア（PCではアイコンが左、中央揃えバランス維持） */}
          <header className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-10 text-center sm:text-left">
            {/* 円形アイコン（スマホを w-24 h-24 に拡大） */}
            <img
              src="/no-image.png"
              alt="創世アーカイブ アイコン"
              className="w-30 h-30 md:w-38 md:h-38 rounded-full object-cover border border-slate-200 shadow-sm shrink-0"
            />

            <div className="space-y-1 sm:space-y-1.5">
              <p className="text-xs font-medium tracking-widest text-slate-400 uppercase">
                tsukuriyo DB
              </p>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight">
                創世アーカイブ
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-snug sm:leading-relaxed">
                オリジナル作品の物語・設定・キャラクターをまとめたデータベース
              </p>
            </div>
          </header>

          {/* ナビゲーションカード（縦並び） */}
          <div className="grid grid-cols-1 gap-3 sm:gap-4">
            {NAV_CARDS.map(renderNavCard)}
          </div>

          {/* カード下・中央にログイン / ログアウトボタン */}
          <div className="flex justify-center pt-1">
            <HomeAuthButton />
          </div>
        </div>
      </main>

      {/* 一番下の薄い・小さい名前表記 */}
      <footer className="w-full py-2.5 px-4 text-center">
        <p className="text-[11px] text-slate-300 tracking-wide">
          &copy; 2026 創世0番街
        </p>
      </footer>
    </div>
  );
}