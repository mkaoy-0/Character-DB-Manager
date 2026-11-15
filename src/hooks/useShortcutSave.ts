// src/hooks/useShortcutSave.ts
'use client';

import { useEffect } from 'react';

interface UseShortcutSaveProps {
    onSave: () => void; // ショートカットが押されたときに実行したい処理
    enabled?: boolean;  // 有効・無効を切り替えたいとき用（オプショナル）
}

export function useShortcutSave({ onSave, enabled = true }: UseShortcutSaveProps) {
    useEffect(() => {
        if (!enabled) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            // Ctrl + S (Windows) または Cmd + S (Mac)
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault(); // ブラウザ標準の「ページを保存」ダイアログを阻止
                onSave();           // 受け取った保存処理を実行
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onSave, enabled]); // onSave が更新されたらイベントリスナーを貼り直すことで「古いデータを掴んでしまうバグ」を防ぐ
}