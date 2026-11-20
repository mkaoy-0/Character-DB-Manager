// src/app/characters/components/FilterPanel.tsx
'use client';

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getContrastTextColor } from "./colorPicker";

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

const COLUMN_CONFIGS: { key: keyof ColumnVisibility; label: string; hasFilter: boolean }[] = [
    { key: "works", label: "登場作品", hasFilter: true },
    { key: "gender", label: "性別", hasFilter: true },
    { key: "age", label: "年齢 / 実年齢", hasFilter: true },
    { key: "height", label: "身長", hasFilter: true },
    { key: "birthday", label: "誕生日", hasFilter: true },
    { key: "firstPerson", label: "一人称", hasFilter: false },
    { key: "secondPerson", label: "二人称", hasFilter: false },
    { key: "likes", label: "好きなもの", hasFilter: false },
    { key: "dislikes", label: "嫌いなもの", hasFilter: false },
    { key: "skills", label: "特技", hasFilter: false },
    { key: "themeColor", label: "イメージカラー", hasFilter: false },
    { key: "themeCategory", label: "色分類", hasFilter: true },
    { key: "timestamps", label: "更新 / 作成日時", hasFilter: false },

];

const FILTER_STYLES = {
    // アクセント（blue系）
    accentBg: "bg-blue-600",
    accentBgHover: "hover:bg-blue-700",
    accentText: "text-blue-600",
    accentTextHover: "hover:text-blue-800",
    accentSoftBg: "bg-blue-50",
    accentSoftBgHover: "hover:bg-blue-100",
    accentRing: "ring-2 ring-blue-600",
    accentCheckbox: "text-blue-600",
    badgeActive: "bg-blue-600 text-white",

    // ニュートラル（gray系）
    surfaceWhite: "bg-white",
    surfaceSubtle: "bg-gray-50",
    surfaceAccordion: "bg-gray-50/70",
    textPrimary: "text-gray-800",
    textMuted: "text-gray-500",
    textSubtle: "text-gray-400",
    borderLine: "border-gray-300",
    hoverSubtle: "hover:bg-gray-200",
    rowHover: "hover:bg-gray-50/90",

    // リスト・共通レイアウト・パーツ
    listContainer: "divide-y divide-gray-300 border-t border-b border-gray-300",
    itemHeader: "flex items-stretch justify-between min-h-[52px] bg-white",
    accordionTrigger: "flex-1 flex items-center justify-end gap-2 px-4 py-3 cursor-pointer select-none transition",
    chipGroup: "flex flex-wrap gap-2",
    rangeBox: "p-3 bg-white border border-gray-200 rounded-lg space-y-2",
    rangeLabel: "flex items-center gap-2 cursor-pointer select-none font-medium text-xs",
    rangeInputRow: "flex items-center gap-2 text-xs pl-6",
    rangeInput: "border border-gray-300 px-3 py-1.5 rounded-lg w-24 bg-white",
} as const;

/**
 * 範囲フィルター（年齢・身長など）の入力フォームを共通化する内部コンポーネント
 */
type RangeFilterFieldProps = {
    label: string;
    unit: string;
    isEnabled: boolean;
    setIsEnabled: Setter<boolean>;
    minVal: string;
    setMinVal: Setter<string>;
    maxVal: string;
    setMaxVal: Setter<string>;
};

function RangeFilterField({
    label,
    unit,
    isEnabled,
    setIsEnabled,
    minVal,
    setMinVal,
    maxVal,
    setMaxVal,
}: RangeFilterFieldProps) {
    return (
        <div className={FILTER_STYLES.rangeBox}>
            <label className={FILTER_STYLES.rangeLabel}>
                <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className={`rounded ${FILTER_STYLES.accentCheckbox} w-4 h-4`}
                />
                <span>{label}</span>
            </label>
            {isEnabled && (
                <div className={FILTER_STYLES.rangeInputRow}>
                    <input
                        type="number"
                        placeholder="下限"
                        value={minVal}
                        onChange={(e) => setMinVal(e.target.value)}
                        className={FILTER_STYLES.rangeInput}
                    />
                    <span>{unit} 〜</span>
                    <input
                        type="number"
                        placeholder="上限"
                        value={maxVal}
                        onChange={(e) => setMaxVal(e.target.value)}
                        className={FILTER_STYLES.rangeInput}
                    />
                    <span>{unit}</span>
                </div>
            )}
        </div>
    );
}

/**
 * 選択肢のチップ（作品タグ、性別、誕生日、テーマカテゴリなど）を共通化するコンポーネント
 */
type FilterChipProps = {
    label: string;
    checked: boolean;
    onClick: () => void;
    style?: React.CSSProperties;
    className?: string;
};

