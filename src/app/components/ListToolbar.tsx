// src/app/components/ListToolbar.tsx
'use client';

import React, { useRef } from "react";
import { CHARACTER_UI_COLORS as UI } from "@/app/components/StyleDesign";

export type ListSortOrder = "asc" | "desc";

export type SortOption<TSortField extends string> = {
    value: TSortField;
    label: string;
};

export type ListToolbarProps<TSortField extends string> = {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    onOpenTargetModal: () => void;
    searchTags: string[];
    maxVisibleTags?: number;
    highlightAllTag?: boolean;
    sortField: TSortField;
    setSortField: (field: TSortField) => void;
    sortOrder: ListSortOrder;
    setSortOrder: React.Dispatch<React.SetStateAction<ListSortOrder>>;
    setRandomKey: React.Dispatch<React.SetStateAction<number>>;
    sortOptions: SortOption<TSortField>[];
    rightActions?: React.ReactNode;
    showResetButton?: boolean;
    onResetFilter?: () => void;
    resetLabel?: string;
};

export default function ListToolbar<TSortField extends string>({
    searchQuery,
    setSearchQuery,
    onOpenTargetModal,
    searchTags,
    maxVisibleTags = 4,
    highlightAllTag = false,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    setRandomKey,
    sortOptions,
    rightActions,
    showResetButton = false,
    onResetFilter,
    resetLabel = "リセット",
}: ListToolbarProps<TSortField>) {
    const searchInputRef = useRef<HTMLInputElement>(null);

    const visibleTags = searchTags.slice(0, maxVisibleTags);
    const hiddenTagCount = Math.max(0, searchTags.length - maxVisibleTags);
    const isRandom = sortField === ("random" as TSortField);

    const handleSortActionClick = () => {
        if (isRandom) {
            setRandomKey((prev) => prev + 1);
        } else {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        }
    };

    const handleSortFieldChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const nextField = e.target.value as TSortField;
        setSortField(nextField);
        if (nextField === ("random" as TSortField)) {
            setRandomKey((prev) => prev + 1);
        }
    };

    return (
        <div className="mb-4">
            <div className="flex flex-col md:flex-row gap-3 items-start justify-between">
                {/* 検索欄：メニューアイコン｜虫眼鏡アイコン＋検索入力欄 ＋ 直下に検索対象タグ */}
                <div className="w-full max-w-xl">
                    <div
                        className={`flex items-center h-[38px] border ${UI.borderLine} rounded-lg ${UI.surfaceWhite} text-black overflow-hidden ${UI.accentFocusRing}`}
                    >
                        <button
                            type="button"
                            onClick={onOpenTargetModal}
                            className={`h-full px-3 ${UI.textSecondary} ${UI.hoverLight} border-r ${UI.borderSubtle} transition shrink-0 flex items-center justify-center cursor-pointer`}
                            title="検索対象を選択"
                            aria-label="検索対象を選択"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path
                                    fillRule="evenodd"
                                    d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                                    clipRule="evenodd"
                                />
                            </svg>
                        </button>

                        <div
                            onClick={() => searchInputRef.current?.focus()}
                            className="flex items-center gap-2 px-3 h-full w-full cursor-text"
                        >
                            <svg
                                className={`w-4 h-4 ${UI.textSubtle} shrink-0`}
                                viewBox="0 0 20 20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <circle cx="9" cy="9" r="6" />
                                <path strokeLinecap="round" d="M13.5 13.5L17.5 17.5" />
                            </svg>

                            <input
                                ref={searchInputRef}
                                type="text"
                                placeholder="キーワードで検索..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-transparent text-black text-sm focus:outline-none"
                            />

                            {searchQuery.length > 0 && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSearchQuery("");
                                        searchInputRef.current?.focus();
                                    }}
                                    className={`p-0.5 rounded-full ${UI.textSubtle} hover:text-black ${UI.hoverLight} transition shrink-0 flex items-center justify-center cursor-pointer`}
                                    title="検索キーワードをクリア"
                                    aria-label="検索キーワードをクリア"
                                >
                                    <svg
                                        className="w-3.5 h-3.5"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M5 5l10 10M15 5L5 15"
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* 検索欄の直下に検索対象タグを表示 */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs">
                        <span className={UI.textMuted}>対象:</span>
                        {visibleTags.map((tagLabel, idx) => (
                            <span
                                key={`${tagLabel}-${idx}`}
                                className={`px-2 py-0.5 rounded-full border font-medium ${
                                    highlightAllTag && tagLabel === "すべて"
                                        ? UI.tagAll
                                        : UI.tagDefault
                                }`}
                            >
                                {tagLabel}
                            </span>
                        ))}
                        {hiddenTagCount > 0 && (
                            <span
                                className={`px-2 py-0.5 rounded-full ${UI.tagOverflow} font-semibold`}
                            >
                                +{hiddenTagCount}
                            </span>
                        )}
                    </div>
                </div>

                {/* 並べ替え・追加フィルターコントロール */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <div
                        className={`flex items-center h-[38px] border ${UI.borderLine} rounded-lg ${UI.surfaceWhite} text-black overflow-hidden shrink-0`}
                    >
                        <button
                            type="button"
                            onClick={handleSortActionClick}
                            className={`h-full px-3 border-r ${UI.borderSubtle} transition flex items-center justify-center cursor-pointer ${
                                isRandom
                                    ? UI.accentSoftAction
                                    : `${UI.textSecondary} ${UI.hoverSoft}`
                            }`}
                            title={
                                isRandom
                                    ? "再シャッフル"
                                    : sortOrder === "asc"
                                        ? "現在: 昇順（クリックで降順に切り替え）"
                                        : "現在: 降順（クリックで昇順に切り替え）"
                            }
                            aria-label={
                                isRandom
                                    ? "再シャッフル"
                                    : sortOrder === "asc"
                                        ? "昇順・降順切り替え（現在: 昇順）"
                                        : "昇順・降順切り替え（現在: 降順）"
                            }
                        >
                            {isRandom ? (
                                <svg
                                    className="w-4 h-4"
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M16 4h-2.5l-7 12H4M4 4h2.5l2.2 3.8M13.5 16H16M14.5 2.5L16.5 4l-2 1.5M14.5 14.5L16.5 16l-2 1.5"
                                    />
                                </svg>
                            ) : (
                                <svg
                                    className={`w-4 h-4 transition-transform duration-150 ${
                                        sortOrder === "desc" ? `rotate-180 ${UI.accentText}` : ""
                                    }`}
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M4 6h12M4 10h8M4 14h5"
                                    />
                                </svg>
                            )}
                        </button>

                        <select
                            value={sortField}
                            onChange={handleSortFieldChange}
                            aria-label="並べ替え項目"
                            className="h-full px-3 bg-transparent text-black text-sm focus:outline-none cursor-pointer"
                        >
                            {sortOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {rightActions}

                    {showResetButton && onResetFilter && (
                        <button
                            type="button"
                            onClick={onResetFilter}
                            className={`text-xs hover:underline underline-offset-2 ${UI.textMuted} hover:text-black transition shrink-0 cursor-pointer`}
                        >
                            {resetLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}