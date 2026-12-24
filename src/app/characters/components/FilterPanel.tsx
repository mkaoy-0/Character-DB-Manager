// src/app/characters/components/FilterPanel.tsx
'use client';

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getContrastTextColor } from "./ColorPicker";
import { CHARACTER_UI_COLORS as UI } from "../../components/StyleDesign";
import {
    countActiveDetailFilters,
    DetailFilterState,
    isDetailFilterActive,
    RangeFilterValue,
    VisibilityOption,
} from "../utils/filterUtils";

// 一覧テーブルの各列の表示・非表示状態
export type ColumnVisibility = {
    works: boolean;
    gender: boolean;
    age: boolean;
    height: boolean;
    birthday: boolean;
    firstPerson: boolean;
    secondPerson: boolean;
    likes: boolean;
    dislikes: boolean;
    skills: boolean;
    relationships: boolean;
    themeColor: boolean;
    themeCategory: boolean;
    timestamps: boolean;
};

type Setter<T> = (value: T | ((prev: T) => T)) => void;

type FilterPanelProps = {
    isOpen: boolean;
    onClose: () => void;
    isAdmin?: boolean;
    workOptions: string[];
    genderOptions: string[];
    detailFilters: DetailFilterState;
    setDetailFilters: Setter<DetailFilterState>;
    visibleColumns: ColumnVisibility;
    setVisibleColumns: Setter<ColumnVisibility>;
    onResetFilter: () => void;
};

type FilterRowKey = keyof ColumnVisibility | "visibility";

type FilterRowConfig = {
    key: FilterRowKey;
    label: string;
    hasFilter: boolean;
    hasColumnToggle: boolean;
    adminOnly?: boolean;
};

// パネル内の各行設定（列の表示トグル有無・詳細フィルター有無）
const FILTER_ROW_CONFIGS: FilterRowConfig[] = [
    { key: "visibility", label: "公開状態", hasFilter: true, hasColumnToggle: false, adminOnly: true },
    { key: "works", label: "登場作品", hasFilter: true, hasColumnToggle: true },
    { key: "gender", label: "性別", hasFilter: true, hasColumnToggle: true },
    { key: "age", label: "年齢", hasFilter: true, hasColumnToggle: true },
    { key: "height", label: "身長", hasFilter: true, hasColumnToggle: true },
    { key: "birthday", label: "誕生日", hasFilter: true, hasColumnToggle: true },
    { key: "firstPerson", label: "一人称", hasFilter: false, hasColumnToggle: true },
    { key: "secondPerson", label: "二人称", hasFilter: false, hasColumnToggle: true },
    { key: "likes", label: "好きなもの", hasFilter: false, hasColumnToggle: true },
    { key: "dislikes", label: "嫌いなもの", hasFilter: false, hasColumnToggle: true },
    { key: "skills", label: "特技", hasFilter: false, hasColumnToggle: true },
    { key: "themeColor", label: "イメージカラー", hasFilter: false, hasColumnToggle: true },
    { key: "themeCategory", label: "色分類", hasFilter: true, hasColumnToggle: true },
    { key: "timestamps", label: "更新 / 作成日時", hasFilter: false, hasColumnToggle: true },
];

const VISIBILITY_CHIPS: { value: VisibilityOption; label: string }[] = [
    { value: "public", label: "公開のみ" },
    { value: "private", label: "非公開のみ" },
];

const FILTER_LAYOUT = {
    listContainer: `divide-y divide-gray-300 border-t border-b ${UI.borderLine}`,
    itemHeader: `flex items-stretch justify-between min-h-[52px] ${UI.surfaceWhite}`,
    accordionTrigger: "flex-1 flex items-center justify-end gap-2 px-4 py-3 cursor-pointer select-none transition",
    chipGroup: "flex flex-wrap gap-2",
    rangeBox: `p-3 ${UI.surfaceWhite} border ${UI.borderSubtle} rounded-lg space-y-2`,
    rangeLabel: "flex items-center gap-2 cursor-pointer select-none font-medium text-xs",
    rangeInputRow: "flex items-center gap-2 text-xs pl-6",
    rangeInput: `border ${UI.borderLine} px-3 py-1.5 rounded-lg w-24 ${UI.surfaceWhite}`,
} as const;

type RangeFilterFieldProps = {
    label: string;
    unit: string;
    value: RangeFilterValue;
    onChange: (next: RangeFilterValue) => void;
};

