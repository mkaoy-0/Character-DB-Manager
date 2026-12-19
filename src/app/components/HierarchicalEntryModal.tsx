// src/app/components/HierarchicalEntryModal.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ConfirmModal from './ConfirmModal';
import LeaveConfirmModal from './LeaveConfirmModal';
import { AutoResizeTextarea, BUTTON_STYLE, BASE_COLOR } from './StyleDesign';

// 親・子の説明欄で使う高さ上限のデフォルト値（px）
const DEFAULT_DESCRIPTION_MAX_HEIGHT = 240;

export type HierarchicalChild = {
    term: string;
    description: string;
};

export type HierarchicalEntry = {
    term: string;
    description: string;
    children: HierarchicalChild[];
};

export type HierarchicalModalLabels = {
    createTitle: string;
    editTitle: string;
    termLabel: string;
    termPlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholderPrefix: string;
    childrenSectionLabel: string;
    addChildLabel: string;
    childTermPlaceholder: string;
    childDescriptionPlaceholder: string;
    saveLabel: string;
    closeAriaLabel: string;
    leaveConfirmTitle: string;
    leaveConfirmMessage: string;
    deleteChildConfirmTitle: string;
    deleteChildConfirmMessage: string;
};

type DraftChild = HierarchicalChild & { _key: string };
type DraftEntry = {
    term: string;
    description: string;
    children: DraftChild[];
};

type HierarchicalEntryModalProps = {
    isOpen: boolean;
    mode: 'create' | 'edit';
    initialValue: HierarchicalEntry;
    labels: HierarchicalModalLabels;
    maxHeight?: number | string;
    saveButtonStyle?: React.CSSProperties;
    onSave: (nextValue: HierarchicalEntry) => void | Promise<void>;
    onClose: () => void;
};

