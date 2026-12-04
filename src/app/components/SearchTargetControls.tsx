// src/app/components/SearchTargetControls.tsx
'use client';

import React, { useState } from "react";
import { CHARACTER_UI_COLORS as UI } from "@/app/components/StyleDesign";

export type TargetCheckState = "checked" | "partial" | "included" | "unchecked";

export function TargetCheckbox({
    state,
    strongUnchecked = false,
}: {
    state: TargetCheckState;
    strongUnchecked?: boolean;
}) {
    if (state === "checked") {
        return (
            <span
                className={`w-4 h-4 rounded ${UI.accentBg} text-white flex items-center justify-center text-xs shrink-0`}
            >
                ✓
            </span>
        );
    }

    if (state === "partial") {
        return (
            <span
                className={`w-4 h-4 rounded ${UI.partialCheckBox} flex items-center justify-center text-xs shrink-0`}
            >
                −
            </span>
        );
    }

    if (state === "included") {
        return (
            <span
                className={`w-4 h-4 flex items-center justify-center ${UI.accentDot} font-bold text-sm shrink-0`}
            >
                ・
            </span>
        );
    }

    return (
        <span
            className={`w-4 h-4 rounded ${strongUnchecked ? UI.uncheckedStrongBox : UI.uncheckedBox} shrink-0`}
        />
    );
}

export function SelectionActionBar({
    countText,
    onSelectAll,
    onClearAll,
    selectAllDisabled = false,
    clearAllDisabled = false,
    selectAllLabel = "全選択",
    clearAllLabel = "解除",
}: {
    countText?: string;
    onSelectAll: () => void;
    onClearAll: () => void;
    selectAllDisabled?: boolean;
    clearAllDisabled?: boolean;
    selectAllLabel?: string;
    clearAllLabel?: string;
}) {
    return (
        <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2 text-xs">
            {countText ? <span className={UI.textMuted}>{countText}</span> : <span />}

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={onSelectAll}
                    disabled={selectAllDisabled}
                    className={`px-2 py-1 rounded-md transition cursor-default ${
                        selectAllDisabled
                            ? `${UI.textMuted} opacity-45`
                            : `${UI.textSecondary} ${UI.hoverSoft}`
                    }`}
                >
                    {selectAllLabel}
                </button>

                <span className={`${UI.textMuted} select-none`} aria-hidden="true">
                    ｜
                </span>

                <button
                    type="button"
                    onClick={onClearAll}
                    disabled={clearAllDisabled}
                    className={`px-2 py-1 rounded-md transition cursor-default ${
                        clearAllDisabled
                            ? `${UI.textMuted} opacity-45`
                            : `${UI.textSecondary} ${UI.hoverSoft}`
                    }`}
                >
                    {clearAllLabel}
                </button>
            </div>
        </div>
    );
}

export type AccordionSubOption<T extends string> = {
    value: T;
    label: string;
};

export function TargetAccordionGroup<T extends string>({
    title,
    badgeText,
    options,
    selectedValues,
    onToggleSubItem,
    onToggleGroup,
    defaultOpen = false,
}: {
    title: string;
    badgeText?: string;
    options: AccordionSubOption<T>[];
    selectedValues: T[];
    onToggleSubItem: (value: T) => void;
    onToggleGroup: () => void;
    defaultOpen?: boolean;
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    const selectedCount = options.filter((opt) => selectedValues.includes(opt.value)).length;
    const totalCount = options.length;

    const groupCheckState: TargetCheckState =
        totalCount > 0 && selectedCount === totalCount
            ? "checked"
            : selectedCount > 0
            ? "partial"
            : "unchecked";

    const handleGroupToggleClick = () => {
        onToggleGroup();
        setIsOpen(true);
    };

    return (
        <div className={`border-t ${UI.borderSubtle} pt-2`}>
            <div className={`flex items-center px-3 py-1.5 rounded-lg ${UI.hoverSoft}`}>
                {/* チェックボックス＋タイトル文字のクリックのみチェック処理 */}
                <button
                    type="button"
                    onClick={handleGroupToggleClick}
                    className="flex items-center gap-2 text-left shrink-0 cursor-pointer"
                >
                    <TargetCheckbox state={groupCheckState} />
                    <span className="font-medium">{title}</span>
                </button>

                {/* それ以外の余白〜右端「開く/閉じる」クリックで開閉 */}
                <button
                    type="button"
                    onClick={() => setIsOpen((prev) => !prev)}
                    className={`flex-1 flex items-center justify-between pl-2 py-0.5 text-xs ${UI.textMuted} hover:text-black cursor-pointer`}
                    aria-expanded={isOpen}
                >
                    <span>
                        {badgeText ? (
                            <span className="text-[11px]">{badgeText}</span>
                        ) : null}
                    </span>
                    <span>{isOpen ? "閉じる ▲" : "開く ▼"}</span>
                </button>
            </div>

            {isOpen && (
                <div className={`pl-7 pr-3 py-1 space-y-1 ${UI.surfaceAccordion} rounded-lg mt-1`}>
                    {options.map((subOpt) => {
                        const isSubSelected = selectedValues.includes(subOpt.value);

                        return (
                            <button
                                key={subOpt.value}
                                type="button"
                                onClick={() => onToggleSubItem(subOpt.value)}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left ${UI.hoverLight} transition cursor-pointer`}
                            >
                                <TargetCheckbox state={isSubSelected ? "checked" : "unchecked"} />
                                <span>{subOpt.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}