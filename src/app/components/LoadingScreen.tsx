// src/app/components/LoadingScreen.tsx
'use client';

interface LoadingScreenProps {
    message?: string; // 「読み込み中...」の文字を自由に変えられるようにする（省略時は読み込み中...）
}

export default function LoadingScreen({ message = "読み込み中..." }: LoadingScreenProps) {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
            {/* クルクル回るスピナー */}
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin shadow-sm" />
            
            {/* メッセージ */}
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tracking-wider">
                {message}
            </p>
        </div>
    );
}