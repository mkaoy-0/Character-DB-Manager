// src/app/works/hooks/useHierarchicalSectionModal.ts
'use client';

import { useState } from 'react';
import type { HierarchicalEntry } from '@/app/types/dataTypes';

export type HierarchicalModalState =
    | { mode: 'create' }
    | { mode: 'edit'; index: number }
    | null;

type SectionKey = 'glossary' | 'details';

type UseHierarchicalSectionModalParams = {
    section: SectionKey;
    items: HierarchicalEntry[];
    onSaveEntry: (section: SectionKey, nextEntry: HierarchicalEntry, targetIndex?: number) => void;
    onDeleteEntry: (section: SectionKey, index: number) => void;
};

// 階層セクション（glossary / details）のモーダル状態・保存・削除確認をまとめるフック
export function useHierarchicalSectionModal({
    section,
    items,
    onSaveEntry,
    onDeleteEntry,
}: UseHierarchicalSectionModalParams) {
    // モーダル開閉状態（glossary / details 共通）
    const [modalState, setModalState] = useState<HierarchicalModalState>(null);

    // 削除確認モーダル用 state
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

    // モーダル保存時のハンドラ
    const handleSave = (nextEntry: HierarchicalEntry, targetIndex?: number) => {
        onSaveEntry(section, nextEntry, targetIndex);
    };

    // 削除確定時のハンドラ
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
