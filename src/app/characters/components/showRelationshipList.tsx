'use client';

import { useRouter } from 'next/navigation';
import { RelationshipSet } from '@/app/types/characters';

interface RelationshipListProps {
    relationships: RelationshipSet[];
    readonly?: boolean;
    onDelete?: (index: number) => void;
    onEdit?: (relationship: RelationshipSet, index: number) => void; // 編集モーダルを開くための関数
}

export default function RelationshipList({
    relationships,
    readonly = false,
    onDelete,
    onEdit
}: RelationshipListProps) {
    const router = useRouter();

    // 対象キャラページへ移動
    const GoToCharaPage = (id: string) => {
        if (!id) return;
        router.push(`/characters/${id}`);
    }

    // カードをクリックしたとき
    const handleCardClick = (rel: RelationshipSet, index: number) => {
        if (readonly) {
            // 表示モードのときは相手のキャラページへ移動
            GoToCharaPage(rel.targetCharaId);
        } else {
            // 編集モードのときはモーダルを開いてデータを渡す
            if (onEdit) {
                onEdit(rel, index);
            }
        }
    }

    // 空っぽのデータ（名前がないなど）はフィルタリングして除外する
    const validRelationships = relationships.filter(rel => rel && rel.charaName && rel.charaName.trim() !== '');

    if (validRelationships.length === 0) {
        return <p className="text-sm text-slate-400 py-4">登録されている関係性はまだありません。</p>;
    }

    return (
        <div className="flex flex-wrap gap-2">
            {validRelationships.map((rel, index) => {
                const displayImage = rel.imageUrl || '/no-image.png';

                return (
                    <div
                        key={`${rel.targetCharaId || 'no-id'}-${index}`}
                        onClick={() => handleCardClick(rel, index)}
                        className="relative bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-row items-stretch w-[380px] max-w-full p-3 gap-3 cursor-pointer hover:border-indigo-300 transition-colors"
                    >
                        {/* 左 */}
                        <div className="w-28 flex flex-col gap-2 shrink-0">
                            {/* 名前 */}
                            <div>
                                <span className="text-sm font-bold text-slate-800 break-words">
                                    {rel.charaName}
                                </span>
                            </div>

                            {/* 関係性名タグ */}
                            {rel.relationType && rel.relationType.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {rel.relationType.map((tag, i) => (
                                        <span
                                            key={i}
                                            className="px-2 py-0.5 text-xs bg-indigo-50 text-indigo-700 font-medium rounded-full border border-indigo-100 break-all"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* 画像 */}
                            <div className="w-full h-28 overflow-hidden flex items-center justify-center">
                                <img
                                    src={displayImage}
                                    alt={rel.charaName}
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        </div>

                        {/* 右 */}
                        <div className="flex-1 flex flex-col justify-center gap-6 mt-3 ml-3 mr-5 min-w-0 ">
                            {/* 説明欄 */}
                            <div className="text-xs text-slate-600 flex flex-col">
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                    {rel.description || ''}
                                </p>
                            </div>

                            {/* 心情欄 */}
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
                                    onDelete(index);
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
        </div>
    );
}