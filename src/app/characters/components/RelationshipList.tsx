// components/RelationshipList.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RelationshipSet } from '@/app/types/dataTypes';
import ConfirmModal from '../../components/ConfirmModal';
import { getContrastTextColor } from './colorPicker';

type CharaIdNameImg = {
    id: string;
    name: string;
    image_urls: string[] | string;
};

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
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full"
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
                        className={`relative bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-row items-stretch w-full p-3 gap-3 transition-colors ${
                            isInteractive
                                ? 'cursor-pointer hover:border-[var(--theme-color)]'
                                : 'cursor-default'
                        }`}
                    >
                        {/* 左 */}
                        <div className="w-40 md:w-36 flex flex-col gap-2 shrink-0">
                            <div className="flex flex-col justify-between gap-1">
                                <div>
                                    <span className="text-sm font-bold text-slate-800 break-words">
                                        {displayName}
                                    </span>
                                </div>

                                {rel.relationType && rel.relationType.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {rel.relationType.map((tag, i) => (
                                            <span
                                                key={i}
                                                className="px-2 py-0.5 text-xs font-medium rounded-full break-all shadow-sm"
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

                            {/* 画像 */}
                            <div className="w-full h-32 overflow-hidden flex items-center justify-center mt-auto mb-1">
                                <img
                                    src={displayImage}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>

                        {/* 右側（説明や心情など） */}
                        <div className="flex-1 flex flex-col justify-center gap-6 mt-3 ml-3 mr-5 min-w-0">
                            <div className="text-xs text-slate-600 flex flex-col">
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                    {rel.description || ''}
                                </p>
                            </div>

                            <div className={`text-xs text-slate-600 flex flex-col ${rel.thoughts ? 'bg-slate-100 p-2.5 rounded-lg border border-slate-100' : ''}`}>
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                    {rel.thoughts || ''}
                                </p>
                            </div>
                        </div>

                        {/* 削除ボタン */}
                        {!readonly && onDelete && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteIndex(index);
                                }}
                                className="absolute top-3 right-3 w-7 h-7 bg-white/90 hover:bg-red-500 hover:text-white text-slate-500 rounded-full flex items-center justify-center text-xs shadow transition-colors z-10"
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