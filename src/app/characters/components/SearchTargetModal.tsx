// src/app/characters/components/SearchTargetModal.tsx
'use client';

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    FIELD_SEARCH_TARGET_OPTIONS,
    INITIAL_SEARCH_SELECTION,
    RELATIONSHIP_SEARCH_TARGET_OPTIONS,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import { CHARACTER_UI_COLORS as UI } from "../../components/StyleDesign";

const RELATIONSHIP_TARGETS: SearchTarget[] = [
    "relationship_target",
    "relationship_name",
];

function isRelationshipTarget(target: SearchTarget): boolean {
    return target === "relationship_target" || target === "relationship_name";
}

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
    const [isRelationshipOpen, setIsRelationshipOpen] = useState(false);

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
                        className={`${UI.textMuted} hover:text-black text-sm px-2 py-1 rounded-lg ${UI.hoverLight} transition`}
                    >
                        ✕
                    </button>
                </div>

                <div className="p-4 overflow-y-auto space-y-2 text-sm">
                    {/* 「すべて」行 */}
                    <button
                        type="button"
                        onClick={handleSelectAll}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition ${
                            searchSelection.isAll
                                ? `border ${UI.selectedCardBorder} ${UI.selectedRowSoft}`
                                : `${UI.hoverSoft}`
                        }`}
                    >
                        <span
                            className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                searchSelection.isAll
                                    ? `${UI.accentBg} text-white`
                                    : `${UI.uncheckedStrongBox}`
                            }`}
                        >
                            {searchSelection.isAll ? "✓" : ""}
                        </span>
                        <span>すべて</span>
                        <span className={`text-[11px] ${UI.textMuted} ml-auto`}>関係性を除く全項目</span>
                    </button>

                    <div className={`border-t ${UI.borderSoft} pt-2 space-y-1`}>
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
                                            ? `${UI.textPrimary} ${UI.hoverSoft}`
                                            : isIncludedByAll
                                            ? `${UI.textSecondary} ${UI.hoverSoft}`
                                            : `text-gray-600 ${UI.hoverSoft}`
                                    }`}
                                >
                                    {isDirectSelected ? (
                                        <span className={`w-4 h-4 rounded ${UI.accentBg} text-white flex items-center justify-center text-xs shrink-0`}>
                                            ✓
                                        </span>
                                    ) : isIncludedByAll ? (
                                        <span className={`w-4 h-4 flex items-center justify-center ${UI.accentDot} font-bold text-sm shrink-0`}>
                                            ・
                                        </span>
                                    ) : (
                                        <span className={`w-4 h-4 rounded ${UI.uncheckedBox} shrink-0`} />
                                    )}
                                    <span>{option.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* 「関係性」アコーディオン */}
                    <div className={`border-t ${UI.borderSubtle} pt-2`}>
                        <div className={`flex items-center justify-between px-3 py-1.5 rounded-lg ${UI.hoverSoft}`}>
                            <button
                                type="button"
                                onClick={handleToggleRelationshipGroup}
                                className="flex items-center gap-2.5 text-left flex-1"
                            >
                                <span
                                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                        selectedRelCount === 2
                                            ? `${UI.accentBg} text-white`
                                            : selectedRelCount === 1
                                            ? UI.partialCheckBox
                                            : UI.uncheckedBox
                                    }`}
                                >
                                    {selectedRelCount === 2 ? "✓" : selectedRelCount === 1 ? "−" : ""}
                                </span>
                                <span className="font-medium">関係性</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsRelationshipOpen((prev) => !prev)}
                                className={`text-xs ${UI.textMuted} hover:text-black px-2 py-1`}
                                aria-expanded={isRelationshipOpen}
                            >
                                {isRelationshipOpen ? "閉じる ▲" : "開く ▼"}
                            </button>
                        </div>

                        {isRelationshipOpen && (
                            <div className={`pl-7 pr-3 py-1 space-y-1 ${UI.surfaceAccordion} rounded-lg mt-1`}>
                                {RELATIONSHIP_SEARCH_TARGET_OPTIONS.map((subOpt) => {
                                    const isSubSelected = searchSelection.targets.includes(subOpt.value);

                                    return (
                                        <button
                                            key={subOpt.value}
                                            type="button"
                                            onClick={() => handleToggleRelationshipChild(subOpt.value)}
                                            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded text-left ${UI.hoverLight} transition`}
                                        >
                                            <span
                                                className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                                    isSubSelected
                                                        ? `${UI.accentBg} text-white`
                                                        : UI.uncheckedBox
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

                <div className={`px-4 py-3 border-t ${UI.surfaceSubtle} flex justify-end`}>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`px-4 py-1.5 rounded-lg ${UI.accentBg} text-white text-sm font-medium ${UI.accentBgHover} transition`}
                    >
                        完了
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}