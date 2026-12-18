// src/app/components/LeaveConfirmModal.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUTTON_STYLE, BASE_BUTTON_STYLE, BASE_COLOR } from './StyleDesign';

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

// 白系（#fff / #FFFFFF / white / rgb(255,255,255) など）かどうかを判定する
// string 以外は白文字列ではないため false を返す
const isWhiteColor = (value: unknown): boolean => {
    if (typeof value !== 'string') return false;
    const normalized = value.trim().toLowerCase().replace(/\s+/g, '');
    return (
        normalized === '#fff' ||
        normalized === '#ffffff' ||
        normalized === 'white' ||
        normalized === 'rgb(255,255,255)' ||
        normalized === 'rgba(255,255,255,1)'
    );
};

// saveButtonStyle の背景が白指定なら、背景色・文字色ともに BASE_COLOR のデフォルトへ戻す
const resolveSaveButtonStyle = (
    saveButtonStyle?: React.CSSProperties
): React.CSSProperties => {
    const defaultStyle: React.CSSProperties = {
        backgroundColor: BASE_COLOR.bgColor,
        color: BASE_COLOR.textColor,
    };

    if (!saveButtonStyle) return defaultStyle;

    const { backgroundColor, background, color, ...restStyle } = saveButtonStyle;

    const isBackgroundWhite =
        isWhiteColor(backgroundColor) || isWhiteColor(background);

    const resolvedBackgroundColor =
        backgroundColor !== undefined && !isWhiteColor(backgroundColor)
            ? backgroundColor
            : BASE_COLOR.bgColor;

    const resolvedBackground =
        background !== undefined && !isWhiteColor(background)
            ? background
            : undefined;

    // 背景が白指定された場合は文字色もデフォルトに戻し、それ以外は指定があれば尊重する
    const resolvedColor = isBackgroundWhite
        ? BASE_COLOR.textColor
        : (color ?? BASE_COLOR.textColor);

    return {
        ...defaultStyle,
        ...restStyle,
        color: resolvedColor,
        ...(resolvedBackground !== undefined
            ? { background: resolvedBackground }
            : { backgroundColor: resolvedBackgroundColor }),
    };
};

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

    // クライアントマウント後に Portal 描画を有効化（SSR/Hydration 対策）
    useEffect(() => {
        setMounted(true);
    }, []);

    // モーダルが閉じたら送信中フラグをリセット
    useEffect(() => {
        if (!isOpen) {
            setIsSubmitting(false);
        }
    }, [isOpen]);

    if (!isOpen || !mounted) return null;

    // 二重送信防止付きのアクション実行ラッパー
    const runAction = async (action: () => void | Promise<void>) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await action();
        } finally {
            setIsSubmitting(false);
        }
    };

    // 送信中はキャンセル（閉じる）をブロック
    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    // 白指定を弾いた最終的な保存ボタンのスタイル
    const resolvedSaveButtonStyle = resolveSaveButtonStyle(saveButtonStyle);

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
                        className={`${BUTTON_STYLE.discard} disabled:opacity-50 disabled:pointer-events-none`} > {discardText} </button> <button type="button" disabled={isSubmitting} onClick={() => runAction(onSave)} style={resolvedSaveButtonStyle} className={`${BASE_BUTTON_STYLE.actionBtn} px-5 text-xs shadow-sm hover:opacity-90 disabled:opacity-50 disabled:pointer-events-none`}
                        >
                        {saveText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
