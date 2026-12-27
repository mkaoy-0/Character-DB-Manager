// src/app/chracters/components/RelationshipList.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RelationshipSet } from '@/app/types/dataTypes';
import ConfirmModal from '../../components/ConfirmModal';
import { getContrastTextColor } from './ColorPicker';
import { CharaIdNameImg } from '@/app/types/dataTypes';
import { BUTTON_STYLE } from '@/app/components/StyleDesign';

interface RelationshipListProps {
    relationships: RelationshipSet[];
    charactersList?: CharaIdNameImg[];
    readonly?: boolean;
    onDelete?: (index: number) => void;
    onEdit?: (relationship: RelationshipSet, index: number) => void;
    themeColor?: string;
}

export default function RelationshipList({
    relationships,
    charactersList = [],
    readonly = false,
    onDelete,
    onEdit,
    themeColor = '#4f46e5',
}: RelationshipListProps) {
    const router = useRouter();
    const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

    const GoToCharaPage = (id: string) => {
        if (!id) return;
        router.push(`/characters/${id}`);
    };

    const canNavigateToChara = (rel: RelationshipSet) => {
        if (!readonly) return false;
        if (!rel.targetCharaId) return false;
        return charactersList.some((c) => c.id === rel.targetCharaId);
    };

    const handleCardClick = (rel: RelationshipSet, index: number) => {
        if (readonly) {
            if (!canNavigateToChara(rel)) return;
            GoToCharaPage(rel.targetCharaId);
        } else {
            if (onEdit) {
                onEdit(rel, index);
            }
        }
    };

    const validRelationships = relationships.filter(
        (rel) => rel && (rel.charaName || rel.targetCharaId)
    );

    if (validRelationships.length === 0) {
        return <p className="text-sm text-slate-400 py-4">登録されている関係性はまだありません。</p>;
    }

    return (
        <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full"
            style={{ '--theme-color': themeColor } as React.CSSProperties}
        >
            {validRelationships.map((rel, index) => {
                const matchedChara = rel.targetCharaId
                    ? charactersList.find((c) => c.id === rel.targetCharaId)
                    : undefined;

                const isInteractive = readonly ? canNavigateToChara(rel) : Boolean(onEdit);

                const displayName = matchedChara ? matchedChara.name : rel.charaName;

                let displayImage = rel.imageUrl || '/no-image.png';
                if (matchedChara) {
                    if (Array.isArray(matchedChara.image_urls) && matchedChara.image_urls.length > 0) {
                        displayImage = matchedChara.image_urls[0];
                    } else if (typeof matchedChara.image_urls === 'string' && matchedChara.image_urls) {
                        displayImage = matchedChara.image_urls;
                    }
                }

                return (
                    <div
                        key={`${rel.targetCharaId || 'no-id'}-${index}`}
                        onClick={() => handleCardClick(rel, index)}
                        className={`relative bg-white rounded-2xl border border-slate-200 flex flex-col items-center w-full p-4 gap-2.5 transition-colors ${
                            isInteractive
                                ? 'cursor-pointer hover:border-[var(--theme-color)]'
                                : 'cursor-default'
                        }`}
                    >
                        {/* 上部（アイコン・名前・タグ） */}
                        <div className="flex flex-col items-center text-center gap-1.5 w-full">
                            {/* 画像 */}
                            <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 ring-1 ring-slate-200 shrink-0">
                                <img
                                    src={displayImage}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            <div>
                                <span className="text-sm font-bold text-slate-800 leading-tight break-words">
                                    {displayName}
                                </span>
                            </div>

                            {rel.relationType && rel.relationType.length > 0 && (
                                <div className="flex flex-wrap justify-center gap-1 w-full">
                                    {rel.relationType.map((tag, i) => (
                                        <span
                                            key={i}
                                            className="px-2 py-0.5 text-[10px] font-medium rounded-full leading-tight break-all"
                                            style={{
                                                backgroundColor: themeColor,
                                                color: getContrastTextColor(themeColor),
                                            }}
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* 下部（説明や心情など） */}
                        {(rel.description || rel.thoughts) && (
                            <div className="w-full pt-2.5 mt-0.5 border-t border-slate-100 flex flex-col gap-2 text-left flex-1">
                                {rel.description && (
                                    <div className="text-xs text-slate-600 flex flex-col">
                                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                                            {rel.description}
                                        </p>
                                    </div>
                                )}

                                {rel.thoughts && (
                                    <div className="text-xs text-slate-600 flex flex-col bg-slate-50 px-2.5 py-2 rounded-lg border-l-2 border-slate-300 mt-auto">
                                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                                            {rel.thoughts}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* 削除ボタン */}
                        {!readonly && onDelete && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteIndex(index);
                                }}
                                className={BUTTON_STYLE.badgeDeleteGhost}
                                title="削除"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                );
            })}

            <ConfirmModal
                isOpen={deleteIndex !== null}
                title="関係性の削除"
                message="この関係性を削除しますか？"
                onConfirm={() => {
                    if (deleteIndex !== null && onDelete) {
                        onDelete(deleteIndex);
                    }
                    setDeleteIndex(null);
                }}
                onCancel={() => setDeleteIndex(null)}
            />
        </div>
    );
}
