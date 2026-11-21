// src/app/components/LeaveConfirmModal.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface LeaveConfirmModalProps {
    isOpen: boolean;
    title?: string;
    message?: string;
    discardText?: string;
    saveText?: string;
    saveButtonClassName?: string;
    saveButtonStyle?: React.CSSProperties;
    onDiscard: () => void;
    onSave: () => void;
    onClose: () => void;
}

export default function LeaveConfirmModal({
    isOpen,
    title = '変更が保存されていません',
    message = '変更内容を保存しますか？ 保存せずに戻ると、行った変更が失われます。',
    discardText = '破棄して戻る',
    saveText = '保存して戻る',
    saveButtonClassName = '',
    saveButtonStyle,
    onDiscard,
    onSave,
    onClose,
}: LeaveConfirmModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 flex flex-col gap-4 relative">
                {/* 右上の×ボタン（キャンセル） */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-red-500 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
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
                        onClick={onDiscard}
                        className="px-4 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                        {discardText}
                    </button>
                    <button
                        type="button"
                        onClick={onSave}
                        style={saveButtonStyle}
                        className={`px-5 py-2 text-xs font-medium rounded-lg transition-colors shadow-sm hover:opacity-90 cursor-pointer ${saveButtonClassName}`}
                    >
                        {saveText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}