function FilterChip({ label, checked, onClick, style, className }: FilterChipProps) {
    const checkedStateClass = `${FILTER_STYLES.accentBg} text-white border-blue-600 font-medium ${FILTER_STYLES.accentRing}`;
    const uncheckedStateClass = `${FILTER_STYLES.surfaceWhite} text-gray-700 border-gray-200 hover:bg-gray-100`;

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

export default function FilterPanel({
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
}: FilterPanelProps) {
    const [mounted, setMounted] = useState(false);
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({});

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpenModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpenModal]);

    const toggleAccordion = (key: string) => {
        setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleItem = (
        item: string,
        currentList: string[],
        setter: Setter<string[]>
    ) => {
        if (currentList.includes(item)) {
            setter(currentList.filter((i) => i !== item));
        } else {
            setter([...currentList, item]);
        }
    };

    const toggleColumn = (key: keyof ColumnVisibility) => {
        setVisibleColumns(prev => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const activeFilterCount =
        selectedWorks.length +
        selectedGenders.length +
        selectedCategories.length +
        (isAgeFilterEnabled ? 1 : 0) +
        (isRealAgeFilterEnabled ? 1 : 0) +
        (isHeightFilterEnabled ? 1 : 0) +
        selectedBirthMonths.length;

    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    return (
        <div className="mb-6">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => setIsOpenModal(true)}
                    className={`flex items-center gap-2 border ${FILTER_STYLES.borderLine} px-4 py-2 rounded-lg ${FILTER_STYLES.surfaceWhite} text-black hover:bg-gray-50 transition shadow-sm text-sm font-medium`}
                >
                    <span>表示設定・絞り込みフィルター</span>
                    {activeFilterCount > 0 && (
                        <span className={`${FILTER_STYLES.badgeActive} text-xs px-2 py-0.5 rounded-full`}>
                            {activeFilterCount}
                        </span>
                    )}
                    <span className={`text-xs ${FILTER_STYLES.textMuted}`}>▼</span>
                </button>

                {activeFilterCount > 0 && (
                    <button
                        type="button"
                        onClick={onResetFilter}
                        className={`text-xs ${FILTER_STYLES.textMuted} hover:text-black underline`}
                    >
                        絞り込み条件をクリア
                    </button>
                )}
            </div>

            {isOpenModal && mounted && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className={`${FILTER_STYLES.surfaceWhite} w-full max-w-2xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-black animate-in fade-in zoom-in-95 duration-150`}>

                        <div className={`flex items-center justify-between px-6 py-4 border-b ${FILTER_STYLES.borderLine} ${FILTER_STYLES.surfaceSubtle} shrink-0`}>
                            <div>
                                <h2 className={`font-bold text-lg ${FILTER_STYLES.textPrimary}`}>表示設定・絞り込みフィルター</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className={`${FILTER_STYLES.textSubtle} hover:text-black p-2 rounded-lg ${FILTER_STYLES.hoverSubtle} transition font-bold`}
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto text-sm flex-1">
                            <div className={FILTER_STYLES.listContainer}>
                                {COLUMN_CONFIGS.map(({ key, label, hasFilter }, index) => {
                                    const isVisible = Boolean(visibleColumns[key]);
                                    const isOpen = Boolean(openAccordions[key]);

                                    let hasActiveSubFilter = false;
                                    if (key === "works") hasActiveSubFilter = selectedWorks.length > 0;
                                    if (key === "gender") hasActiveSubFilter = selectedGenders.length > 0;
                                    if (key === "themeCategory") hasActiveSubFilter = selectedCategories.length > 0;
                                    if (key === "age") hasActiveSubFilter = isAgeFilterEnabled || isRealAgeFilterEnabled;
                                    if (key === "height") hasActiveSubFilter = isHeightFilterEnabled;
                                    if (key === "birthday") hasActiveSubFilter = selectedBirthMonths.length > 0;

                                    return (
                                        <div key={`${key}-${index}`} className="transition">
                                            {/* 上下区切り線リストの1行ヘッダー：左は表示切替、中央〜右の余白全体はアコーディオン開閉 */}
                                            <div className={FILTER_STYLES.itemHeader}>
                                                <label className="flex items-center gap-2.5 px-4 py-3 cursor-pointer select-none shrink-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={isVisible}
                                                        onChange={() => toggleColumn(key)}
                                                        className={`rounded ${FILTER_STYLES.accentCheckbox} w-4 h-4`}
                                                    />
                                                    <span className={`font-bold ${isVisible ? FILTER_STYLES.textPrimary : `${FILTER_STYLES.textSubtle} line-through`}`}>
                                                        {label}
                                                    </span>
                                                </label>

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
                                                        className={`${FILTER_STYLES.accordionTrigger} ${FILTER_STYLES.rowHover}`}
                                                    >
                                                        {hasActiveSubFilter && (
                                                            <span className={`${FILTER_STYLES.badgeActive} px-2 py-0.5 rounded-full text-[10px] font-medium`}>
                                                                設定中
                                                            </span>
                                                        )}
                                                        <span className={`inline-flex items-center gap-1.5 text-xs ${FILTER_STYLES.accentText} ${FILTER_STYLES.accentSoftBg} ${FILTER_STYLES.accentSoftBgHover} px-3 py-1.5 rounded-lg transition font-medium`}>
                                                            {isOpen ? "閉じる ▲" : "詳細フィルター ▼"}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* アコーディオン中身（展開すると項目ブロック全体が伸び、下の区切り線も末尾へ移動） */}
                                            {hasFilter && isOpen && (
                                                <div className={`px-4 py-4 ${FILTER_STYLES.surfaceAccordion} border-t ${FILTER_STYLES.borderLine} space-y-3`}>
                                                    {key === "works" && (
                                                        <div className={FILTER_STYLES.chipGroup}>
                                                            {workOptions.map((work) => (
                                                                <FilterChip
                                                                    key={work}
                                                                    label={work}
                                                                    checked={selectedWorks.includes(work)}
                                                                    onClick={() => toggleItem(work, selectedWorks, setSelectedWorks)}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}

                                                    {key === "gender" && (
                                                        <div className={FILTER_STYLES.chipGroup}>
                                                            {genderOptions.map((gender) => (
                                                                <FilterChip
                                                                    key={gender}
                                                                    label={gender}
                                                                    checked={selectedGenders.includes(gender)}
                                                                    onClick={() => toggleItem(gender, selectedGenders, setSelectedGenders)}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}

                                                    {key === "themeCategory" && (
                                                        <div className={FILTER_STYLES.chipGroup}>
                                                            {Object.entries(COLOR_MAP).map(([category, hex]) => {
                                                                const checked = selectedCategories.includes(category);
                                                                return (
                                                                    <FilterChip
                                                                        key={category}
                                                                        label={category}
                                                                        checked={checked}
                                                                        onClick={() => toggleItem(category, selectedCategories, setSelectedCategories)}
                                                                        style={{ backgroundColor: hex, color: getContrastTextColor(hex) }}
                                                                        className={checked ? "font-bold border-blue-600" : "opacity-90 hover:opacity-100"}
                                                                    />
                                                                );
                                                            })}
                                                        </div>
                                                    )}

                                                    {key === "age" && (
                                                        <div className="space-y-3">
                                                            <RangeFilterField
                                                                label="年齢で絞り込む"
                                                                unit="歳"
                                                                isEnabled={isAgeFilterEnabled}
                                                                setIsEnabled={setIsAgeFilterEnabled}
                                                                minVal={minAge}
                                                                setMinVal={setMinAge}
                                                                maxVal={maxAge}
                                                                setMaxVal={setMaxAge}
                                                            />
                                                            <RangeFilterField
                                                                label="実年齢で絞り込む"
                                                                unit="歳"
                                                                isEnabled={isRealAgeFilterEnabled}
                                                                setIsEnabled={setIsRealAgeFilterEnabled}
                                                                minVal={minRealAge}
                                                                setMinVal={setMinRealAge}
                                                                maxVal={maxRealAge}
                                                                setMaxVal={setMaxRealAge}
                                                            />
                                                        </div>
                                                    )}

                                                    {key === "height" && (
                                                        <div className="space-y-3">
                                                            <RangeFilterField
                                                                label="身長で絞り込む"
                                                                unit="cm"
                                                                isEnabled={isHeightFilterEnabled}
                                                                setIsEnabled={setIsHeightFilterEnabled}
                                                                minVal={minHeight}
                                                                setMinVal={setMinHeight}
                                                                maxVal={maxHeight}
                                                                setMaxVal={setMaxHeight}
                                                            />
                                                        </div>
                                                    )}

                                                    {key === "birthday" && (
                                                        <div className={FILTER_STYLES.chipGroup}>
                                                            {months.map((m) => {
                                                                const monthStr = m.toString();
                                                                return (
                                                                    <FilterChip
                                                                        key={m}
                                                                        label={`${m}月`}
                                                                        checked={selectedBirthMonths.includes(monthStr)}
                                                                        onClick={() => toggleItem(monthStr, selectedBirthMonths, setSelectedBirthMonths)}
                                                                    />
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className={`flex items-center justify-end px-6 py-3 border-t ${FILTER_STYLES.borderLine} ${FILTER_STYLES.surfaceSubtle} shrink-0`}>
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className={`px-6 py-2 ${FILTER_STYLES.accentBg} text-white rounded-lg ${FILTER_STYLES.accentBgHover} transition font-medium text-sm shadow-sm`}
                            >
                                閉じる
                            </button>
                        </div>

                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}