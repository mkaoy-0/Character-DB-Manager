// src/app/page.tsx
import Link from "next/link";
import AuthTopBar from "@/components/AuthTopBar";

export default function HomePage() {
  return (
    <div className="relative min-h-screen w-full bg-white text-black flex flex-col">
      {/* 右上のログイン / ログアウト */}
      <div className="absolute top-3 right-4 md:right-6 z-20">
        <AuthTopBar />
      </div>

      {/* メインコンテンツ */}
      <main className="flex-1 flex items-center justify-center px-4 py-16 md:px-6">
        <div className="w-full max-w-2xl space-y-10">
          {/* サイト説明エリア */}
          <header className="space-y-3 text-center sm:text-left">
            <p className="text-xs font-medium tracking-widest text-slate-400 uppercase">
              tsukuriyo DB
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight">
              創世アーカイブ
            </h1>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              オリジナル作品の物語・設定・キャラクターをまとめたデータベース
            </p>
          </header>

          {/* ナビゲーションカード */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/works"
              className="group block border border-slate-200 rounded-2xl p-6 bg-white hover:bg-slate-50 hover:border-slate-300 shadow-sm transition"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20" />
                  </svg>
                </span>
                <span className="text-xs text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition">
                  一覧を見る →
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-1">作品一覧</h2>
            </Link>

            <Link
              href="/characters"
              className="group block border border-slate-200 rounded-2xl p-6 bg-white hover:bg-slate-50 hover:border-slate-300 shadow-sm transition"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition">
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1" />
                    <circle cx="10" cy="7" r="4" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 19v-1a4 4 0 0 0-3-3.87" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </span>
                <span className="text-xs text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition">
                  一覧を見る →
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-800 mb-1">キャラクター一覧</h2>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}