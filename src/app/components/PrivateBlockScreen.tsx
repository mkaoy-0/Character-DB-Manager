// src/app/components/PrivateBlockScreen.tsx

'use client';

import AuthTopBar from "@/components/AuthTopBar";

type PrivateBlockScreenProps = {
    str: string;
    backToPage: () => void;
};

export default function PrivateBlockScreen({
    str,
    backToPage,
}: PrivateBlockScreenProps) {
    return (
        <div className="relative min-h-screen w-full bg-white text-black">
            <div className="absolute top-10 right-6 md:right-6 z-20">
                <AuthTopBar />
            </div>
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-slate-50 rounded-3xl p-8 text-center shadow-sm border border-slate-200">
                    <p className="text-lg font-medium text-slate-800">
                        この{str}は現在非公開です
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                        公開設定がオフになっているため、閲覧できません。
                    </p>
                    <button
                        type="button"
                        onClick={backToPage}
                        className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                        {str}一覧へ戻る
                    </button>
                </div>
            </main>
        </div>
    );
}

// 非公開作品・キャラの先頭に表示するバナー
export function PrivateBanner() {
    return (
        <div className="mb-6 px-4 py-2.5 md:py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center justify-between">
            <span>管理者のみ表示中：この作品は現在非公開に設定されています。</span>
        </div>
    )
};
