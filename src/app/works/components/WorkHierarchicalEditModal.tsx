// src/app/works/components/WorkHierarchicalEditModal.tsx
'use client';

import React, { useMemo } from 'react';
import { HierarchicalEntry } from '@/app/types/dataTypes';
import HierarchicalEntryModal, {
    HierarchicalModalLabels,
    RenderTextAreaArgs,
} from '@/app/components/HierarchicalEntryModal';
import type { HierarchicalModalState } from '@/app/works/hooks/useHierarchicalSectionModal';

type SectionKey = 'glossary' | 'details';

const COMMON_MODAL_LABELS: Omit<
    HierarchicalModalLabels,
    'createTitle' | 'editTitle' | 'termLabel' | 'termPlaceholder'
> = {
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

const SECTION_MODAL_DEFAULTS: Record<
    SectionKey,
    { defaultTerm: string; labels: HierarchicalModalLabels }
> = {
    details: {
        defaultTerm: '詳細',
        labels: {
            createTitle: '詳細を追加',
            editTitle: '詳細を編集',
            termLabel: '項目名',
            termPlaceholder: '例：詳細',
            ...COMMON_MODAL_LABELS,
        },
    },
    glossary: {
        defaultTerm: '',
        labels: {
            createTitle: '用語を追加',
            editTitle: '用語を編集',
            termLabel: '用語名',
            termPlaceholder: '用語名',
            ...COMMON_MODAL_LABELS,
        },
    },
};

type WorkHierarchicalEditModalProps = {
    section: SectionKey;
    modalState: HierarchicalModalState;
    items: HierarchicalEntry[];
    labels?: Partial<HierarchicalModalLabels>;
    defaultTerm?: string;
    renderTextArea: (args: RenderTextAreaArgs) => React.ReactNode;
    profilePStyle: string;
    onSave: (nextEntry: HierarchicalEntry, targetIndex?: number) => void | Promise<void>;
    onClose: () => void;
};

export default function WorkHierarchicalEditModal({
    section,
    modalState,
    items,
    labels,
    defaultTerm,
    renderTextArea,
    profilePStyle,
    onSave,
    onClose,
}: WorkHierarchicalEditModalProps) {
    const sectionDefaults = SECTION_MODAL_DEFAULTS[section];
    const resolvedDefaultTerm = defaultTerm ?? sectionDefaults.defaultTerm;

    const resolvedLabels: HierarchicalModalLabels = useMemo(
        () => ({
            ...sectionDefaults.labels,
            ...labels,
        }),
        [sectionDefaults.labels, labels]
    );

    const emptyEntry: HierarchicalEntry = useMemo(
        () => ({
            term: resolvedDefaultTerm,
            description: '',
            children: [],
        }),
        [resolvedDefaultTerm]
    );

    const initialValue: HierarchicalEntry = useMemo(() => {
        if (modalState?.mode !== 'edit') return emptyEntry;
        const target = items[modalState.index];
        if (!target) return emptyEntry;
        return {
            term: target.term ?? '',
            description: target.description ?? '',
            children: (target.children ?? []).map((child) => ({
                term: child.term ?? '',
                description: child.description ?? '',
            })),
        };
    }, [modalState, items, emptyEntry]);

    const handleSave = async (nextEntry: HierarchicalEntry) => {
        if (!modalState) return;
        if (modalState.mode === 'create') {
            await onSave(nextEntry, undefined);
            return;
        }
        await onSave(nextEntry, modalState.index);
    };

    return (
        <HierarchicalEntryModal
            isOpen={modalState !== null}
            mode={modalState?.mode ?? 'create'}
            initialValue={initialValue}
            labels={resolvedLabels}
            renderTextArea={renderTextArea}
            profilePStyle={profilePStyle}
            onSave={handleSave}
            onClose={onClose}
        />
    );
}
