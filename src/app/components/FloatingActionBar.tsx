'use client';

import React, { useState } from 'react';

export const FLOATING_ACTION_LABELS = {
    menu: "メニュー",
    close: "閉じる",
    home: "トップページ",
    edit: "編集",
    list: "一覧",
    save: "保存",
    delete: "削除",
    back: "戻る",
    export: "エクスポート",
} as const;

export const FLOATING_ACTION_ICONS = {
    menu: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
    ),
    close: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    ),
    add: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M12 5v14M5 12h14" />
        </svg>
    ),
    change: (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M13 4l3 3-3 3M16 7H7M7 16l-3-3 3-3M4 13h9" />
        </svg>
    ),
    home: (
        <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M3 10.5L10 4l7 6.5V17a1 1 0 01-1 1h-3.5v-4.5h-5V18H4a1 1 0 01-1-1v-6.5z" />
        </svg>
    ),
    edit: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
    ),
    list: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <circle cx="5" cy="6" r="1" fill="currentColor" stroke="none" />
            <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
            <circle cx="5" cy="18" r="1" fill="currentColor" stroke="none" />
            <line x1="9" y1="6" x2="20" y2="6" />
            <line x1="9" y1="12" x2="20" y2="12" />
            <line x1="9" y1="18" x2="20" y2="18" />
        </svg>
    ),
    save: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M5 13l4 4L19 7" />
        </svg>
    ),
    delete: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
    ),
    back: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
    ),
    export: (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
        >
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
    ),
} as const;

export type FloatingActionItem = {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick?: () => void;
    title?: string;
    disabled?: boolean;
    variant?: 'default' | 'add' | 'danger' | 'edit';
    className?: string;
    type?: 'button' | 'submit' | 'reset';
    form?: string;
};

type FloatingActionBarProps = {
    items: FloatingActionItem[];
    className?: string;
    menuLabel?: string;
    menuIcon?: React.ReactNode;
    closeIcon?: React.ReactNode;
};

const baseButtonClass =
    'flex items-center justify-center sm:justify-start gap-2 h-11 w-11 px-0 sm:w-[145px] sm:px-4 text-sm font-medium rounded-full backdrop-blur-md shadow-xl transition-all hover:shadow-2xl cursor-pointer disabled:opacity-40 disabled:pointer-events-none';

const variantClasses: Record<NonNullable<FloatingActionItem['variant']>, string> = {
    default: 'bg-white/90 text-slate-700 border border-slate-200 hover:bg-slate-100',
    add: 'bg-slate-800 text-white border border-slate-800 hover:bg-slate-700',
    danger: 'bg-white/90 text-red-600 border border-red-200 hover:bg-red-50',
    edit: 'bg-white/90 text-indigo-600 border border-indigo-200 hover:bg-indigo-50',
};

export default function FloatingActionBar({
    items,
    className = '',
    menuLabel = 'メニュー',
    menuIcon = FLOATING_ACTION_ICONS.menu,
    closeIcon = FLOATING_ACTION_ICONS.close,
}: FloatingActionBarProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div
            className={`fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2.5 ${className}`}
        >
            {items.length > 0 && (
                <div
                    aria-hidden={!isOpen}
                    className={`flex flex-col items-end gap-2.5 transition-all duration-200 ease-out origin-bottom ${isOpen
                        ? 'opacity-100 translate-y-0 pointer-events-auto'
                        : 'opacity-0 translate-y-2 pointer-events-none'
                        }`}
                >
                    {items.map((item) => (
                        <button
                            key={item.id}
                            type={item.type ?? 'button'}
                            form={item.form}
                            onClick={item.onClick}
                            disabled={item.disabled || !isOpen}
                            title={item.title ?? item.label}
                            className={`${baseButtonClass} ${item.className ?? variantClasses[item.variant ?? 'default']
                                }`}
                        >
                            <span className="w-4 h-4 flex items-center justify-center shrink-0">
                                {item.icon}
                            </span>
                            <span className="hidden sm:inline truncate">
                                {item.label}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <button
                type="button"
                aria-expanded={isOpen}
                aria-label={isOpen ? 'メニューを閉じる' : menuLabel}
                title={isOpen ? '閉じる' : menuLabel}
                onClick={() => setIsOpen((prev) => !prev)}
                className={`${baseButtonClass} ${variantClasses.default}`}
            >
                <span className="w-4 h-4 flex items-center justify-center shrink-0">
                    {isOpen ? closeIcon : menuIcon}
                </span>
                <span className="hidden sm:inline truncate">
                    {isOpen ? '閉じる' : menuLabel}
                </span>
            </button>
        </div>
    );
}