function createKey(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toDraft(entry: HierarchicalEntry): DraftEntry {
    return {
        term: entry.term ?? '',
        description: entry.description ?? '',
        children: (entry.children ?? []).map((child) => ({
            _key: createKey(),
            term: child.term ?? '',
            description: child.description ?? '',
        })),
    };
}

function toPlainEntry(draft: DraftEntry): HierarchicalEntry {
    return {
        term: draft.term,
        description: draft.description,
        children: draft.children.map(({ term, description }) => ({
            term,
            description,
        })),
    };
}

export default function HierarchicalEntryModal({
    isOpen,
    mode,
    initialValue,
    labels,
    maxHeight,
    saveButtonStyle,
    onSave,
    onClose,
}: HierarchicalEntryModalProps) {
    const [mounted, setMounted] = useState(false);
    const [draft, setDraft] = useState<DraftEntry>(() => toDraft(initialValue));
    const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
    const [deletingChildIndex, setDeletingChildIndex] = useState<number | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // 未保存変更の判定用にモーダル開放時の初期スナップショットを保持
    const initialSnapshotRef = useRef<string>('');

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const nextDraft = toDraft(initialValue);
        setDraft(nextDraft);
        initialSnapshotRef.current = JSON.stringify(toPlainEntry(nextDraft));
        setIsLeaveConfirmOpen(false);
        setDeletingChildIndex(null);
        setIsSaving(false);
    }, [isOpen, initialValue]);

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [isOpen]);

    const isDirty = useMemo(() => {
        return JSON.stringify(toPlainEntry(draft)) !== initialSnapshotRef.current;
    }, [draft]);

    if (!isOpen || !mounted) return null;

    // 説明欄（親・子）のみ上限を適用し、未指定時はデフォルト値を使う
    const resolvedDescriptionMaxHeight = maxHeight ?? DEFAULT_DESCRIPTION_MAX_HEIGHT;

    const resolvedSaveButtonStyle: React.CSSProperties = {
        backgroundColor: BASE_COLOR.bgColor,
        color: BASE_COLOR.textColor,
        ...saveButtonStyle,
    };

    const commitSave = async () => {
        if (isSaving) return;
        const plain = toPlainEntry(draft);
        if (JSON.stringify(plain) === initialSnapshotRef.current) {
            onClose();
            return;
        }
        setIsSaving(true);
        try {
            await onSave(plain);
            onClose();
        } finally {
            setIsSaving(false);
        }
    };

    const handleRequestClose = () => {
        if (isSaving) return;
        if (isDirty) {
            setIsLeaveConfirmOpen(true);
            return;
        }
        onClose();
    };

    const handleAddChild = () => {
        setDraft((prev) => ({
            ...prev,
            children: [...prev.children, { _key: createKey(), term: '', description: '' }],
        }));
    };

    const handleChildChange = (
        childIndex: number,
        field: 'term' | 'description',
        value: string
    ) => {
        setDraft((prev) => ({
            ...prev,
            children: prev.children.map((child, idx) =>
                idx === childIndex ? { ...child, [field]: value } : child
            ),
        }));
    };

    const handleConfirmDeleteChild = () => {
        if (deletingChildIndex === null) return;
        const targetIndex = deletingChildIndex;
        setDraft((prev) => ({
            ...prev,
            children: prev.children.filter((_, idx) => idx !== targetIndex),
        }));
        setDeletingChildIndex(null);
    };

    const deletingChild =
        deletingChildIndex !== null ? draft.children[deletingChildIndex] : undefined;

    return (
        <>
            {createPortal(
                <div
                    className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
                    onClick={handleRequestClose}
                >
                    <div
                        className="relative bg-white rounded-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 flex flex-col gap-5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pr-10">
                            <h3 className="text-lg font-bold text-slate-800">
                                {mode === 'create' ? labels.createTitle : labels.editTitle}
                            </h3>
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={handleRequestClose}
                                aria-label={labels.closeAriaLabel}
                                title={labels.closeAriaLabel}
                                className={BUTTON_STYLE.iconClose}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-slate-600">
                                {labels.termLabel}
                            </label>
                            {/* 親項目名は通常枠あり（高さ上限なし） */}
                            <AutoResizeTextarea
                                value={draft.term}
                                onChange={(e) =>
                                    setDraft((prev) => ({ ...prev, term: e.target.value }))
                                }
                                placeholder={labels.termPlaceholder}
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-slate-600">
                                {labels.descriptionLabel}
                            </label>
                            <AutoResizeTextarea
                                value={draft.description}
                                onChange={(e) =>
                                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                                }
                                placeholder={`${draft.term || labels.termLabel}${labels.descriptionPlaceholderPrefix}`}
                                isLong
                                maxHeight={resolvedDescriptionMaxHeight}
                            />
                        </div>

                        <div className="flex flex-col gap-3 border-l-2 border-slate-200 pl-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-600">
                                    {labels.childrenSectionLabel}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleAddChild}
                                    className="px-3 py-1 rounded text-xs font-medium bg-slate-700 text-white hover:opacity-90 cursor-pointer"
                                >
                                    {labels.addChildLabel}
                                </button>
                            </div>

                            {draft.children.map((child, childIndex) => (
                                <div
                                    key={child._key}
                                    className="flex flex-col gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 min-w-0">
                                            {/* 子項目名は通常枠あり（高さ上限なし） */}
                                            <AutoResizeTextarea
                                                value={child.term}
                                                onChange={(e) =>
                                                    handleChildChange(childIndex, 'term', e.target.value)
                                                }
                                                placeholder={labels.childTermPlaceholder}
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setDeletingChildIndex(childIndex)}
                                            aria-label={labels.deleteChildConfirmTitle}
                                            title="削除する"
                                            className="shrink-0 w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 font-bold flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div className="w-full">
                                        <AutoResizeTextarea
                                            value={child.description}
                                            onChange={(e) =>
                                                handleChildChange(childIndex, 'description', e.target.value)
                                            }
                                            placeholder={labels.childDescriptionPlaceholder}
                                            isLong
                                            maxHeight={resolvedDescriptionMaxHeight}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={handleRequestClose}
                                className={BUTTON_STYLE.cancel}
                            >
                                キャンセル
                            </button>
                            <button
                                type="button"
                                disabled={isSaving}
                                onClick={commitSave}
                                style={resolvedSaveButtonStyle}
                                className="px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 cursor-pointer disabled:opacity-50"
                            >
                                {labels.saveLabel}
                            </button>

                        </div>
                    </div>
                </div>,
                document.body
            )}

            <LeaveConfirmModal
                isOpen={isLeaveConfirmOpen}
                title={labels.leaveConfirmTitle}
                message={labels.leaveConfirmMessage}
                discardText="破棄して閉じる"
                saveText="保存して閉じる"
                onDiscard={() => {
                    setIsLeaveConfirmOpen(false);
                    onClose();
                }}
                onSave={async () => {
                    setIsLeaveConfirmOpen(false);
                    await commitSave();
                }}
                onClose={() => setIsLeaveConfirmOpen(false)}
            />

            <ConfirmModal
                isOpen={deletingChildIndex !== null}
                title={labels.deleteChildConfirmTitle}
                message={`${deletingChild?.term?.trim() ? `「${deletingChild.term.trim()}」` : 'この項目'}${labels.deleteChildConfirmMessage}`}
                confirmText="削除する"
                cancelText="キャンセル"
                onConfirm={handleConfirmDeleteChild}
                onCancel={() => setDeletingChildIndex(null)}
                onClose={() => setDeletingChildIndex(null)}
            />
        </>
    );
}
