// components/WorkTagPicker.tsx
'use client';

import React, { useState } from 'react';
import ConfirmModal from './ConfirmModal';
import { getContrastTextColor } from './colorPicker';

interface Work {
    id: string;
    title: string;
}

interface WorkTagPickerProps {
    allWorks: Work[];
    selectedWorkIds: string[];
    readonly?: boolean;
    handleWorkChange?: (workId: string) => void;
    themeColor?: string; // テーマカラー
}

export default function WorkTagPicker({ allWorks, selectedWorkIds, readonly = false, handleWorkChange, themeColor = '#cbd5e1' }: WorkTagPickerProps) {
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [deleteWorkId, setDeleteWorkId] = useState<string | null>(null);

    const filteredWorks = allWorks.filter(
        (work) =>
            work.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !selectedWorkIds.includes(work.id)
    );

    const handleSelect = (workId: string) => {
        if (readonly || !handleWorkChange) return;
        handleWorkChange(workId);
        setSearchTerm('');
    };

    const tagBgColor = themeColor;
    const tagTextColor = getContrastTextColor(tagBgColor);

    return (
        <fieldset 
            className="m-0 p-0 border-none"
            style={{ '--theme-color': themeColor } as React.CSSProperties}
        >
            <legend className="font-bold mb-2 text-slate-800">登場作品</legend>

            {/* 選択済みタグ一覧 */}
            <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedWorkIds.map((id) => {
                    const work = allWorks.find((w) => w.id === id);
                    if (!work) return null;
                    return (
                        <span
                            key={work.id}
                            className="inline-flex items-center px-3 py-1 rounded-md text-sm font-medium shadow-sm border border-black/10 transition-colors"
                            style={{
                                backgroundColor: tagBgColor,
                                color: tagTextColor,
                            }}
                        >
                            {work.title}
                            {!readonly && handleWorkChange && (
                                <button
                                    type="button"
                                    onClick={() => setDeleteWorkId(work.id)}
                                    className="ml-1.5 w-4 h-4 rounded-full hover:bg-red-400 hover:text-white flex items-center justify-center text-xs font-bold transition-colors"
                                    style={{ color: tagTextColor }}
                                    title="削除"
                                >
                                    ×
                                </button>
                            )}
                        </span>
                    );
                })}
            </div>

            {/* 検索入力欄 & ドロップダウン */}
            {!readonly && handleWorkChange && (
                <div className="relative max-w-[350px]">
                    <input
                        type="text"
                        placeholder="作品名を検索して追加..."
                        value={searchTerm}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                        className="w-full p-2 box-border rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] transition-all"
                    />

                    {/* 候補ドロップダウン */}
                    {isFocused && searchTerm.trim() !== '' && (
                        <ul className="absolute top-full left-0 right-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg max-h-36 overflow-y-auto mt-1 p-0 list-none z-10 shadow-xl">
                            {filteredWorks.length > 0 ? (
                                filteredWorks.map((work) => (
                                    <li
                                        key={work.id}
                                        onClick={() => handleSelect(work.id)}
                                        className="px-3 py-2 cursor-pointer border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                                        onMouseDown={(e: React.MouseEvent<HTMLLIElement>) => e.preventDefault()}
                                    >
                                        {work.title}
                                    </li>
                                ))
                            ) : (
                                <li className="px-3 py-2 text-sm text-slate-400">該当する作品がありません</li>
                            )}
                        </ul>
                    )}
                </div>
            )}

            {/* 削除確認モーダル */}
            <ConfirmModal
                isOpen={deleteWorkId !== null}
                title="作品タグの解除"
                message="この作品との紐づけを解除しますか？"
                onConfirm={() => {
                    if (deleteWorkId !== null && handleWorkChange) {
                        handleWorkChange(deleteWorkId);
                    }
                    setDeleteWorkId(null);
                }}
                onCancel={() => setDeleteWorkId(null)}
            />
        </fieldset>
    );
}