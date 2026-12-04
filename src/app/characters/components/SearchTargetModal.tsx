// src/app/characters/components/SearchTargetModal.tsx
'use client';

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    ALL_FIELD_SEARCH_TARGETS,
    EVERY_SEARCH_TARGETS,
    FIELD_SEARCH_TARGET_OPTIONS,
    INITIAL_SEARCH_SELECTION,
    OPTIONAL_SEARCH_TARGET_OPTIONS,
    OPTIONAL_SEARCH_TARGETS,
    RELATIONSHIP_SEARCH_TARGET_OPTIONS,
    RELATIONSHIP_SEARCH_TARGETS,
    resolveEffectiveSearchTargets,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import {
    SelectionActionBar,
    TargetAccordionGroup,
    TargetCheckbox,
} from "@/app/components/SearchTargetControls";
import { CHARACTER_UI_COLORS as UI } from "@/app/components/StyleDesign";

type SearchTargetModalProps = {
    isOpen: boolean;
    onClose: () => void;
    searchSelection: SearchSelectionState;
    setSearchSelection: React.Dispatch<React.SetStateAction<SearchSelectionState>>;
};

export default function SearchTargetModal({
    isOpen,
    onClose,
    searchSelection,
    setSearchSelection,
}: SearchTargetModalProps) {
    const [mounted, setMounted] = useState(false);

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

    const effectiveTargets = resolveEffectiveSearchTargets(searchSelection);

    const isEveryTargetSelected = EVERY_SEARCH_TARGETS.every((t) =>
        effectiveTargets.includes(t)
    );

    const isInitialDefault =
        searchSelection.isAll && searchSelection.targets.length === 0;

    /** 右上「全選択」：関係性・オプションを含む文字通りの全19項目を選択 */
    const handleSelectEveryTarget = () => {
        setSearchSelection({
            isAll: false,
            targets: [...EVERY_SEARCH_TARGETS],
        });
    };

    /** 右上「解除」：初期状態（既存10項目のみ＝isAll: true）に戻す */
    const handleResetToDefault = () => {
        setSearchSelection(INITIAL_SEARCH_SELECTION);
    };

    /** 「すべて」行：既存10項目のみオン／オフ切替（追加選択中の関係性・オプションは維持） */
    const handleToggleAllBasicFields = () => {
        setSearchSelection((prev) => {
            const extraTargets = prev.targets.filter(
                (t) => !(ALL_FIELD_SEARCH_TARGETS as SearchTarget[]).includes(t)
            );

            if (prev.isAll) {
                if (extraTargets.length > 0) {
                    return {
                        isAll: false,
                        targets: extraTargets,
                    };
                }
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: true,
                targets: extraTargets,
            };
        });
    };

    /** 通常10項目の個別トグル */
    const handleToggleFieldTarget = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            if (prev.isAll) {
                return {
                    isAll: false,
                    targets: Array.from(new Set([...prev.targets, target])),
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

    /** 関係性・オプションの個別トグル */
    const handleToggleExtraTarget = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            if (prev.isAll) {
                const exists = prev.targets.includes(target);
                const nextTargets = exists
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

    /** アコーディオングループ一括トグル（関係性4項目 / オプション5項目） */
    const handleToggleGroup = (groupTargets: SearchTarget[]) => {
        setSearchSelection((prev) => {
            const hasAllInGroup = groupTargets.every((t) => prev.targets.includes(t));
            const nextTargets = hasAllInGroup
                ? prev.targets.filter((t) => !groupTargets.includes(t))
                : Array.from(new Set([...prev.targets, ...groupTargets]));

            if (prev.isAll) {
                return {
                    isAll: true,
                    targets: nextTargets,
                };
            }

            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });
    };

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm pointer-events-auto"
            onClick={onClose}
        >
            <div
                className={`${UI.surfaceWhite} text-black rounded-xl shadow-xl border ${UI.borderSubtle} w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={`px-4 py-3 border-b ${UI.borderSubtle} flex items-center justify-between`}>
                    <h2 className="font-bold text-base">検索対象を選択</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`${UI.textMuted} hover:text-black text-sm px-2 py-1 rounded-lg ${UI.hoverLight} transition cursor-pointer`}
                    >
                        ✕
                    </button>
                </div>

                <SelectionActionBar
                    countText={`選択中: ${effectiveTargets.length}件`}
                    onSelectAll={handleSelectEveryTarget}
                    onClearAll={handleResetToDefault}
                    selectAllDisabled={isEveryTargetSelected}
                    clearAllDisabled={isInitialDefault}
                />

                <div className="p-4 pt-2 overflow-y-auto space-y-2 text-sm">
                    {/* 「すべて」行（既存10項目のみ） */}
                    <button
                        type="button"
                        onClick={handleToggleAllBasicFields}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition cursor-pointer ${
                            searchSelection.isAll
                                ? `border ${UI.selectedCardBorder} ${UI.selectedRowSoft}`
                                : `${UI.hoverSoft}`
                        }`}
                    >
                        <TargetCheckbox
                            state={searchSelection.isAll ? "checked" : "unchecked"}
                            strongUnchecked
                        />
                        <span>すべて</span>
                        <span className={`text-[11px] ${UI.textMuted} ml-auto`}>
                            基本10項目
                        </span>
                    </button>

                    {/* 基本10項目リスト */}
                    <div className={`border-t ${UI.borderSoft} pt-2 space-y-1`}>
                        {FIELD_SEARCH_TARGET_OPTIONS.map((option) => {
                            const isDirectSelected =
                                !searchSelection.isAll &&
                                searchSelection.targets.includes(option.value);
                            const isIncludedByAll = searchSelection.isAll;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => handleToggleFieldTarget(option.value)}
                                    className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-left transition cursor-pointer ${
                                        isDirectSelected
                                            ? `${UI.textPrimary} ${UI.hoverSoft}`
                                            : isIncludedByAll
                                            ? `${UI.textSecondary} ${UI.hoverSoft}`
                                            : `text-gray-600 ${UI.hoverSoft}`
                                    }`}
                                >
                                    <TargetCheckbox
                                        state={
                                            isDirectSelected
                                                ? "checked"
                                                : isIncludedByAll
                                                ? "included"
                                                : "unchecked"
                                        }
                                    />
                                    <span>{option.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* 「関係性」アコーディオン（4項目） */}
                    <TargetAccordionGroup<SearchTarget>
                        title="関係性"
                        options={RELATIONSHIP_SEARCH_TARGET_OPTIONS}
                        selectedValues={searchSelection.targets}
                        onToggleSubItem={handleToggleExtraTarget}
                        onToggleGroup={() =>
                            handleToggleGroup(RELATIONSHIP_SEARCH_TARGETS)
                        }
                    />

                    {/* 「長文・カスタム」アコーディオン（オプション5項目） */}
                    <TargetAccordionGroup<SearchTarget>
                        title="長文・カスタム"
                        badgeText="オプション"
                        options={OPTIONAL_SEARCH_TARGET_OPTIONS}
                        selectedValues={searchSelection.targets}
                        onToggleSubItem={handleToggleExtraTarget}
                        onToggleGroup={() =>
                            handleToggleGroup(OPTIONAL_SEARCH_TARGETS)
                        }
                    />
                </div>

                <div className={`px-4 py-3 border-t ${UI.surfaceSubtle} flex justify-end`}>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`px-4 py-1.5 rounded-lg ${UI.accentBg} text-white text-sm font-medium ${UI.accentBgHover} transition cursor-pointer`}
                    >
                        完了
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}