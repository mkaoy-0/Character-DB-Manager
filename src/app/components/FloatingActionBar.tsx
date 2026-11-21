'use client';

import React from 'react';

export type FloatingActionItem = {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick?: () => void;
    title?: string;
    disabled?: boolean;
    variant?: 'default' | 'primary' | 'danger';
    className?: string;
    type?: 'button' | 'submit' | 'reset';
    form?: string;
};

type FloatingActionBarProps = {
    items: FloatingActionItem[];
    className?: string;
};

const variantClasses: Record<NonNullable<FloatingActionItem['variant']>, string> = {
    default: 'text-slate-700 hover:bg-slate-100',
    primary: 'text-white bg-slate-800 hover:bg-slate-700',
    danger: 'text-red-600 hover:bg-red-50',
};

export default function FloatingActionBar({
    items,
    className = '',
}: FloatingActionBarProps) {
    if (items.length === 0) return null;

    return (
        <div
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-3 py-2 rounded-full shadow-xl border border-slate-200 transition-all hover:shadow-2xl ${className}`}
        >
            {items.map((item, index) => (
                <React.Fragment key={item.id}>
                    {index > 0 && <div className="w-[1px] h-4 bg-slate-200" />}

                    <button
                        type={item.type ?? 'button'}
                        form={item.form}
                        onClick={item.onClick}
                        disabled={item.disabled}
                        title={item.title ?? item.label}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-full transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                            item.className ?? variantClasses[item.variant ?? 'default']
                        }`}
                    >
                        <span className="w-4 h-4 flex items-center justify-center shrink-0">
                            {item.icon}
                        </span>
                        <span className="hidden sm:inline">{item.label}</span>
                    </button>
                </React.Fragment>
            ))}
        </div>
    );
}