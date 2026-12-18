// src/app/works/components/GlossaryEditModal.tsx

'use client';

import React, { useMemo } from 'react';
import { GlossaryItem } from '@/app/types/dataTypes';
import HierarchicalEntryModal, {
    HierarchicalEntry,
    HierarchicalModalLabels,
    RenderTextAreaArgs,
} from '@/app/components/HierarchicalEntryModal';

export type GlossaryModalState =
    | { mode: 'create' }
    | { mode: 'edit'; index: number }
    | null;

type GlossaryEditModalProps = {
    modalState: GlossaryModalState;
    glossaryList: GlossaryItem[];
    renderTextArea: (args: RenderTextAreaArgs) => React.ReactNode;
    profilePStyle: string;
    onSave: (nextEntry: GlossaryItem, targetIndex?: number) => void | Promise<void>;
    onClose: () => void;
};

const GLOSSARY_LABELS: HierarchicalModalLabels = {
    createTitle: '用語を追加',
    editTitle: '用語を編集',
    termLabel: '用語名',
    termPlaceholder: '用語名',
    descriptionLabel: '説明',
    descriptionPlaceholderPrefix: 'の説明を入力',
    childrenSectionLabel: '補足',
    addChildLabel: '+ 項目を追加',
    childTermPlaceholder: '項目名',
    childDescriptionPlaceholder: '説明を入力',
    saveLabel: '保存',
    closeAriaLabel: '閉じる',
    leaveConfirmTitle: '変更が保存されていません',
    leaveConfirmMessage: '変更内容を保存して閉じますか？破棄すると入力内容は失われます。',
    deleteChildConfirmTitle: '子項目の削除',
    deleteChildConfirmMessage: 'を削除しますか？',
};

const EMPTY_GLOSSARY_ENTRY: HierarchicalEntry = {
    term: '',
    description: '',
    children: [],
};

export default function GlossaryEditModal({
    modalState,
    glossaryList,
    renderTextArea,
    profilePStyle,
    onSave,
    onClose,
}: GlossaryEditModalProps) {
    const initialValue: HierarchicalEntry = useMemo(() => {
        if (modalState?.mode !== 'edit') return EMPTY_GLOSSARY_ENTRY;
        const target = glossaryList[modalState.index];
        if (!target) return EMPTY_GLOSSARY_ENTRY;
        return {
            term: target.term ?? '',
            description: target.description ?? '',
            children: (target.children ?? []).map((child) => ({
                term: child.term ?? '',
                description: child.description ?? '',
            })),
        };
    }, [modalState, glossaryList]);

    const handleSave = async (nextEntry: HierarchicalEntry) => {
        if (!modalState) return;
        const payload: GlossaryItem = {
            ...nextEntry,
            description: nextEntry.description,
        };
        if (modalState.mode === 'create') {
            await onSave(payload, undefined);
            return;
        }
        await onSave(payload, modalState.index);
    };

    return (
        <HierarchicalEntryModal
            isOpen={modalState !== null}
            mode={modalState?.mode ?? 'create'}
            initialValue={initialValue}
            labels={GLOSSARY_LABELS}
            renderTextArea={renderTextArea}
            profilePStyle={profilePStyle}
            onSave={handleSave}
            onClose={onClose}
        />
    );
}
