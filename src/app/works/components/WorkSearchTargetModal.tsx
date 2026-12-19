// src/app/works/components/WorkSearchTargetModal.tsx
'use client';

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    ALL_WORK_SEARCH_TARGETS,
    DEFAULT_WORK_SEARCH_TARGETS,
    LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS,
    LONG_TEXT_WORK_SEARCH_TARGETS,
    normalizeWorkSearchTargets,
    WORK_SEARCH_TARGET_OPTIONS,
    WorkSearchTarget,
    WorkSearchTargetOption,
} from "../utils/workSearchUtils";
import {
    SelectionActionBar,
    TargetAccordionGroup,
    TargetCheckbox,
} from "@/app/components/SearchTargetControls";
import { CHARACTER_UI_COLORS as UI } from "@/app/components/StyleDesign";

// glossary を長文・詳細グループの一括トグル対象に含める
const LONG_TEXT_TARGETS: WorkSearchTarget[] = [
    "glossary",
    "synopsis",
    "overview",
    "details",
];


const BASIC_WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] =
    WORK_SEARCH_TARGET_OPTIONS.filter(
        (opt) => !LONG_TEXT_WORK_SEARCH_TARGETS.includes(opt.value)
    );

type WorkSearchTargetModalProps = {
    isOpen: boolean;
    onClose: () => void;
    selectedTargets: WorkSearchTarget[];
    setSelectedTargets: React.Dispatch<React.SetStateAction<WorkSearchTarget[]>>;
};

export default function WorkSearchTargetModal({
    isOpen,
    onClose,
    selectedTargets,
    setSelectedTargets,
}: WorkSearchTargetModalProps) {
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

    const normalizedSelected = normalizeWorkSearchTargets(selectedTargets);

    const isAllSelected = ALL_WORK_SEARCH_TARGETS.every((target) =>
        normalizedSelected.includes(target)
    );

    const isDefaultOnly =
        normalizedSelected.length === DEFAULT_WORK_SEARCH_TARGETS.length &&
        DEFAULT_WORK_SEARCH_TARGETS.every((target) =>
            normalizedSelected.includes(target)
        );

    const handleToggleTarget = (target: WorkSearchTarget) => {
        setSelectedTargets((prev) => {
            const current = normalizeWorkSearchTargets(prev);
            const exists = current.includes(target);
            const next = exists
                ? current.filter((t) => t !== target)
                : [...current, target];

            return normalizeWorkSearchTargets(next);
        });
    };

    const handleToggleLongTextGroup = () => {
        setSelectedTargets((prev) => {
            const current = normalizeWorkSearchTargets(prev);
            const hasAllLongText = LONG_TEXT_TARGETS.every((t) =>
                current.includes(t)
            );
            const next = hasAllLongText
                ? current.filter((t) => !LONG_TEXT_TARGETS.includes(t))
                : Array.from(new Set([...current, ...LONG_TEXT_TARGETS]));

            return normalizeWorkSearchTargets(next);
        });
    };

    const handleSelectAll = () => {
        setSelectedTargets([...ALL_WORK_SEARCH_TARGETS]);
    };

    const handleClearAll = () => {
        setSelectedTargets([...DEFAULT_WORK_SEARCH_TARGETS]);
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
                    countText={`選択中: ${normalizedSelected.length}件`}
                    onSelectAll={handleSelectAll}
                    onClearAll={handleClearAll}
                    selectAllDisabled={isAllSelected}
                    clearAllDisabled={isDefaultOnly}
                />

                <div className="p-4 pt-2 overflow-y-auto space-y-2 text-sm">
                    <div className="space-y-1">
                        {BASIC_WORK_SEARCH_TARGET_OPTIONS.map((option) => {
                            const isSelected = normalizedSelected.includes(option.value);

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => handleToggleTarget(option.value)}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition cursor-pointer ${isSelected
                                            ? `${UI.textPrimary} ${UI.hoverSoft}`
                                            : `text-gray-600 ${UI.hoverSoft}`
                                        }`}
                                >
                                    <TargetCheckbox
                                        state={isSelected ? "checked" : "unchecked"}
                                    />
                                    <span>{option.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <TargetAccordionGroup<WorkSearchTarget>
                        title="長文・詳細"
                        badgeText="オプション"
                        options={LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS}
                        selectedValues={normalizedSelected}
                        onToggleSubItem={handleToggleTarget}
                        onToggleGroup={handleToggleLongTextGroup}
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