// src/hooks/useUnsavedChanges.ts
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface UseUnsavedChangesProps {
    isDirty: boolean;
    destinationUrl: string; // 戻り先のURL
    onSave: () => Promise<void> | void; // 保存処理
}

export function useUnsavedChanges({ isDirty, destinationUrl, onSave }: UseUnsavedChangesProps) {
    const router = useRouter();
    const [showLeaveConfirmModal, setShowLeaveConfirmModal] = useState(false);

    // 1. ブラウザのリロード・タブ閉じ対策
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isDirty) return;
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    // 2. ★ブラウザの「戻る」ボタン対策（History API によるインターセプト）
    useEffect(() => {
        if (!isDirty) return;

        // 履歴を1つ進めておき、「戻る」が押されたときにイベントをキャッチできるようにする
        window.history.pushState(null, '', window.location.href);

        const handlePopState = (e: PopStateEvent) => {
            e.preventDefault();
            // ブラウザバックの動きを相殺するために、もう一度履歴をプッシュしてその場にとどまる
            window.history.pushState(null, '', window.location.href);

            // 自前の確認モーダルを開く
            setShowLeaveConfirmModal(true);
        };

        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, [isDirty]);

    // 3. アプリ内の「戻る」ボタンなどが押されたときのガード関数
    const guardNavigate = () => {
        if (isDirty) {
            setShowLeaveConfirmModal(true); // 変更があればモーダルを開く
        } else {
            router.push(destinationUrl); // 変更がなければそのまま遷移
        }
    };

    // 4. モーダル内の「保存して戻る」
    const handleConfirmSave = async () => {
        try {
            await onSave(); // 保存を実行
            setShowLeaveConfirmModal(false); // モーダルを閉じる
            router.push(destinationUrl);     // 定められた宛先へ遷移
        } catch (error) {
            console.error("保存に失敗しました:", error);
            alert("保存失敗");
        }
    };

    // 5. モーダル内の「破棄して戻る」
    const handleConfirmDiscard = () => {
        setShowLeaveConfirmModal(false); // モーダルを閉じる
        router.push(destinationUrl);     // そのまま定められた宛先へ遷移
    };

    // 6. キャンセル（モーダルを閉じる）
    const handleCancelLeave = () => {
        setShowLeaveConfirmModal(false);
    };

    return {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
    };
}