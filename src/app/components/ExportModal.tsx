// src/app/components/ExportModal.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUTTON_STYLE, BASE_BUTTON_STYLE, BASE_COLOR } from './StyleDesign';

type ExportButtonThemeStyle = {
    backgroundColor?: string;
    color?: string;
};

type ExportModalProps = {
    isOpen: boolean;
    title?: string;
    message?: string;
    csvText?: string;
    jsonText?: string;
    cancelText?: string;
    csvButtonStyle?: ExportButtonThemeStyle;
    jsonButtonStyle?: ExportButtonThemeStyle;
    onExportCsv: () => void | Promise<void> | boolean;
    onExportJson: () => void | Promise<void> | boolean;
    onClose: () => void;
};

const DEFAULT_BUTTON_THEME_STYLE: Required<ExportButtonThemeStyle> = {
    backgroundColor: BASE_COLOR.bgColor,
    color: BASE_COLOR.textColor,
};

export default function ExportModal({
    isOpen,
    title = 'データの出力',
    message = 'どの形式で保存しますか？',
    csvText = 'CSVで保存',
    jsonText = 'JSONで保存',
    cancelText = 'キャンセル',
    csvButtonStyle,
    jsonButtonStyle,
    onExportCsv,
    onExportJson,
    onClose,
}: ExportModalProps) {
    const [mounted, setMounted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hoveredButton, setHoveredButton] = useState<'csv' | 'json' | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setIsSubmitting(false);
            setHoveredButton(null);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const scrollY = window.scrollY;
        document.body.style.overflow = 'hidden';
        window.scrollTo(0, scrollY);
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen || !mounted) return null;

    const handleRun = async (action: () => void | Promise<void> | boolean) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            const result = await action();
            if (result !== false) {
                onClose();
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    const resolveFormatButtonStyle = (
        themeStyle: ExportButtonThemeStyle | undefined,
        isHovered: boolean
    ): React.CSSProperties => {
        const bgColor = themeStyle?.backgroundColor ?? DEFAULT_BUTTON_THEME_STYLE.backgroundColor;
        const textColor = themeStyle?.color ?? DEFAULT_BUTTON_THEME_STYLE.color;

        if (isHovered) {
            return {
                backgroundColor: bgColor,
                color: textColor,
                borderColor: bgColor,
            };
        }

        return {
            backgroundColor: '#ffffff',
            color: '#0f172a',
            borderColor: bgColor,
        };
    };

    const btnStyle = `${BASE_BUTTON_STYLE.actionBtn} px-4 text-xs shadow-sm border transition-colors hover:opacity-90`;

    return createPortal(
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 flex flex-col gap-4 relative animate-in fade-in zoom-in duration-200">
                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleClose}
                    aria-label="閉じる"
                    title={cancelText}
                    className={`${BUTTON_STYLE.iconClose}`}
                >
                    ✕
                </button>

                <div className="flex flex-col gap-1 pr-8">
                    <h3 className="text-base font-bold text-slate-800">
                        {title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        {message}（選択したファイルがダウンロードされます）
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleClose}
                        className={`${BUTTON_STYLE.cancel} text-xs`}
                    >
                        {cancelText}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleRun(onExportCsv)}
                            onMouseEnter={() => setHoveredButton('csv')}
                            onMouseLeave={() => setHoveredButton(null)}
                            style={resolveFormatButtonStyle(csvButtonStyle, hoveredButton === 'csv')}
                            className={btnStyle}
                        >
                            {csvText}
                        </button>
                        <button
                            type="button"
                            onClick={() => handleRun(onExportJson)}
                            onMouseEnter={() => setHoveredButton('json')}
                            onMouseLeave={() => setHoveredButton(null)}
                            style={resolveFormatButtonStyle(jsonButtonStyle, hoveredButton === 'json')}
                            className={btnStyle}
                        >
                            {jsonText}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}