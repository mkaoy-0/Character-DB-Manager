// src/app/characters/components/CharacterToolbar.tsx
'use client';

import React, { useEffect, useRef, useState } from "react";
import {
    getSearchTargetLabel,
    INITIAL_SEARCH_SELECTION,
    FIELD_SEARCH_TARGET_OPTIONS,
    RELATIONSHIP_SEARCH_TARGET_OPTIONS,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import { SortField, SortOrder } from "../utils/sortUtils";
import FilterPanel, { ColumnVisibility } from "./FilterPanel";

// モーダルを閉じたときに並べる検索対象タグの最大数（超えた分は "+N" で省略）
export const MAX_VISIBLE_SEARCH_TAGS = 3;

const RELATIONSHIP_TARGETS: SearchTarget[] = [
    "relationship_target",
    "relationship_name",
];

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
    const [mounted, setMounted] = useState(false);
    const [isOpenTargetModal, setIsOpenTargetModal] = useState(false);
    const [isOpenFilterModal, setIsOpenFilterModal] = useState(false);
    const [isRelationshipOpen, setIsRelationshipOpen] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpenTargetModal) {
            document.body.style.overflow = 'hidden';
        } else if (!isOpenFilterModal) {
            document.body.style.overflow = '';
        }
        return () => {
            if (!isOpenFilterModal) {
                document.body.style.overflow = '';
            }
        };
    }, [isOpenTargetModal, isOpenFilterModal]);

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
            setRandomKey(prev => prev + 1);
        } else {
            setSortOrder(prev => prev === "asc" ? "desc" : "asc");
        }
    };

    const handleSelectAll = () => {
        setSearchSelection((prev) => {
            const selectedRelTargets = prev.targets.filter(isRelationshipTarget);
            if (prev.isAll && selectedRelTargets.length > 0) {
                return {
                    isAll: false,
                    targets: selectedRelTargets,
                };
            }
            return INITIAL_SEARCH_SELECTION;
        });
    };

    const handleToggleFieldTarget = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            if (prev.isAll) {
                return {
                    isAll: false,
                    targets: [target],
                };
            }

            const exists = prev.targets.includes(target);
            const nextTargets = exists
                ? prev.targets.filter((t) => t !== target)
                : [...prev.targets, target];

            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });
    };

    const handleToggleRelationshipChild = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            if (prev.isAll) {
                const existsInAll = prev.targets.includes(target);
                const nextTargets = existsInAll
                    ? prev.targets.filter((t) => t !== target)
                    : Array.from(new Set([...prev.targets, target]));

                return {
                    isAll: true,
                    targets: nextTargets,
                };
            }

            const exists = prev.targets.includes(target);
            const nextTargets = exists
                ? prev.targets.filter((t) => t !== target)
                : [...prev.targets, target];

            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });
    };

    const handleToggleRelationshipGroup = () => {
        const currentRelTargets = searchSelection.targets.filter(isRelationshipTarget);
        const hasBoth = RELATIONSHIP_TARGETS.every((t) => currentRelTargets.includes(t));

        setSearchSelection((prev) => {
            if (prev.isAll) {
                const allRelSelected = RELATIONSHIP_TARGETS.every((t) => prev.targets.includes(t));
                const nextTargets = allRelSelected
                    ? prev.targets.filter((t) => !RELATIONSHIP_TARGETS.includes(t))
                    : Array.from(new Set([...prev.targets, ...RELATIONSHIP_TARGETS]));

                return {
                    isAll: true,
                    targets: nextTargets,
                };
            }

            const nextTargets = hasBoth
                ? prev.targets.filter((t) => !RELATIONSHIP_TARGETS.includes(t))
                : Array.from(new Set([...prev.targets, ...RELATIONSHIP_TARGETS]));

            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });

        setIsRelationshipOpen(true);
    };

    const selectedRelCount = RELATIONSHIP_SEARCH_TARGET_OPTIONS.filter((opt) =>
        searchSelection.targets.includes(opt.value)
    ).length;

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
                    <div className="flex items-center border border-gray-300 rounded-lg bg-white text-black overflow-hidden focus-within:ring-2 focus-within:ring-blue-200">
                        <button
                            type="button"
                            onClick={() => setIsOpenTargetModal(true)}
                            className="px-3 py-2 text-gray-700 hover:bg-gray-100 border-r border-gray-200 transition shrink-0 flex items-center justify-center"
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
                            <svg className="w-4 h-4 text-gray-400 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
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
                        </div>
                    </div>

                    {/* 検索欄の直下に検索対象タグを表示 */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs">
                        <span className="text-gray-500">対象:</span>
                        {visibleTags.map((tagLabel, idx) => (
                            <span
                                key={`${tagLabel}-${idx}`}
                                className={`px-2 py-0.5 rounded-full border font-medium ${
                                    tagLabel === "すべて"
                                        ? "bg-blue-50 text-blue-700 border-blue-200"
                                        : "bg-gray-100 text-gray-800 border-gray-200"
                                }`}
                            >
                                {tagLabel}
                            </span>
                        ))}
                        {hiddenTagCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-semibold">
                                +{hiddenTagCount}
                            </span>
                        )}
                    </div>
                </div>

                {/* 並べ替え・フィルターコントロール */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    {/* 並べ替えアイコンボタン（昇順/降順反転・ランダム時シャッフル）＋ select */}
                    <div className="flex items-center border border-gray-300 rounded-lg bg-white text-black overflow-hidden shrink-0">
                        <button
                            type="button"
                            onClick={handleSortActionClick}
                            className={`px-3 py-2 border-r border-gray-200 transition flex items-center justify-center ${
                                sortField === "random"
                                    ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                                    : "text-gray-700 hover:bg-gray-50"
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
                                        sortOrder === "desc" ? "rotate-180 text-blue-600" : ""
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
                                    ? "bg-blue-50 border-blue-400 text-blue-700 hover:bg-blue-100"
                                    : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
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
                                className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center leading-none pointer-events-none"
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
                            className="border border-red-200 bg-red-50 text-red-700 px-2.5 py-2 rounded-lg text-xs font-medium hover:bg-red-100 transition shrink-0"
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
            {mounted && isOpenTargetModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm pointer-events-auto"
                    onClick={() => setIsOpenTargetModal(false)}
                >
                    <div
                        className="bg-white text-black rounded-xl shadow-xl border border-gray-200 w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-4 py-3 border-b flex items-center justify-between">
                            <h2 className="font-bold text-base">検索対象を選択</h2>
                            <button
                                type="button"
                                onClick={() => setIsOpenTargetModal(false)}
                                className="text-gray-500 hover:text-black text-sm px-2 py-1"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto space-y-2 text-sm">
                            {/* 「すべて」行 */}
                            <button
                                type="button"
                                onClick={handleSelectAll}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left transition ${
                                    searchSelection.isAll
                                        ? "border-blue-500 bg-blue-50/70 font-semibold text-blue-900"
                                        : "border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                <span
                                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                        searchSelection.isAll
                                            ? "bg-blue-600 text-white"
                                            : "border border-gray-400 bg-white"
                                    }`}
                                >
                                    {searchSelection.isAll ? "✓" : ""}
                                </span>
                                <span>すべて</span>
                                <span className="text-[11px] text-gray-500 ml-auto">関係性を除く全項目</span>
                            </button>

                            <div className="border-t border-gray-100 pt-2 space-y-1">
                                {FIELD_SEARCH_TARGET_OPTIONS.map((option) => {
                                    const isDirectSelected =
                                        !searchSelection.isAll && searchSelection.targets.includes(option.value);
                                    const isIncludedByAll = searchSelection.isAll;

                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            onClick={() => handleToggleFieldTarget(option.value)}
                                            className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-left transition ${
                                                isDirectSelected
                                                    ? "bg-blue-50/60 text-black font-medium"
                                                    : isIncludedByAll
                                                    ? "text-gray-700 hover:bg-gray-50"
                                                    : "text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            {isDirectSelected ? (
                                                <span className="w-4 h-4 rounded bg-blue-600 text-white flex items-center justify-center text-xs shrink-0">
                                                    ✓
                                                </span>
                                            ) : isIncludedByAll ? (
                                                <span className="w-4 h-4 flex items-center justify-center text-blue-500 font-bold text-sm shrink-0">
                                                    ・
                                                </span>
                                            ) : (
                                                <span className="w-4 h-4 rounded border border-gray-300 bg-white shrink-0" />
                                            )}
                                            <span>{option.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* 「関係性」アコーディオン */}
                            <div className="border-t border-gray-200 pt-2">
                                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-gray-50">
                                    <button
                                        type="button"
                                        onClick={handleToggleRelationshipGroup}
                                        className="flex items-center gap-2.5 text-left flex-1"
                                    >
                                        <span
                                            className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                                selectedRelCount === 2
                                                    ? "bg-blue-600 text-white"
                                                    : selectedRelCount === 1
                                                    ? "bg-blue-100 text-blue-700 border border-blue-400"
                                                    : "border border-gray-300 bg-white"
                                            }`}
                                        >
                                            {selectedRelCount === 2 ? "✓" : selectedRelCount === 1 ? "−" : ""}
                                        </span>
                                        <span className="font-medium">関係性</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setIsRelationshipOpen((prev) => !prev)}
                                        className="text-xs text-gray-500 hover:text-black px-2 py-1"
                                        aria-expanded={isRelationshipOpen}
                                    >
                                        {isRelationshipOpen ? "▲ 閉じる" : "▼ 開く"}
                                    </button>
                                </div>

                                {isRelationshipOpen && (
                                    <div className="pl-7 pr-3 py-1 space-y-1 bg-gray-50/70 rounded-lg mt-1">
                                        {RELATIONSHIP_SEARCH_TARGET_OPTIONS.map((subOpt) => {
                                            const isSubSelected = searchSelection.targets.includes(subOpt.value);

                                            return (
                                                <button
                                                    key={subOpt.value}
                                                    type="button"
                                                    onClick={() => handleToggleRelationshipChild(subOpt.value)}
                                                    className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded text-left hover:bg-white transition"
                                                >
                                                    <span
                                                        className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                                            isSubSelected
                                                                ? "bg-blue-600 text-white"
                                                                : "border border-gray-300 bg-white"
                                                        }`}
                                                    >
                                                        {isSubSelected ? "✓" : ""}
                                                    </span>
                                                    <span>{subOpt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="px-4 py-3 border-t bg-gray-50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsOpenTargetModal(false)}
                                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
                            >
                                完了
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}