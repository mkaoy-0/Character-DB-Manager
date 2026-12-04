// components/ConfirmModal.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUTTON_STYLE } from './StyleDesign';

type ConfirmModalProps = {
    isOpen: boolean;
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    onClose?: () => void;
};

export default function ConfirmModal({
    isOpen,
    title = "確認",
    message,
    confirmText = "削除する",
    cancelText = "キャンセル",
    onConfirm,
    onCancel,
    onClose,
}: ConfirmModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // スクロールロック処理
    useEffect(() => {
        if (isOpen) {
            const scrollY = window.scrollY;
            document.body.style.overflow = 'hidden';
            window.scrollTo(0, scrollY);
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen || !mounted) return null;

    const handleClose = () => {
        if (onClose) {
            onClose();
        } else {
            onCancel();
        }
    };

    // createPortalでDOMの最上位（body直下）に強制描画する
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="relative bg-white rounded-xl p-6 w-full max-w-sm shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="閉じる"
                    title="閉じる"
                    className={BUTTON_STYLE.iconClose}
                >
                    ✕
                </button>

                <h3 className="text-lg font-semibold text-slate-800 mb-2 pr-8">
                    {title}
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                    {message}
                </p>
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className={BUTTON_STYLE.cancel}
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={BUTTON_STYLE.dangerConfirm}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}