'use client';

import React, { useState } from 'react';
import { useCharacterSearch } from '@/app/works/hooks/useCharacterSearch';
import type { CandidateCharacter, DraftWorkCharacter } from '@/app/works/hooks/useCharacterSubmit';
import ConfirmModal from '@/app/characters/components/ConfirmModal';

interface WorkCharacterSectionProps {
    readonly?: boolean;
    allCharasIdName: CandidateCharacter[];
    charasInWork: DraftWorkCharacter[];
    onAddExistingCharacter: (chara: CandidateCharacter) => void;
    onAddNewCharacter: (name: string, createPage: boolean) => void;
    onRemoveCharacter: (index: number) => void;
    goToCharaEditPage: (charaId: string) => void;
}

export default function WorkCharacterSection({
    readonly = false,
    allCharasIdName,
    charasInWork,
    onAddExistingCharacter,
    onAddNewCharacter,
    onRemoveCharacter,
    goToCharaEditPage,
}: WorkCharacterSectionProps) {
    // 編集UIの一時状態はコンポーネント内に閉じ込める
    const [newCharaName, setNewCharaName] = useState<string>('');
    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(null);
    const [pendingNewCharaName, setPendingNewCharaName] = useState<string | null>(null);

    const { filteredCandidates } = useCharacterSearch({
        searchTerm: newCharaName,
        allCharasIdName,
        charasInWork: charasInWork.filter((c): c is DraftWorkCharacter & { id: string } => Boolean(c.id)),
    });

    const showDropdown = !readonly && isFocused && newCharaName.trim() !== '';

    // 閲覧時のみ：リンク先（id）があるキャラを先頭、ないキャラを最後尾にする
    const displayCharas: DraftWorkCharacter[] = readonly
        ? [...charasInWork].sort((a: DraftWorkCharacter, b: DraftWorkCharacter) => {
              const aRank = a.id ? 0 : 1;
              const bRank = b.id ? 0 : 1;
              return aRank - bRank;
          })
        : charasInWork;

    const handleAddAction = () => {
        const trimmed = newCharaName.trim();
        if (!trimmed) return;

        // 既存キャラ名と一致する場合はそのまま追加
        const matchedExisting = allCharasIdName.find(
            (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
        );

        if (matchedExisting) {
            onAddExistingCharacter(matchedExisting);
            setNewCharaName('');
            setIsFocused(false);
            return;
        }

        // 未登録名の場合は新規キャラページ作成の確認モーダルを開く
        setPendingNewCharaName(trimmed);
    };

    const handleCardClick = (char: DraftWorkCharacter) => {
        if (!readonly) return;
        if (char.id) {
            goToCharaEditPage(char.id);
        }
    };

    return (
        <div className="w-full">
            {!readonly && (
                <>
                    <p className="font-bold mb-2 text-slate-800">登場キャラクター</p>

                    <div className="relative mb-4 max-w-[420px]">
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="キャラクター名・ふりがなで検索、または新規追加"
                                    value={newCharaName}
                                    onChange={(e) => setNewCharaName(e.target.value)}
                                    onFocus={() => setIsFocused(true)}
                                    onBlur={() => setIsFocused(false)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddAction();
                                        }
                                    }}
                                    className="w-full p-2 box-border rounded-lg border border-slate-300 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                />

                                {showDropdown && (
                                    <ul className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg max-h-44 overflow-y-auto mt-1 p-0 list-none z-20 shadow-xl">
                                        {filteredCandidates.length > 0 ? (
                                            filteredCandidates.map((chara) => (
                                                <li
                                                    key={chara.id}
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => {
                                                        onAddExistingCharacter(chara);
                                                        setNewCharaName('');
                                                        setIsFocused(false);
                                                    }}
                                                    className="px-3 py-2 cursor-pointer border-b border-slate-100 last:border-b-0 text-sm text-slate-700 hover:bg-indigo-50 transition-colors flex items-center justify-between gap-2"
                                                >
                                                    <span className="font-medium truncate">{chara.name}</span>
                                                    {chara.kana && (
                                                        <span className="text-xs text-slate-400 shrink-0">
                                                            {chara.kana}
                                                        </span>
                                                    )}
                                                </li>
                                            ))
                                        ) : (
                                            <li className="px-3 py-2 text-xs text-slate-400">
                                                一致する既存キャラなし（「+ キャラを追加」で新規作成）
                                            </li>
                                        )}
                                    </ul>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleAddAction}
                                className="px-3 py-2 text-sm font-medium rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
                            >
                                + キャラを追加
                            </button>
                        </div>
                    </div>
                </>
            )}

            {displayCharas.length === 0 ? (
                <p className="text-sm text-slate-400">登録されているキャラクターはいません</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full">
                    {displayCharas.map((char, index) => {
                        const thumbUrl =
                            Array.isArray(char.image_urls) && char.image_urls.length > 0 && char.image_urls[0]
                                ? char.image_urls[0]
                                : '/no-image.png';

                        const canNavigate = readonly && Boolean(char.id);
                        const rawKana = char.kana ?? '';
                        const shouldShowKana = rawKana !== '' && rawKana !== char.name;

                        return (
                            <div
                                key={char.tempKey || char.id || index}
                                onClick={() => handleCardClick(char)}
                                className={`relative h-20 sm:h-24 rounded-xl border border-slate-200 bg-white p-1 px-2 shadow-sm transition-all flex items-stretch gap-3 overflow-hidden ${
                                    canNavigate
                                        ? 'hover:border-slate-400 hover:shadow-md cursor-pointer'
                                        : 'cursor-default'
                                }`}
                            >
                                {!readonly && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleteTargetIndex(index);
                                        }}
                                        className="absolute top-2 right-2 w-6 h-6 bg-white/90 hover:bg-red-500 hover:text-white text-slate-500 rounded-full flex items-center justify-center text-xs shadow transition-colors z-10 cursor-pointer"
                                        title="紐づけを削除"
                                    >
                                        ✕
                                    </button>
                                )}

                                <img
                                    src={thumbUrl}
                                    alt={char.name}
                                    className="w-24 sm:w-28 h-full object-cover bg-slate-100 shrink-0"
                                />
                                <div className="min-w-0 flex-1 flex flex-col justify-center px-2">
                                    <p className="text-sm sm:text-base font-medium text-slate-800 truncate">
                                        {char.name}
                                    </p>
                                    {shouldShowKana && (
                                        <p className="text-xs text-slate-500 truncate mt-0.5">
                                            {rawKana}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <ConfirmModal
                isOpen={deleteTargetIndex !== null}
                title="紐づけの削除"
                message="このキャラクターの作品との紐づけを外しますか？（保存ボタンを押すと反映されます）"
                confirmText="削除する"
                onConfirm={() => {
                    if (deleteTargetIndex !== null) {
                        onRemoveCharacter(deleteTargetIndex);
                    }
                    setDeleteTargetIndex(null);
                }}
                onCancel={() => setDeleteTargetIndex(null)}
            />

            <ConfirmModal
                isOpen={pendingNewCharaName !== null}
                title="キャラクターページの作成"
                message={`「${pendingNewCharaName ?? ''}」のキャラクターページを作成しますか？作成しない場合は表示のみとなり、閲覧モードでもページ遷移できません。`}
                confirmText="作成する"
                onConfirm={() => {
                    if (pendingNewCharaName) {
                        onAddNewCharacter(pendingNewCharaName, true);
                    }
                    setNewCharaName('');
                    setPendingNewCharaName(null);
                }}
                onCancel={() => {
                    if (pendingNewCharaName) {
                        onAddNewCharacter(pendingNewCharaName, false);
                    }
                    setNewCharaName('');
                    setPendingNewCharaName(null);
                }}
            />
        </div>
    );
}