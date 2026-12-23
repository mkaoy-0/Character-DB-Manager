// src/hooks/useUnsavedChanges.ts
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface UseUnsavedChangesProps {
    isDirty: boolean;
    destinationUrl: string; // 戻り先のURL
    onSave: () => Promise<void> | void; // 保存処理
    onDiscard?: () => Promise<void> | void; // 破棄時の任意コールバック（未保存画像のストレージ削除など）
}

export function useUnsavedChanges({ isDirty, destinationUrl, onSave, onDiscard }: UseUnsavedChangesProps) {
    const router = useRouter();
    const [showLeaveConfirmModal, setShowLeaveConfirmModal] = useState(false);
    const isBypassedRef = useRef(false);

    // 削除完了後など、未保存ガードを意図的に無効化したいときに呼ぶ
    const bypassUnsavedGuard = useCallback(() => {
        isBypassedRef.current = true;
        setShowLeaveConfirmModal(false);
    }, []);

    // 1. ブラウザのリロード・タブ閉じ対策
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isDirty || isBypassedRef.current) return;
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    // 2. ブラウザの「戻る」ボタン対策（History API によるインターセプト）
    useEffect(() => {
        if (!isDirty || isBypassedRef.current) return;

        window.history.pushState(null, '', window.location.href);

        const handlePopState = (e: PopStateEvent) => {
            if (isBypassedRef.current) return;
            e.preventDefault();
            window.history.pushState(null, '', window.location.href);
            setShowLeaveConfirmModal(true);
        };

        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, [isDirty]);

    // 3. アプリ内の「戻る」ボタンなどが押されたときのガード関数
    const guardNavigate = () => {
        if (isDirty && !isBypassedRef.current) {
            setShowLeaveConfirmModal(true);
        } else {
            router.push(destinationUrl);
        }
    };

    // 4. モーダル内の「保存して戻る」
    const handleConfirmSave = async () => {
        try {
            await onSave();
            setShowLeaveConfirmModal(false);
            router.push(destinationUrl);
        } catch (error) {
            console.error('保存に失敗しました:', error);
            alert('保存失敗');
        }
    };

    // 5. モーダル内の「破棄して戻る」
    // onDiscard があれば完了を待ってから遷移
    const handleConfirmDiscard = async () => {
        try {
            if (onDiscard) {
                await onDiscard();
            }
        } catch (error) {
            console.error('破棄処理に失敗しました:', error);
        } finally {
            setShowLeaveConfirmModal(false);
            router.push(destinationUrl);
        }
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
        bypassUnsavedGuard,
    };
}