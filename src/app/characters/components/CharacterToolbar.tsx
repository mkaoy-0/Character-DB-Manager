// src/app/characters/components/CharacterToolbar.tsx
'use client';

import React, { useState } from "react";
import {
    getSearchTargetLabel,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import { SortField, SortOrder } from "../utils/sortUtils";
import { countActiveDetailFilters, DetailFilterState } from "../utils/filterUtils";
import FilterPanel, { ColumnVisibility, hasSelectedFilterChips } from "./FilterPanel";
import SearchTargetModal from "./SearchTargetModal";
import ListToolbar, { SortOption } from "@/app/components/ListToolbar";
import { CHARACTER_UI_COLORS as UI } from "../../components/StyleDesign";

// モーダルを閉じたときに並べる検索対象タグの最大数（超えた分は "+N" で省略）
export const MAX_VISIBLE_SEARCH_TAGS = 3;

const CHARACTER_SORT_OPTIONS: SortOption<SortField>[] = [
    { value: "name", label: "名前順" },
    { value: "real_name", label: "本名順" },
    { value: "age", label: "年齢順" },
    { value: "real_age", label: "実年齢順" },
    { value: "apparent_age", label: "見た目年齢順" },
    { value: "death_age", label: "享年順" },
    { value: "height", label: "身長順" },
    { value: "birthday", label: "誕生日順" },
    { value: "created_at", label: "作成日時順" },
    { value: "updated_at", label: "更新日時順" },
    { value: "random", label: "ランダム" },
];

function isRelationshipTarget(target: SearchTarget): boolean {
    return target === "relationship_target" || target === "relationship_name";
}

type Setter<T> = (value: T | ((prev: T) => T)) => void;

type CharacterToolbarProps = {
    isAdmin?: boolean;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    searchSelection: SearchSelectionState;
    setSearchSelection: React.Dispatch<React.SetStateAction<SearchSelectionState>>;
    sortField: SortField;
    setSortField: (field: SortField) => void;
    sortOrder: SortOrder;
    setSortOrder: React.Dispatch<React.SetStateAction<SortOrder>>;
    randomKey: number;
    setRandomKey: React.Dispatch<React.SetStateAction<number>>;
    workOptions: string[];
    genderOptions: string[];
    detailFilters: DetailFilterState;
    setDetailFilters: Setter<DetailFilterState>;
    visibleColumns: ColumnVisibility;
    setVisibleColumns: Setter<ColumnVisibility>;
    onResetFilter: () => void;
};

export default function CharacterToolbar({
    isAdmin = false,
    searchQuery,
    setSearchQuery,
    searchSelection,
    setSearchSelection,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    randomKey: _randomKey,
    setRandomKey,
    workOptions,
    genderOptions,
    detailFilters,
    setDetailFilters,
    visibleColumns,
    setVisibleColumns,
    onResetFilter,
}: CharacterToolbarProps) {
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);
    const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);

    const activeFilterCount = countActiveDetailFilters(detailFilters);
    const showResetButton = activeFilterCount > 0 || hasSelectedFilterChips(detailFilters);

    const toolbarTags: string[] = searchSelection.isAll
        ? [
            "すべて",
            ...searchSelection.targets
                .filter(isRelationshipTarget)
                .map((t) => getSearchTargetLabel(t)),
        ]
        : searchSelection.targets.map((t) => getSearchTargetLabel(t));

    const filterButton = (
        <div className="relative shrink-0">
            <button
                type="button"
                onClick={() => setIsOpenFilterModal(true)}
                className={`h-[38px] border px-3 rounded-lg text-sm transition flex items-center justify-center cursor-pointer ${
                    activeFilterCount > 0
                        ? UI.accentSoftBtn
                        : `${UI.surfaceWhite} ${UI.borderLine} ${UI.textSecondary} ${UI.hoverSoft}`
                }`}
                title="表示設定・絞り込みフィルター"
                aria-label="表示設定・絞り込みフィルター"
            >
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h14l-5.5 6.2V16l-3-1.5v-3.3L3 5z" />
                </svg>
            </button>

            {activeFilterCount > 0 && (
                <span
                    className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full ${UI.badgeActive} text-[11px] font-bold flex items-center justify-center leading-none pointer-events-none`}
                    title={`適用中のフィルター: ${activeFilterCount}件`}
                >
                    {activeFilterCount}
                </span>
            )}
        </div>
    );

    return (
        <>
            <ListToolbar<SortField>
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onOpenTargetModal={() => setIsOpenTargetModal(true)}
                searchTags={toolbarTags}
                maxVisibleTags={MAX_VISIBLE_SEARCH_TAGS}
                highlightAllTag
                sortField={sortField}
                setSortField={setSortField}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
                setRandomKey={setRandomKey}
                sortOptions={CHARACTER_SORT_OPTIONS}
                rightActions={filterButton}
                showResetButton={showResetButton}
                onResetFilter={onResetFilter}
                resetLabel="絞り込みリセット"
            />

            {/* フィルターパネル（ポータルモーダル） */}
            <FilterPanel
                isOpen={isOpenFilterModal}
                onClose={() => setIsOpenFilterModal(false)}
                isAdmin={isAdmin}
                workOptions={workOptions}
                genderOptions={genderOptions}
                detailFilters={detailFilters}
                setDetailFilters={setDetailFilters}
                visibleColumns={visibleColumns}
                setVisibleColumns={setVisibleColumns}
                onResetFilter={onResetFilter}
            />

            {/* 検索対象選択モーダル */}
            <SearchTargetModal
                isOpen={isOpenTargetModal}
                onClose={() => setIsOpenTargetModal(false)}
                searchSelection={searchSelection}
                setSearchSelection={setSearchSelection}
            />
        </>
    );
}