// 数値範囲（下限〜上限）の絞り込み入力コンポーネント
function RangeFilterField({
    label,
    unit,
    value,
    onChange,
}: RangeFilterFieldProps) {
    return (
        <div className={FILTER_LAYOUT.rangeBox}>
            <label className={FILTER_LAYOUT.rangeLabel}>
                <input
                    type="checkbox"
                    checked={value.enabled}
                    onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
                    className="sr-only"
                />
                <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 transition ${value.enabled ? `${UI.accentBg} text-white` : UI.uncheckedBox
                        }`}
                >
                    {value.enabled ? "✓" : ""}
                </span>
                <span>{label}</span>
            </label>
            {value.enabled && (
                <div className={FILTER_LAYOUT.rangeInputRow}>
                    <input
                        type="number"
                        placeholder="下限"
                        value={value.min}
                        onChange={(e) => onChange({ ...value, min: e.target.value })}
                        className={FILTER_LAYOUT.rangeInput}
                    />
                    <span>{unit} 〜</span>
                    <input
                        type="number"
                        placeholder="上限"
                        value={value.max}
                        onChange={(e) => onChange({ ...value, max: e.target.value })}
                        className={FILTER_LAYOUT.rangeInput}
                    />
                    <span>{unit}</span>
                </div>
            )}
        </div>
    );
}

type FilterChipProps = {
    label: string;
    checked: boolean;
    onClick: () => void;
    style?: React.CSSProperties;
    className?: string;
};

// 複数選択チップボタン
function FilterChip({ label, checked, onClick, style, className }: FilterChipProps) {
    const checkedStateClass = `bg-blue-500 text-white border-blue-500 font-medium ${UI.accentRing}`;
    const uncheckedStateClass = `${UI.surfaceWhite} ${UI.textSecondary} ${UI.borderSubtle} ${UI.hoverLight}`;

    return (
        <button
            type="button"
            onClick={onClick}
            style={style}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer border text-xs transition select-none ${checked ? checkedStateClass : uncheckedStateClass
                } ${className || ""}`}
        >
            <span>{label}</span>
        </button>
    );
}

type ArrayFilterKey =
    | "selectedWorks"
    | "selectedGenders"
    | "selectedCategories"
    | "selectedBirthMonths"
    | "selectedVisibility";

// 範囲指定フィルターのキー一覧に見た目年齢(apparentAgeRange)と享年(deathAgeRange)を追加
type RangeFilterKey =
    | "ageRange"
    | "realAgeRange"
    | "apparentAgeRange"
    | "deathAgeRange"
    | "heightRange";

export function hasSelectedFilterChips(filters: DetailFilterState): boolean {
    return (
        (filters.selectedWorks?.length ?? 0) > 0 ||
        (filters.selectedGenders?.length ?? 0) > 0 ||
        (filters.selectedCategories?.length ?? 0) > 0 ||
        (filters.selectedBirthMonths?.length ?? 0) > 0 ||
        (filters.selectedVisibility?.length ?? 0) > 0
    );
}

