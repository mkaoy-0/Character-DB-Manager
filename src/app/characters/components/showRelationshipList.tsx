'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { RelationshipSet } from '@/app/types/characters';

interface RelationshipListProps {
    relationships: RelationshipSet[];
    onDelete?: (index: number) => void;
}

export default function RelationshipList({ relationships, onDelete }: RelationshipListProps) {
    const router = useRouter();

    const GoToCharaEditPage = (id: string) => {
        if (!id) return; // IDがない（存在しないキャラ）場合は何もしない
        router.push(`/characters/create?id=${id}`);
    };

    // ★ 空っぽのデータ（名前がないなど）はフィルタリングして除外する
    const validRelationships = relationships.filter(rel => rel && rel.charaName && rel.charaName.trim() !== '');

    if (validRelationships.length === 0) {
        return <p className="text-sm text-slate-400 py-4">登録されている関係性はまだありません。</p>;
    }

    return (
        <div className="flex flex-col gap-4">
            {validRelationships.map((rel, index) => {
                const displayImage = rel.imageUrl || '/no-image.png';
                const hasValidId = Boolean(rel.targetCharaId);

                return (
                    <div 
                        key={rel.targetCharaId || index}
                        // ★ カード自体のクリックによる遷移は廃止し、純粋なカードコンテナにする
                        className="relative bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-row items-stretch max-w-2xl w-full h-[210px]"
                    >
                        {/* 左側：画像（横幅固定・約半分、枠内に収める） */}
                        <div className="w-1/2 bg-slate-100 border-r border-slate-200 shrink-0 relative overflow-hidden flex items-center justify-center">
                            <img
                                src={displayImage}
                                alt={rel.charaName}
                                className="w-full h-full object-cover"
                            />
                        </div>

                        {/* 右側：名前、関係性名タグ、説明、どう思ってるか */}
                        <div className="w-1/2 p-4 flex flex-col justify-between gap-2 overflow-hidden">
                            
                            {/* 上部：名前（ここをクリックしたときだけキャラページに飛ぶ） ＆ タグ */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between">
                                    {hasValidId ? (
                                        <button
                                            type="button"
                                            onClick={() => GoToCharaEditPage(rel.targetCharaId)}
                                            className="text-base font-bold text-slate-800 hover:text-indigo-600 hover:underline transition-colors text-left truncate"
                                            title="キャラクターページへ移動"
                                        >
                                            {rel.charaName} ➔
                                        </button>
                                    ) : (
                                        <span className="text-base font-bold text-slate-800 truncate">
                                            {rel.charaName} <span className="text-xs font-normal text-slate-400">（未登録キャラ）</span>
                                        </span>
                                    )}
                                </div>

                                {/* 関係性名タグ */}
                                {rel.relationType && rel.relationType.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {rel.relationType.map((tag, i) => (
                                            <span 
                                                key={i}
                                                className="px-2 py-0.5 text-xs bg-indigo-50 text-indigo-700 font-medium rounded-full border border-indigo-100 truncate max-w-[150px]"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* 中部：説明 */}
                            <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 overflow-hidden flex-1">
                                <span className="block font-bold text-slate-700 mb-0.5">説明:</span>
                                <p className="line-clamp-2 whitespace-pre-wrap">{rel.description || '（説明なし）'}</p>
                            </div>

                            {/* 下部：心情 */}
                            <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 overflow-hidden flex-1">
                                <span className="block font-bold text-slate-700 mb-0.5">心情:</span>
                                <p className="line-clamp-2 whitespace-pre-wrap">{rel.thoughts || '（心情なし）'}</p>
                            </div>

                        </div>

                        {/* 削除ボタン */}
                        {onDelete && (
                            <button
                                type="button"
                                onClick={() => onDelete(index)}
                                className="absolute top-2 right-2 w-7 h-7 bg-white/90 hover:bg-red-500 hover:text-white text-slate-500 rounded-full flex items-center justify-center text-xs shadow transition-colors z-10"
                                title="削除"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}