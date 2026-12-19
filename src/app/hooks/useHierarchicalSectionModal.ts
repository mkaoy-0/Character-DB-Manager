// src/app/hooks/useHierarchicalSectionModal.ts
'use client';

import { useState } from 'react';
import type { HierarchicalEntry } from '@/app/types/dataTypes';

export type HierarchicalModalState =
    | { mode: 'create' }
    | { mode: 'edit'; index: number }
    | null;

export type HierarchicalSectionKey = 'glossary' | 'details';

type UseHierarchicalSectionModalParams = {
    section: HierarchicalSectionKey;
    items: HierarchicalEntry[];
    onSaveEntry: (section: HierarchicalSectionKey, nextEntry: HierarchicalEntry, targetIndex?: number) => void;
    onDeleteEntry: (section: HierarchicalSectionKey, index: number) => void;
};

// 階層セクション（glossary / details）のモーダル状態・保存・削除確認をまとめるフック
export function useHierarchicalSectionModal({
    section,
    items,
    onSaveEntry,
    onDeleteEntry,
}: UseHierarchicalSectionModalParams) {
    const [modalState, setModalState] = useState<HierarchicalModalState>(null);
    const [deletingIndex, setDeletingIndex] = useState<number | null>(null);

    const deletingItem =
        deletingIndex !== null ? items[deletingIndex] : undefined;

    const openCreate = () => {
        setModalState({ mode: 'create' });
    };

    const openEdit = (index: number) => {
        setModalState({ mode: 'edit', index });
    };

    const closeModal = () => {
        setModalState(null);
    };

    const handleSave = (nextEntry: HierarchicalEntry, targetIndex?: number) => {
        onSaveEntry(section, nextEntry, targetIndex);
    };

    const handleConfirmDelete = () => {
        if (deletingIndex === null) return;
        onDeleteEntry(section, deletingIndex);
        setDeletingIndex(null);
    };

    const closeDeleteConfirm = () => {
        setDeletingIndex(null);
    };

    return {
        modalState,
        openCreate,
        openEdit,
        closeModal,
        handleSave,
        deletingIndex,
        setDeletingIndex,
        deletingItem,
        handleConfirmDelete,
        closeDeleteConfirm,
    };
}
