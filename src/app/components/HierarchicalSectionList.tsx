// src/app/components/HierarchicalSectionList.tsx
'use client';

import React from 'react';
import ConfirmModal from '@/app/components/ConfirmModal';
import { BASE_COLOR } from '@/app/components/StyleDesign';
import type { HierarchicalEntry } from '@/app/types/dataTypes';
import type { useHierarchicalSectionModal } from '@/app/hooks/useHierarchicalSectionModal';

type HierarchicalSectionController = ReturnType<typeof useHierarchicalSectionModal>;

type HierarchicalAddButtonProps = {
    label: string;
    onClick: () => void;
    style?: React.CSSProperties;
};

export function HierarchicalAddButton({
    label,
    onClick,
    style,
}: HierarchicalAddButtonProps) {
    const resolvedStyle: React.CSSProperties = {
        backgroundColor: BASE_COLOR.bgColor,
        color: BASE_COLOR.textColor,
        ...style,
    };

    return (
        <button
            type="button"
            onClick={onClick}
            style={resolvedStyle}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 shadow-sm cursor-pointer"
        >
            {label}
        </button>
    );
}

type HierarchicalSectionListProps = {
    items: HierarchicalEntry[];
    sectionController: HierarchicalSectionController;
    emptyText?: string;
    untitledLabel?: string;
    deleteAriaLabel?: string;
    deleteConfirmTitle?: string;
    deleteTargetFallback?: string;
};

export default function HierarchicalSectionList({
    items,
    sectionController,
    emptyText = '項目が登録されていません',
    untitledLabel = '（無題の項目）',
    deleteAriaLabel = '項目を削除',
    deleteConfirmTitle = '項目の削除',
    deleteTargetFallback = 'この項目',
}: HierarchicalSectionListProps) {
    return (
        <>
            <div className="mt-4 flex flex-col gap-2 max-w-4xl">
                {items.length === 0 ? (
                    <p className="ml-2 text-sm text-gray-400">
                        {emptyText}
                    </p>
                ) : (
                    items.map((item, index) => (
                        <div
                            key={`${index}-${item.term}`}
                            className="flex items-center justify-between gap-2 rounded-xl bg-slate-50/80 border border-slate-200 hover:bg-slate-100 transition-colors pr-2"
                        >
                            <button
                                type="button"
                                onClick={() => sectionController.openEdit(index)}
                                className="flex-1 min-w-0 text-left px-4 py-3 font-bold text-slate-800 cursor-pointer"
                            >
                                {item.term || untitledLabel}
                            </button>
                            <button
                                type="button"
                                onClick={() => sectionController.setDeletingIndex(index)}
                                aria-label={deleteAriaLabel}
                                title="削除する"
                                className="shrink-0 w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 font-bold flex items-center justify-center transition-colors cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                    ))
                )}
            </div>

            <ConfirmModal
                isOpen={sectionController.deletingIndex !== null}
                title={deleteConfirmTitle}
                message={`${sectionController.deletingItem?.term?.trim() ? `「${sectionController.deletingItem.term.trim()}」` : deleteTargetFallback}を削除しますか？`}
                confirmText="削除する"
                cancelText="キャンセル"
                onConfirm={sectionController.handleConfirmDelete}
                onCancel={sectionController.closeDeleteConfirm}
                onClose={sectionController.closeDeleteConfirm}
            />
        </>
    );
}
