// src/app/works/components/WorkSearchTargetModal.tsx
'use client';

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    normalizeWorkSearchTargets,
    WORK_SEARCH_TARGET_OPTIONS,
    WorkSearchTarget,
} from "../utils/workSearchUtils";
import { CHARACTER_UI_COLORS as UI } from "@/app/characters/components/Style_allChara";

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

    const handleToggleTarget = (target: WorkSearchTarget) => {
        setSelectedTargets((prev) => {
            const current = normalizeWorkSearchTargets(prev);
            const exists = current.includes(target);
            const next = exists
                ? current.filter((t) => t !== target)
                : [...current, target];

            // 0個になったら自動でデフォルト（作品名）に戻す
            return normalizeWorkSearchTargets(next);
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
                        className={`${UI.textMuted} hover:text-black text-sm px-2 py-1 rounded-lg ${UI.hoverLight} transition`}
                    >
                        ✕
                    </button>
                </div>

                <div className="p-4 overflow-y-auto space-y-1 text-sm">
                    {WORK_SEARCH_TARGET_OPTIONS.map((option) => {
                        const isSelected = selectedTargets.includes(option.value);

                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => handleToggleTarget(option.value)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition ${
                                    isSelected
                                        ? `${UI.textPrimary} ${UI.hoverSoft}`
                                        : `text-gray-600 ${UI.hoverSoft}`
                                }`}
                            >
                                <span
                                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                        isSelected
                                            ? `${UI.accentBg} text-white`
                                            : UI.uncheckedBox
                                    }`}
                                >
                                    {isSelected ? "✓" : ""}
                                </span>
                                <span>{option.label}</span>
                            </button>
                        );
                    })}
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