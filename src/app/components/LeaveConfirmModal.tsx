// src/app/components/LeaveConfirmModal.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUTTON_STYLE, BASE_BUTTON_STYLE } from './StyleDesign';

interface LeaveConfirmModalProps {
    isOpen: boolean;
    title?: string;
    message?: string;
    discardText?: string;
    saveText?: string;
    saveButtonStyle?: React.CSSProperties;
    onDiscard: () => void | Promise<void>;
    onSave: () => void | Promise<void>;
    onClose: () => void;
}

export default function LeaveConfirmModal({
    isOpen,
    title = '変更が保存されていません',
    message = '変更内容を保存しますか？ 保存せずに戻ると、行った変更が失われます。',
    discardText = '破棄して戻る',
    saveText = '保存して戻る',
    saveButtonStyle,
    onDiscard,
    onSave,
    onClose,
}: LeaveConfirmModalProps) {
    const [mounted, setMounted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setIsSubmitting(false);
        }
    }, [isOpen]);

    if (!isOpen || !mounted) return null;

    const runAction = async (action: () => void | Promise<void>) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await action();
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    return createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 flex flex-col gap-4 relative">
                {/* 右上の×ボタン（キャンセル） */}
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleClose}
                    className={`${BUTTON_STYLE.iconClose} disabled:opacity-50 disabled:pointer-events-none`}
                    title="キャンセル"
                >
                    ✕
                </button>

                <div className="flex flex-col gap-1 pr-8">
                    <h3 className="text-base font-bold text-slate-800">
                        {title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        {message}
                    </p>
                </div>

                {/* ボタン群 */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => runAction(onDiscard)}
                        className={`${BUTTON_STYLE.discard} disabled:opacity-50 disabled:pointer-events-none`}
                    >
                        {discardText}
                    </button>
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => runAction(onSave)}
                        style={saveButtonStyle}
                        className={`${BASE_BUTTON_STYLE.actionBtn} px-5 text-xs shadow-sm hover:opacity-90 disabled:opacity-50 disabled:pointer-events-none`}
                    >
                        {saveText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}