export default function FilterPanel({
    isOpen,
    onClose,
    isAdmin = false,
    workOptions,
    genderOptions,
    detailFilters,
    setDetailFilters,
    visibleColumns,
    setVisibleColumns,
    onResetFilter,
}: FilterPanelProps) {
    const [mounted, setMounted] = useState(false);
    const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({});

    // 誕生月（1〜12月）の選択肢を生成
    const monthOptions = useMemo(
        () => Array.from({ length: 12 }, (_, i) => (i + 1).toString()),
        []
    );

    useEffect(() => {
        setMounted(true);
    }, []);

    // モーダル表示中は背景のスクロールを固定
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    const toggleAccordion = (key: string) => {
        setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    // 配列系フィルターの選択トグル
    const toggleArrayItem = (key: ArrayFilterKey, item: string) => {
        setDetailFilters((prev) => {
            const currentList = (prev[key] ?? []) as string[];
            const nextList = currentList.includes(item)
                ? currentList.filter((i) => i !== item)
                : [...currentList, item];
            return { ...prev, [key]: nextList };
        });
    };

    // 範囲系フィルター（年齢・実年齢・見た目年齢・享年・身長）の更新
    const updateRange = (key: RangeFilterKey, next: RangeFilterValue) => {
        setDetailFilters((prev) => ({ ...prev, [key]: next }));
    };

    // 一覧テーブル列の表示切り替え
    const toggleColumn = (key: keyof ColumnVisibility) => {
        setVisibleColumns((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const activeFilterCount = countActiveDetailFilters(detailFilters);
    const showResetButton = activeFilterCount > 0 || hasSelectedFilterChips(detailFilters);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 p-4 sm:p-6 backdrop-blur-sm pointer-events-auto"
            onClick={onClose}
        >
            <div
                className={`${UI.surfaceWhite} w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-black animate-in fade-in zoom-in-95 duration-150`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* ヘッダー */}
                <div className={`flex items-center justify-between px-6 py-4 border-b ${UI.borderLine} ${UI.surfaceSubtle} shrink-0`}>
                    <div className="flex items-center gap-2">
                        <h2 className={`font-bold text-lg ${UI.textPrimary}`}>表示設定・絞り込みフィルター</h2>
                        {activeFilterCount > 0 && (
                            <span className={`${UI.badgeActive} text-xs px-2 py-0.5 rounded-full`}>
                                {activeFilterCount}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`${UI.textMuted} hover:text-black text-sm px-2 py-1 rounded-lg ${UI.hoverLight} transition`}
                    >
                        ✕
                    </button>
                </div>

                {/* フィルター項目一覧 */}
                <div className="p-6 overflow-y-auto text-sm flex-1">
                    <div className={FILTER_LAYOUT.listContainer}>
                        {FILTER_ROW_CONFIGS.filter((row) => !row.adminOnly || isAdmin).map(
                            ({ key, label, hasFilter, hasColumnToggle }, index) => {
                                const isVisible = hasColumnToggle ? Boolean(visibleColumns[key as keyof ColumnVisibility]) : true;
                                const isOpen = Boolean(openAccordions[key]);

                                // 各行の「設定中」バッジ表示判定
                                let hasActiveSubFilter = false;
                                if (key === "visibility") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "selectedVisibility");
                                }
                                if (key === "works") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "selectedWorks");
                                }
                                if (key === "gender") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "selectedGenders");
                                }
                                if (key === "themeCategory") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "selectedCategories");
                                }
                                // 年齢・実年齢・見た目年齢・享年のいずれかが有効なら「設定中」にする
                                if (key === "age") {
                                    hasActiveSubFilter =
                                        isDetailFilterActive(detailFilters, "ageRange") ||
                                        isDetailFilterActive(detailFilters, "realAgeRange") ||
                                        isDetailFilterActive(detailFilters, "apparentAgeRange") ||
                                        isDetailFilterActive(detailFilters, "deathAgeRange");
                                }
                                if (key === "height") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "heightRange");
                                }
                                if (key === "birthday") {
                                    hasActiveSubFilter = isDetailFilterActive(detailFilters, "selectedBirthMonths");
                                }

                                return (
                                    <div key={`${key}-${index}`} className="transition">
                                        <div className={FILTER_LAYOUT.itemHeader}>
                                            {hasColumnToggle ? (
                                                <label className="flex items-center gap-2.5 px-4 py-3 cursor-pointer select-none shrink-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={isVisible}
                                                        onChange={() => toggleColumn(key as keyof ColumnVisibility)}
                                                        className="sr-only"
                                                    />
                                                    <span
                                                        className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 transition ${isVisible ? `${UI.accentBg} text-white` : UI.uncheckedBox
                                                            }`}
                                                    >
                                                        {isVisible ? "✓" : ""}
                                                    </span>
                                                    <span className={`${isVisible ? UI.textPrimary : `${UI.textSubtle} line-through`}`}>
                                                        {label}
                                                    </span>
                                                </label>
                                            ) : (
                                                <div className="flex items-center px-4 py-3 select-none shrink-0">
                                                    <span className={UI.textPrimary}>{label}</span>
                                                </div>
                                            )}

                                            {hasFilter && (
                                                <div
                                                    role="button"
                                                    tabIndex={0}
                                                    aria-expanded={isOpen}
                                                    onClick={() => toggleAccordion(key)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            toggleAccordion(key);
                                                        }
                                                    }}
                                                    className={`${FILTER_LAYOUT.accordionTrigger} ${UI.rowHover}`}
                                                >
                                                    {hasActiveSubFilter && (
                                                        <span className={`${UI.badgeActive} px-2 py-0.5 rounded-full text-[10px] font-medium`}>
                                                            設定中
                                                        </span>
                                                    )}
                                                    <span className={`inline-flex items-center gap-1 text-xs ${UI.textMuted} hover:text-black px-2 py-1 transition`}>
                                                        {isOpen ? "閉じる ▲" : "詳細フィルター ▼"}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {hasFilter && isOpen && (
                                            <div className={`px-4 py-4 ${UI.surfaceAccordion} border-t ${UI.borderLine} space-y-3`}>
                                                {key === "visibility" && (
                                                    <div className={FILTER_LAYOUT.chipGroup}>
                                                        {VISIBILITY_CHIPS.map((opt) => (
                                                            <FilterChip
                                                                key={opt.value}
                                                                label={opt.label}
                                                                checked={(detailFilters.selectedVisibility ?? []).includes(opt.value)}
                                                                onClick={() => toggleArrayItem("selectedVisibility", opt.value)}
                                                            />
                                                        ))}
                                                    </div>
                                                )}

                                                {key === "works" && (
                                                    <div className={FILTER_LAYOUT.chipGroup}>
                                                        {workOptions.map((work) => (
                                                            <FilterChip
                                                                key={work}
                                                                label={work}
                                                                checked={detailFilters.selectedWorks.includes(work)}
                                                                onClick={() => toggleArrayItem("selectedWorks", work)}
                                                            />
                                                        ))}
                                                    </div>
                                                )}

                                                {key === "gender" && (
                                                    <div className={FILTER_LAYOUT.chipGroup}>
                                                        {genderOptions.map((gender) => (
                                                            <FilterChip
                                                                key={gender}
                                                                label={gender}
                                                                checked={detailFilters.selectedGenders.includes(gender)}
                                                                onClick={() => toggleArrayItem("selectedGenders", gender)}
                                                            />
                                                        ))}
                                                    </div>
                                                )}

                                                {key === "themeCategory" && (
                                                    <div className={FILTER_LAYOUT.chipGroup}>
                                                        {Object.entries(COLOR_MAP).map(([category, hex]) => {
                                                            const checked = detailFilters.selectedCategories.includes(category);
                                                            return (
                                                                <FilterChip
                                                                    key={category}
                                                                    label={category}
                                                                    checked={checked}
                                                                    onClick={() => toggleArrayItem("selectedCategories", category)}
                                                                    style={{ backgroundColor: hex, color: getContrastTextColor(hex) }}
                                                                    className={checked ? "border-blue-600" : "opacity-90 hover:opacity-100"}
                                                                />
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* 年齢・実年齢・見た目年齢・享年の4項目で範囲指定 */}
                                                {key === "age" && (
                                                    <div className="space-y-3">
                                                        <RangeFilterField
                                                            label="年齢で絞り込む"
                                                            unit="歳"
                                                            value={detailFilters.ageRange}
                                                            onChange={(next) => updateRange("ageRange", next)}
                                                        />
                                                        <RangeFilterField
                                                            label="実年齢で絞り込む"
                                                            unit="歳"
                                                            value={detailFilters.realAgeRange}
                                                            onChange={(next) => updateRange("realAgeRange", next)}
                                                        />
                                                        <RangeFilterField
                                                            label="見た目年齢で絞り込む"
                                                            unit="歳"
                                                            value={detailFilters.apparentAgeRange}
                                                            onChange={(next) => updateRange("apparentAgeRange", next)}
                                                        />
                                                        <RangeFilterField
                                                            label="享年で絞り込む"
                                                            unit="歳"
                                                            value={detailFilters.deathAgeRange}
                                                            onChange={(next) => updateRange("deathAgeRange", next)}
                                                        />
                                                    </div>
                                                )}

                                                {key === "height" && (
                                                    <div className="space-y-3">
                                                        <RangeFilterField
                                                            label="身長で絞り込む"
                                                            unit="cm"
                                                            value={detailFilters.heightRange}
                                                            onChange={(next) => updateRange("heightRange", next)}
                                                        />
                                                    </div>
                                                )}

                                                {key === "birthday" && (
                                                    <div className={FILTER_LAYOUT.chipGroup}>
                                                        {monthOptions.map((monthStr) => (
                                                            <FilterChip
                                                                key={monthStr}
                                                                label={`${monthStr}月`}
                                                                checked={detailFilters.selectedBirthMonths.includes(monthStr)}
                                                                onClick={() => toggleArrayItem("selectedBirthMonths", monthStr)}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* フッター */}
                <div className={`flex items-center justify-between px-6 py-3 border-t ${UI.borderLine} ${UI.surfaceSubtle} shrink-0`}>
                    {showResetButton ? (
                        <button
                            type="button"
                            onClick={onResetFilter}
                            className={`text-xs ${UI.textMuted} hover:text-black underline`}
                        >
                            絞り込み条件をクリア
                        </button>
                    ) : (
                        <span />
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className={`px-6 py-2 ${UI.accentBg} text-white rounded-lg ${UI.accentBgHover} transition font-medium text-sm shadow-sm`}
                    >
                        閉じる
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
