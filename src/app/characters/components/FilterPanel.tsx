// src/app/characters/components/FilterPanel.tsx
'use client';

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getContrastTextColor } from "./ColorPicker";
import { CHARACTER_UI_COLORS as UI } from "../../components/StyleDesign";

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
        <div className={FILTER_LAYOUT.rangeBox}>
            <label className={FILTER_LAYOUT.rangeLabel}>
                <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="sr-only"
                />
                <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 transition ${isEnabled ? `${UI.accentBg} text-white` : UI.uncheckedBox
                        }`}
                >
                    {isEnabled ? "✓" : ""}
                </span>
                <span>{label}</span>
            </label>
            {isEnabled && (
                <div className={FILTER_LAYOUT.rangeInputRow}>
                    <input
                        type="number"
                        placeholder="下限"
                        value={minVal}
                        onChange={(e) => setMinVal(e.target.value)}
                        className={FILTER_LAYOUT.rangeInput}
                    />
                    <span>{unit} 〜</span>
                    <input
                        type="number"
                        placeholder="上限"
                        value={maxVal}
                        onChange={(e) => setMaxVal(e.target.value)}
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

export default function FilterPanel({
    isOpen,
    onClose,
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
    const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({});

    useEffect(() => {
        setMounted(true);
    }, []);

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
        setVisibleColumns((prev) => ({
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

                <div className="p-6 overflow-y-auto text-sm flex-1">
                    <div className={FILTER_LAYOUT.listContainer}>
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
                                    <div className={FILTER_LAYOUT.itemHeader}>
                                        <label className="flex items-center gap-2.5 px-4 py-3 cursor-pointer select-none shrink-0">
                                            <input
                                                type="checkbox"
                                                checked={isVisible}
                                                onChange={() => toggleColumn(key)}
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
                                            {key === "works" && (
                                                <div className={FILTER_LAYOUT.chipGroup}>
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
                                                <div className={FILTER_LAYOUT.chipGroup}>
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
                                                <div className={FILTER_LAYOUT.chipGroup}>
                                                    {Object.entries(COLOR_MAP).map(([category, hex]) => {
                                                        const checked = selectedCategories.includes(category);
                                                        return (
                                                            <FilterChip
                                                                key={category}
                                                                label={category}
                                                                checked={checked}
                                                                onClick={() => toggleItem(category, selectedCategories, setSelectedCategories)}
                                                                style={{ backgroundColor: hex, color: getContrastTextColor(hex) }}
                                                                className={checked ? "border-blue-600" : "opacity-90 hover:opacity-100"}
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
                                                <div className={FILTER_LAYOUT.chipGroup}>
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

                <div className={`flex items-center justify-between px-6 py-3 border-t ${UI.borderLine} ${UI.surfaceSubtle} shrink-0`}>
                    {activeFilterCount > 0 ? (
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