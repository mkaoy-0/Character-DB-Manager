// src/app/works/components/WorkToolbar.tsx
'use client';

import React, { useRef, useState } from "react";
import {
    getWorkSearchTargetLabel,
    WorkSearchTarget,
} from "../utils/workSearchUtils";
import { SortOrder, WorkSortField } from "../utils/sortWorksUtils";
import WorkSearchTargetModal from "./WorkSearchTargetModal";
import { CHARACTER_UI_COLORS as UI } from "@/app/characters/components/Style_allChara";

export const MAX_VISIBLE_SEARCH_TAGS = 4;

type WorkToolbarProps = {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedTargets: WorkSearchTarget[];
    setSelectedTargets: React.Dispatch<React.SetStateAction<WorkSearchTarget[]>>;
    sortField: WorkSortField;
    setSortField: (field: WorkSortField) => void;
    sortOrder: SortOrder;
    setSortOrder: React.Dispatch<React.SetStateAction<SortOrder>>;
    setRandomKey: React.Dispatch<React.SetStateAction<number>>;
};

export default function WorkToolbar({
    searchQuery,
    setSearchQuery,
    selectedTargets,
    setSelectedTargets,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    setRandomKey,
}: WorkToolbarProps) {
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const tagLabels = selectedTargets.map((t) => getWorkSearchTargetLabel(t));
    const visibleTags = tagLabels.slice(0, MAX_VISIBLE_SEARCH_TAGS);
    const hiddenTagCount = Math.max(0, tagLabels.length - MAX_VISIBLE_SEARCH_TAGS);

    const handleSortActionClick = () => {
        if (sortField === "random") {
            setRandomKey((prev) => prev + 1);
        } else {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        }
    };

    return (
        <div className="mb-4">
            <div className="flex flex-col md:flex-row gap-3 items-start md:items-start justify-between">
                {/* 検索欄：メニューアイコン｜虫眼鏡アイコン＋検索入力欄 ＋ 直下に検索対象タグ */}
                <div className="w-full max-w-xl">
                    <div className={`flex items-center border ${UI.borderLine} rounded-lg ${UI.surfaceWhite} text-black overflow-hidden ${UI.accentFocusRing}`}>
                        <button
                            type="button"
                            onClick={() => setIsOpenTargetModal(true)}
                            className={`px-3 py-2 ${UI.textSecondary} ${UI.hoverLight} border-r ${UI.borderSubtle} transition shrink-0 flex items-center justify-center`}
                            title="検索対象を選択"
                            aria-label="検索対象を選択"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                            </svg>
                        </button>

                        <div
                            onClick={() => searchInputRef.current?.focus()}
                            className="flex items-center gap-2 px-3 py-2 w-full cursor-text"
                        >
                            <svg className={`w-4 h-4 ${UI.textSubtle} shrink-0`} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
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
                                    className={`p-0.5 rounded-full ${UI.textSubtle} hover:text-black ${UI.hoverLight} transition shrink-0 flex items-center justify-center`}
                                    title="検索キーワードをクリア"
                                    aria-label="検索キーワードをクリア"
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5l10 10M15 5L5 15" />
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
                                className={`px-2 py-0.5 rounded-full border font-medium ${UI.tagDefault}`}
                            >
                                {tagLabel}
                            </span>
                        ))}
                        {hiddenTagCount > 0 && (
                            <span className={`px-2 py-0.5 rounded-full ${UI.tagOverflow} font-semibold`}>
                                +{hiddenTagCount}
                            </span>
                        )}
                    </div>
                </div>

                {/* 並べ替えコントロール */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <div className={`flex items-center border ${UI.borderLine} rounded-lg ${UI.surfaceWhite} text-black overflow-hidden shrink-0`}>
                        <button
                            type="button"
                            onClick={handleSortActionClick}
                            className={`px-3 py-2 border-r ${UI.borderSubtle} transition flex items-center justify-center ${
                                sortField === "random"
                                    ? UI.accentSoftAction
                                    : `${UI.textSecondary} ${UI.hoverSoft}`
                            }`}
                            title={
                                sortField === "random"
                                    ? "再シャッフル"
                                    : sortOrder === "asc"
                                        ? "現在: 昇順（クリックで降順に切り替え）"
                                        : "現在: 降順（クリックで昇順に切り替え）"
                            }
                            aria-label={
                                sortField === "random"
                                    ? "再シャッフル"
                                    : sortOrder === "asc"
                                        ? "昇順・降順切り替え（現在: 昇順）"
                                        : "昇順・降順切り替え（現在: 降順）"
                            }
                        >
                            {sortField === "random" ? (
                                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 4h-2.5l-7 12H4M4 4h2.5l2.2 3.8M13.5 16H16M14.5 2.5L16.5 4l-2 1.5M14.5 14.5L16.5 16l-2 1.5" />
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
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h12M4 10h8M4 14h5" />
                                </svg>
                            )}
                        </button>

                        <select
                            value={sortField}
                            onChange={(e) => {
                                const nextField = e.target.value as WorkSortField;
                                setSortField(nextField);
                                if (nextField === "random") {
                                    setRandomKey((prev) => prev + 1);
                                }
                            }}
                            aria-label="並べ替え項目"
                            className="px-3 py-2 bg-transparent text-black text-sm focus:outline-none cursor-pointer"
                        >
                            <option value="release_date">発足日順</option>
                            <option value="name">名前順</option>
                            <option value="created_at">作成日時順</option>
                            <option value="updated_at">更新日時順</option>
                            <option value="random">ランダム</option>
                        </select>
                    </div>
                </div>
            </div>

            <WorkSearchTargetModal
                isOpen={isOpenTargetModal}
                onClose={() => setIsOpenTargetModal(false)}
                selectedTargets={selectedTargets}
                setSelectedTargets={setSelectedTargets}
            />
        </div>
    );
}