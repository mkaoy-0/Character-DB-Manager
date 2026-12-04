// components/WorkTagPicker.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import ConfirmModal from '../../components/ConfirmModal';
import { getContrastTextColor } from './ColorPicker';
import { normalizeText } from '@/app/utils/normalizeTextUtils';
import { BUTTON_STYLE } from '@/app/components/StyleDesign';

interface Work {
    id: string;
    title: string;
    kana?: string | null;
}

interface WorkTagPickerProps {
    allWorks: Work[];
    selectedWorkIds: string[];
    readonly?: boolean;
    handleWorkChange?: (workId: string) => void;
    themeColor?: string; // テーマカラー
}

export default function WorkTagPicker({
    allWorks,
    selectedWorkIds,
    readonly = false,
    handleWorkChange,
    themeColor = '#cbd5e1',
}: WorkTagPickerProps) {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [deleteWorkId, setDeleteWorkId] = useState<string | null>(null);

    const normalizedQuery = normalizeText(searchTerm.trim());

    const filteredWorks = allWorks.filter((work) => {
        if (selectedWorkIds.includes(work.id)) return false;

        const normalizedTitle = normalizeText(work.title);
        const normalizedKana = normalizeText(work.kana ?? '');

        return (
            normalizedTitle.includes(normalizedQuery) ||
            normalizedKana.includes(normalizedQuery)
        );
    });

    const handleSelect = (workId: string) => {
        if (readonly || !handleWorkChange) return;
        handleWorkChange(workId);
        setSearchTerm('');
    };

    const handleTagClick = (workId: string) => {
        if (!readonly || !workId) return;
        router.push(`/works/${workId}`);
    };

    const tagBgColor = themeColor;
    const tagTextColor = getContrastTextColor(tagBgColor);

    return (
        <div
            className="w-full"
            style={{ '--theme-color': themeColor } as React.CSSProperties}
        >
            {/* 選択済みタグ一覧 */}
            <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedWorkIds.map((id) => {
                    const work = allWorks.find((w) => w.id === id);
                    if (!work) return null;

                    return (
                        <span
                            key={work.id}
                            onClick={() => handleTagClick(work.id)}
                            className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-medium shadow-sm border border-black/10 transition-all ${readonly
                                ? 'cursor-pointer hover:opacity-85'
                                : 'cursor-default'
                                }`}
                            style={{
                                backgroundColor: tagBgColor,
                                color: tagTextColor,
                            }}
                        >
                            {work.title}
                            {!readonly && handleWorkChange && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setDeleteWorkId(work.id);
                                    }}
                                    className={BUTTON_STYLE.iconChipRemove}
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
                        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                            if (e.key !== 'Enter') return;
                            // フォーム送信は常に止める
                            e.preventDefault();
                            // 日本語変換確定のEnterは無視する
                            if (e.nativeEvent.isComposing) return;
                            // 候補が1件だけ表示されているときに確定追加（複数候補から選びたい場合は === 1 が安全）
                            if (filteredWorks.length === 1) {
                                handleSelect(filteredWorks[0].id);
                            }
                        }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                        className="w-full p-2 box-border rounded-lg border border-slate-300 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] transition-all"
                    />

                    {/* 候補ドロップダウン */}
                    {isFocused && searchTerm.trim() !== '' && (
                        <ul className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg max-h-36 overflow-y-auto mt-1 p-0 list-none z-30 shadow-xl">
                            {filteredWorks.length > 0 ? (
                                filteredWorks.map((work) => (
                                    <li
                                        key={work.id}
                                        onClick={() => handleSelect(work.id)}
                                        className="px-3 py-2 cursor-pointer border-b border-slate-100 text-sm text-slate-700 hover:bg-indigo-50 transition-colors"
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
        </div>
    );
}