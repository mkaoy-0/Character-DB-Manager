// src/app/characters/components/AgeDetailModal.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AutoResizeTextarea } from '@/app/components/StyleDesign'; // 実際のパスに合わせて調整

export type AgeDetailValues = {
    real_age: string;
    apparent_age: string;
    death_age: string;
};

type AgeDetailModalProps = {
    isOpen: boolean;
    onClose: () => void;
    fallbackAge: string;
    values: AgeDetailValues;
    onChange: (key: keyof AgeDetailValues, value: string) => void;
};

export function AgeDetailModal({
    isOpen,
    onClose,
    fallbackAge,
    values,
    onChange,
}: AgeDetailModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!isOpen || !mounted) return null;

    const agePlaceholder = fallbackAge || '未入力なら年齢と同じ';

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-md rounded-xl bg-white p-4 space-y-3 shadow-lg"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">年齢の詳細設定</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded px-2 py-1 text-xs border hover:bg-gray-50"
                    >
                        閉じる
                    </button>
                </div>

                <AutoResizeTextarea
                    label="実年齢"
                    name="real_age"
                    value={values.real_age}
                    placeholder={agePlaceholder}
                    onChange={(e) => onChange('real_age', e.target.value)}
                />

                <AutoResizeTextarea
                    label="見た目年齢"
                    name="apparent_age"
                    value={values.apparent_age}
                    placeholder={agePlaceholder}
                    onChange={(e) => onChange('apparent_age', e.target.value)}
                />

                <AutoResizeTextarea
                    label="享年"
                    name="death_age"
                    value={values.death_age}
                    placeholder="空のまま保存されます"
                    onChange={(e) => onChange('death_age', e.target.value)}
                />
            </div>
        </div>,
        document.body
    );
}
