// src/app/works/components/WorkToolbar.tsx
'use client';

import React, { useState } from "react";
import {
    getWorkSearchTargetLabel,
    WorkSearchTarget,
} from "../utils/workSearchUtils";
import { SortOrder, WorkSortField } from "../utils/sortWorksUtils";
import {
    WorkFilterState,
    WorkVisibilityOption,
} from "../utils/workFilterUtils";
import WorkSearchTargetModal from "./WorkSearchTargetModal";
import ListToolbar, { SortOption } from "@/app/components/ListToolbar";
import { CHARACTER_UI_COLORS as UI } from "@/app/components/StyleDesign";

export const MAX_VISIBLE_SEARCH_TAGS = 4;

const WORK_SORT_OPTIONS: SortOption<WorkSortField>[] = [
    { value: "release_date", label: "発足日順" },
    { value: "name", label: "名前順" },
    { value: "created_at", label: "作成日時順" },
    { value: "updated_at", label: "更新日時順" },
    { value: "random", label: "ランダム" },
];

const VISIBILITY_OPTIONS: { value: WorkVisibilityOption; label: string }[] = [
    { value: "public", label: "公開のみ" },
    { value: "private", label: "非公開のみ" },
];

type Setter<T> = (value: T | ((prev: T) => T)) => void;

type WorkToolbarProps = {
    isAdmin?: boolean;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedTargets: WorkSearchTarget[];
    setSelectedTargets: React.Dispatch<React.SetStateAction<WorkSearchTarget[]>>;
    sortField: WorkSortField;
    setSortField: (field: WorkSortField) => void;
    sortOrder: SortOrder;
    setSortOrder: React.Dispatch<React.SetStateAction<SortOrder>>;
    setRandomKey: React.Dispatch<React.SetStateAction<number>>;
    workFilters: WorkFilterState;
    setWorkFilters: Setter<WorkFilterState>;
    onResetFilter: () => void;
};

export default function WorkToolbar({
    isAdmin = false,
    searchQuery,
    setSearchQuery,
    selectedTargets,
    setSelectedTargets,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    setRandomKey,
    workFilters,
    setWorkFilters,
    onResetFilter,
}: WorkToolbarProps) {
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);

    const selectedVisibility = workFilters.selectedVisibility ?? [];
    const showResetButton = selectedVisibility.length > 0;
    const searchTags = selectedTargets.map((t) => getWorkSearchTargetLabel(t));

    const handleToggleVisibility = (option: WorkVisibilityOption) => {
        setWorkFilters((prev) => {
            const current = prev.selectedVisibility ?? [];
            const next = current.includes(option)
                ? current.filter((item) => item !== option)
                : [...current, option];

            return {
                ...prev,
                selectedVisibility: next,
            };
        });
    };

    const visibilityControls = isAdmin ? (
        <div
            className={`inline-flex items-center gap-1.5 h-[38px] px-2.5 border ${UI.borderLine} rounded-lg ${UI.surfaceWhite} text-black shrink-0`}
        >
            <span
                className={`px-1 flex items-center justify-center ${UI.textMuted} bg-transparent select-none`}
                title="公開状態フィルター"
                aria-hidden="true"
            >
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h14l-5.5 6.2V16l-3-1.5v-3.3L3 5z" />
                </svg>
            </span>

            {VISIBILITY_OPTIONS.map((opt, idx) => {
                const checked = selectedVisibility.includes(opt.value);
                return (
                    <React.Fragment key={opt.value}>
                        {idx > 0 && (
                            <span
                                className="h-4 w-px bg-gray-200 select-none"
                                aria-hidden="true"
                            />
                        )}
                        <button
                            type="button"
                            onClick={() => handleToggleVisibility(opt.value)}
                            className={`px-2 py-1 rounded-md border-0 text-[11px] leading-none transition select-none cursor-pointer ${
                                checked
                                    ? "bg-blue-500 text-white font-medium"
                                    : `bg-transparent ${UI.textSecondary} hover:bg-blue-50 hover:text-black`
                            }`}
                        >
                            {opt.label}
                        </button>
                    </React.Fragment>
                );
            })}
        </div>
    ) : null;

    return (
        <>
            <ListToolbar<WorkSortField>
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onOpenTargetModal={() => setIsOpenTargetModal(true)}
                searchTags={searchTags}
                maxVisibleTags={MAX_VISIBLE_SEARCH_TAGS}
                sortField={sortField}
                setSortField={setSortField}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
                setRandomKey={setRandomKey}
                sortOptions={WORK_SORT_OPTIONS}
                rightActions={visibilityControls}
                showResetButton={isAdmin && showResetButton}
                onResetFilter={onResetFilter}
                resetLabel="リセット"
            />

            <WorkSearchTargetModal
                isOpen={isOpenTargetModal}
                onClose={() => setIsOpenTargetModal(false)}
                selectedTargets={selectedTargets}
                setSelectedTargets={setSelectedTargets}
            />
        </>
    );
}