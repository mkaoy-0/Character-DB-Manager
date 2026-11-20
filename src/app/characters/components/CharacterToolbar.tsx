// src/app/characters/components/CharacterToolbar.tsx
'use client';

import React, { useRef, useState } from "react";
import {
    getSearchTargetLabel,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import { SortField, SortOrder } from "../utils/sortUtils";
import FilterPanel, { ColumnVisibility } from "./FilterPanel";
import SearchTargetModal from "./SearchTargetModal";
import { CHARACTER_UI_COLORS as UI } from "./Style_allChara";

// モーダルを閉じたときに並べる検索対象タグの最大数（超えた分は "+N" で省略）
export const MAX_VISIBLE_SEARCH_TAGS = 3;

function isRelationshipTarget(target: SearchTarget): boolean {
    return target === "relationship_target" || target === "relationship_name";
}

type Setter<T> = (value: T | ((prev: T) => T)) => void;

type CharacterToolbarProps = {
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
    selectedWorks: string[];
    setSelectedWorks: Setter<string[]>;
    selectedGenders: string[];
    setSelectedGenders: Setter<string[]>;
    selectedCategories: string[];
    setSelectedCategories: Setter<string[]>;
    isAgeFilterEnabled: boolean;
    setIsAgeFilterEnabled: Setter<boolean>;
    minAge: string;
    setMinAge: Setter<string>;
    maxAge: string;
    setMaxAge: Setter<string>;
    isRealAgeFilterEnabled: boolean;
    setIsRealAgeFilterEnabled: Setter<boolean>;
    minRealAge: string;
    setMinRealAge: Setter<string>;
    maxRealAge: string;
    setMaxRealAge: Setter<string>;
    isHeightFilterEnabled: boolean;
    setIsHeightFilterEnabled: Setter<boolean>;
    minHeight: string;
    setMinHeight: Setter<string>;
    maxHeight: string;
    setMaxHeight: Setter<string>;
    selectedBirthMonths: string[];
    setSelectedBirthMonths: Setter<string[]>;
    visibleColumns: ColumnVisibility;
    setVisibleColumns: Setter<ColumnVisibility>;
    onResetFilter: () => void;
};

export default function CharacterToolbar({
    searchQuery,
    setSearchQuery,
    searchSelection,
    setSearchSelection,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    randomKey,
    setRandomKey,
    workOptions,
    genderOptions,
    selectedWorks,
    setSelectedWorks,
    selectedGenders,
    setSelectedGenders,
    selectedCategories,
    setSelectedCategories,
    isAgeFilterEnabled,
    setIsAgeFilterEnabled,
    minAge,
    setMinAge,
    maxAge,
    setMaxAge,
    isRealAgeFilterEnabled,
    setIsRealAgeFilterEnabled,
    minRealAge,
    setMinRealAge,
    maxRealAge,
    setMaxRealAge,
    isHeightFilterEnabled,
    setIsHeightFilterEnabled,
    minHeight,
    setMinHeight,
    maxHeight,
    setMaxHeight,
    selectedBirthMonths,
    setSelectedBirthMonths,
    visibleColumns,
    setVisibleColumns,
    onResetFilter,
}: CharacterToolbarProps) {
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);
    const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);

    const activeFilterCount =
        selectedWorks.length +
        selectedGenders.length +
        selectedCategories.length +
        (isAgeFilterEnabled ? 1 : 0) +
        (isRealAgeFilterEnabled ? 1 : 0) +
        (isHeightFilterEnabled ? 1 : 0) +
        selectedBirthMonths.length;

    const handleSortActionClick = () => {
        if (sortField === "random") {
            setRandomKey((prev) => prev + 1);
        } else {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        }
    };

    const toolbarTags: string[] = searchSelection.isAll
        ? [
              "すべて",
              ...searchSelection.targets
                  .filter(isRelationshipTarget)
                  .map((t) => getSearchTargetLabel(t)),
          ]
        : searchSelection.targets.map((t) => getSearchTargetLabel(t));

    const visibleTags = toolbarTags.slice(0, MAX_VISIBLE_SEARCH_TAGS);
    const hiddenTagCount = Math.max(0, toolbarTags.length - MAX_VISIBLE_SEARCH_TAGS);

    return (
        <div className="mb-4">
            <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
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
                            {/* メニューアイコン */}
                            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                            </svg>
                        </button>

                        <div
                            onClick={() => searchInputRef.current?.focus()}
                            className="flex items-center gap-2 px-3 py-2 w-full cursor-text"
                        >
                            {/* 虫眼鏡アイコン */}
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
                                className={`px-2 py-0.5 rounded-full border font-medium ${
                                    tagLabel === "すべて" ? UI.tagAll : UI.tagDefault
                                }`}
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

                {/* 並べ替え・フィルターコントロール */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    {/* 並べ替えアイコンボタン（昇順/降順反転・ランダム時シャッフル）＋ select */}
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
                                /* シャッフルアイコン */
                                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 4h-2.5l-7 12H4M4 4h2.5l2.2 3.8M13.5 16H16M14.5 2.5L16.5 4l-2 1.5M14.5 14.5L16.5 16l-2 1.5" />
                                </svg>
                            ) : (
                                /* 昇順／降順アイコン（desc 時に上下反転） */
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
                            onChange={(e) => setSortField(e.target.value as SortField)}
                            aria-label="並べ替え項目"
                            className="px-3 py-2 bg-transparent text-black text-sm focus:outline-none cursor-pointer"
                        >
                            <option value="name">名前順</option>
                            <option value="real_name">本名順</option>
                            <option value="age">年齢順</option>
                            <option value="real_age">実年齢順</option>
                            <option value="height">身長順</option>
                            <option value="birthday">誕生日順</option>
                            <option value="created_at">作成日時順</option>
                            <option value="updated_at">更新日時順</option>
                            <option value="random">ランダム</option>
                        </select>
                    </div>

                    {/* フィルターアイコンボタン（条件設定中に右上バッジ） */}
                    <div className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsOpenFilterModal(true)}
                            className={`border px-3 py-2 rounded-lg text-sm transition flex items-center justify-center ${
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

                    {/* 絞り込みリセットボタン（フィルター設定中のみ表示） */}
                    {activeFilterCount > 0 && (
                        <button
                            type="button"
                            onClick={onResetFilter}
                            className={`border ${UI.resetBtn} px-2.5 py-2 rounded-lg text-xs font-medium transition shrink-0`}
                        >
                            絞り込みリセット
                        </button>
                    )}
                </div>
            </div>

            {/* フィルターパネル（ポータルモーダル） */}
            <FilterPanel
                isOpen={isOpenFilterModal}
                onClose={() => setIsOpenFilterModal(false)}
                workOptions={workOptions}
                genderOptions={genderOptions}
                selectedWorks={selectedWorks}
                setSelectedWorks={setSelectedWorks}
                selectedGenders={selectedGenders}
                setSelectedGenders={setSelectedGenders}
                selectedCategories={selectedCategories}
                setSelectedCategories={setSelectedCategories}
                isAgeFilterEnabled={isAgeFilterEnabled}
                setIsAgeFilterEnabled={setIsAgeFilterEnabled}
                minAge={minAge}
                setMinAge={setMinAge}
                maxAge={maxAge}
                setMaxAge={setMaxAge}
                isRealAgeFilterEnabled={isRealAgeFilterEnabled}
                setIsRealAgeFilterEnabled={setIsRealAgeFilterEnabled}
                minRealAge={minRealAge}
                setMinRealAge={setMinRealAge}
                maxRealAge={maxRealAge}
                setMaxRealAge={setMaxRealAge}
                isHeightFilterEnabled={isHeightFilterEnabled}
                setIsHeightFilterEnabled={setIsHeightFilterEnabled}
                minHeight={minHeight}
                setMinHeight={setMinHeight}
                maxHeight={maxHeight}
                setMaxHeight={setMaxHeight}
                selectedBirthMonths={selectedBirthMonths}
                setSelectedBirthMonths={setSelectedBirthMonths}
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
        </div>
    );
}