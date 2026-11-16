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
    visibleColumns: ColumnVisibility;
    setVisibleColumns: Setter<ColumnVisibility>;
    onResetFilter: () => void;
};

const COLUMN_CONFIGS: { key: keyof ColumnVisibility; label: string; hasFilter: boolean }[] = [
    { key: "works", label: "作品タグ", hasFilter: true },
    { key: "gender", label: "性別", hasFilter: true },
    { key: "themeCategory", label: "テーマカテゴリ", hasFilter: true },
    { key: "age", label: "年齢 / 実年齢", hasFilter: true },
    { key: "height", label: "身長", hasFilter: false },
    { key: "birthday", label: "誕生日", hasFilter: false },
    { key: "firstPerson", label: "一人称", hasFilter: false },
    { key: "secondPerson", label: "二人称", hasFilter: false },
    { key: "likes", label: "好きなもの", hasFilter: false },
    { key: "dislikes", label: "嫌いなもの", hasFilter: false },
    { key: "skills", label: "特技", hasFilter: false },
    { key: "relationships", label: "関係性数", hasFilter: false },
    { key: "themeColor", label: "テーマカラー", hasFilter: false },
];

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

    // ConfirmModal と同じシンプルなスクロールロック処理
    useEffect(() => {
        if (isOpenModal) {
            const scrollY = window.scrollY;
            document.body.style.overflow = 'hidden';
            window.scrollTo(0, scrollY);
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
        (isRealAgeFilterEnabled ? 1 : 0);

    return (
        <div className="mb-6">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => setIsOpenModal(true)}
                    className="flex items-center gap-2 border px-4 py-2 rounded-lg bg-white text-black hover:bg-gray-50 transition shadow-sm text-sm font-medium"
                >
                    <span>表示設定・絞り込みフィルター</span>
                    {activeFilterCount > 0 && (
                        <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                            {activeFilterCount}
                        </span>
                    )}
                    <span className="text-xs text-gray-500">▼</span>
                </button>

                {activeFilterCount > 0 && (
                    <button
                        type="button"
                        onClick={onResetFilter}
                        className="text-xs text-gray-500 hover:text-black underline"
                    >
                        絞り込み条件をクリア
                    </button>
                )}
            </div>

            {isOpenModal && mounted && createPortal(
                /* ★ ConfirmModal と同じ固定オーバーレイ構造（余計な w-screen や h-screen を排除） */
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    {/* モーダル本体：スマホの画面内に安全に収まるように w-full max-w-3xl に調整 */}
                    <div className="bg-white w-full max-w-3xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-black animate-in fade-in zoom-in-95 duration-150">
                        
                        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 shrink-0">
                            <div>
                                <h2 className="font-bold text-lg text-gray-800">表示設定・絞り込みフィルター</h2>
                                <p className="text-xs text-gray-500 mt-0.5">アイコンと名前は常に表示されます。</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className="text-gray-400 hover:text-black p-2 rounded-lg hover:bg-gray-200 transition font-bold"
                            >
                                ✕ 閉じる
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-3 text-sm flex-1">
                            {COLUMN_CONFIGS.map(({ key, label, hasFilter }, index) => {
                                const isVisible = Boolean(visibleColumns[key]);
                                const isOpen = Boolean(openAccordions[key]);

                                let hasActiveSubFilter = false;
                                if (key === "works") hasActiveSubFilter = selectedWorks.length > 0;
                                if (key === "gender") hasActiveSubFilter = selectedGenders.length > 0;
                                if (key === "themeCategory") hasActiveSubFilter = selectedCategories.length > 0;
                                if (key === "age") hasActiveSubFilter = isAgeFilterEnabled || isRealAgeFilterEnabled;

                                return (
                                    <div key={`${key}-${index}`} className="border rounded-xl bg-gray-50/50 overflow-hidden transition">
                                        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100">
                                            <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={isVisible}
                                                    onChange={() => toggleColumn(key)}
                                                    className="rounded text-blue-600 w-4 h-4"
                                                />
                                                <span className={`font-bold ${isVisible ? "text-gray-800" : "text-gray-400 line-through"}`}>
                                                    {label}
                                                </span>
                                            </label>

                                            {hasFilter && (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleAccordion(key)}
                                                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition font-medium"
                                                >
                                                    {hasActiveSubFilter && (
                                                        <span className="bg-blue-600 text-white px-1.5 py-0.2 rounded-full text-[10px]">
                                                            設定中
                                                        </span>
                                                    )}
                                                    <span>{isOpen ? "閉じる ▲" : "詳細フィルター ▼"}</span>
                                                </button>
                                            )}
                                        </div>

                                        {hasFilter && isOpen && (
                                            <div className="p-4 bg-gray-50/80 border-t space-y-3">
                                                {key === "works" && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {workOptions.map((work) => {
                                                            const checked = selectedWorks.includes(work);
                                                            return (
                                                                <label key={work} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer border text-xs transition select-none ${checked ? "bg-blue-600 text-white border-blue-600 font-medium" : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"}`}>
                                                                    <input type="checkbox" checked={checked} onChange={() => toggleItem(work, selectedWorks, setSelectedWorks)} className="hidden" />
                                                                    <span>{work}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {key === "gender" && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {genderOptions.map((gender) => {
                                                            const checked = selectedGenders.includes(gender);
                                                            return (
                                                                <label key={gender} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer border text-xs transition select-none ${checked ? "bg-blue-600 text-white border-blue-600 font-medium" : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"}`}>
                                                                    <input type="checkbox" checked={checked} onChange={() => toggleItem(gender, selectedGenders, setSelectedGenders)} className="hidden" />
                                                                    <span>{gender}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {key === "themeCategory" && (
                                                    <div className="flex flex-wrap gap-2">
                                                        {Object.entries(COLOR_MAP).map(([category, hex]) => {
                                                            const checked = selectedCategories.includes(category);
                                                            return (
                                                                <label key={category} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer border text-xs transition select-none ${checked ? "ring-2 ring-blue-600 font-bold" : "opacity-90 hover:opacity-100"}`} style={{ backgroundColor: hex, color: getContrastTextColor(hex), borderColor: checked ? "#2563eb" : "rgba(0,0,0,0.15)" }}>
                                                                    <input type="checkbox" checked={checked} onChange={() => toggleItem(category, selectedCategories, setSelectedCategories)} className="hidden" />
                                                                    <span>{category}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {key === "age" && (
                                                    <div className="space-y-3">
                                                        <div className="p-3 bg-white border rounded-lg space-y-2">
                                                            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-xs">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isAgeFilterEnabled}
                                                                    onChange={(e) => setIsAgeFilterEnabled(e.target.checked)}
                                                                    className="rounded text-blue-600 w-4 h-4"
                                                                />
                                                                <span>年齢で絞り込む</span>
                                                            </label>
                                                            {isAgeFilterEnabled && (
                                                                <div className="flex items-center gap-2 text-xs pl-6">
                                                                    <input
                                                                        type="number"
                                                                        placeholder="下限"
                                                                        value={minAge}
                                                                        onChange={(e) => setMinAge(e.target.value)}
                                                                        className="border px-3 py-1.5 rounded-lg w-24 bg-white"
                                                                    />
                                                                    <span>歳 〜</span>
                                                                    <input
                                                                        type="number"
                                                                        placeholder="上限"
                                                                        value={maxAge}
                                                                        onChange={(e) => setMaxAge(e.target.value)}
                                                                        className="border px-3 py-1.5 rounded-lg w-24 bg-white"
                                                                    />
                                                                    <span>歳</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="p-3 bg-white border rounded-lg space-y-2">
                                                            <label className="flex items-center gap-2 cursor-pointer select-none font-medium text-xs">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isRealAgeFilterEnabled}
                                                                    onChange={(e) => setIsRealAgeFilterEnabled(e.target.checked)}
                                                                    className="rounded text-blue-600 w-4 h-4"
                                                                />
                                                                <span>実年齢で絞り込む</span>
                                                            </label>
                                                            {isRealAgeFilterEnabled && (
                                                                <div className="flex items-center gap-2 text-xs pl-6">
                                                                    <input
                                                                        type="number"
                                                                        placeholder="下限"
                                                                        value={minRealAge}
                                                                        onChange={(e) => setMinRealAge(e.target.value)}
                                                                        className="border px-3 py-1.5 rounded-lg w-24 bg-white"
                                                                    />
                                                                    <span>歳 〜</span>
                                                                    <input
                                                                        type="number"
                                                                        placeholder="上限"
                                                                        value={maxRealAge}
                                                                        onChange={(e) => setMaxRealAge(e.target.value)}
                                                                        className="border px-3 py-1.5 rounded-lg w-24 bg-white"
                                                                    />
                                                                    <span>歳</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex items-center justify-end px-6 py-3 border-t bg-gray-50 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm shadow-sm"
                            >
                                適用して閉じる
                            </button>
                        </div>

                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}