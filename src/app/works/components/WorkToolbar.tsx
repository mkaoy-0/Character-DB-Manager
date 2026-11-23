// src/app/works/components/WorkToolbar.tsx
'use client';

import React, { useRef, useState } from "react";
import {
    getWorkSearchTargetLabel,
    WorkSearchTarget,
} from "../utils/workSearchUtils";
import WorkSearchTargetModal from "./WorkSearchTargetModal";
import { CHARACTER_UI_COLORS as UI } from "@/app/characters/components/Style_allChara";

export const MAX_VISIBLE_SEARCH_TAGS = 4;

type WorkToolbarProps = {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedTargets: WorkSearchTarget[];
    setSelectedTargets: React.Dispatch<React.SetStateAction<WorkSearchTarget[]>>;
};

export default function WorkToolbar({
    searchQuery,
    setSearchQuery,
    selectedTargets,
    setSelectedTargets,
}: WorkToolbarProps) {
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const tagLabels = selectedTargets.map((t) => getWorkSearchTargetLabel(t));
    const visibleTags = tagLabels.slice(0, MAX_VISIBLE_SEARCH_TAGS);
    const hiddenTagCount = Math.max(0, tagLabels.length - MAX_VISIBLE_SEARCH_TAGS);

    return (
        <div className="mb-4">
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

            <WorkSearchTargetModal
                isOpen={isOpenTargetModal}
                onClose={() => setIsOpenTargetModal(false)}
                selectedTargets={selectedTargets}
                setSelectedTargets={setSelectedTargets}
            />
        </div>
    );
}