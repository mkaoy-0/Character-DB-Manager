'use client';

import React, { useState } from 'react';
import { useCharacterSearch } from '@/app/works/hooks/useCharacterSearch';
import type { CandidateCharacter } from '@/app/works/hooks/useCharacterSubmit';

type WorkCharacterItem = {
    id: string;
    name: string;
    kana?: string | null;
    custom_fields?: Record<string, string>;
    image_urls?: string[] | null;
};

interface WorkCharacterSectionProps {
    newCharaName: string;
    setNewCharaName: (value: string) => void;
    handleCharacterSubmit: (e: React.FormEvent) => void;
    handleSelectExistingCharacter: (chara: CandidateCharacter) => void;
    allCharasIdName: CandidateCharacter[];
    charasInWork: WorkCharacterItem[];
    goToCharaEditPage: (charaId: string) => void;
}

export default function WorkCharacterSection({
    newCharaName,
    setNewCharaName,
    handleCharacterSubmit,
    handleSelectExistingCharacter,
    allCharasIdName,
    charasInWork,
    goToCharaEditPage,
}: WorkCharacterSectionProps) {
    const [isFocused, setIsFocused] = useState<boolean>(false);

    const { filteredCandidates } = useCharacterSearch({
        searchTerm: newCharaName,
        allCharasIdName,
        charasInWork,
    });

    const showDropdown = isFocused && newCharaName.trim() !== '';

    return (
        <fieldset className="m-0 p-0 border-none">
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
                                    handleCharacterSubmit(e as unknown as React.FormEvent);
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
                                                handleSelectExistingCharacter(chara);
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
                        onClick={(e) => handleCharacterSubmit(e as unknown as React.FormEvent)}
                        className="px-3 py-2 text-sm font-medium rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
                    >
                        + キャラを追加
                    </button>
                </div>
            </div>

            {charasInWork.length === 0 ? (
                <p className="text-sm text-slate-400">登録されているキャラクターはいません</p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {charasInWork.map((char) => {
                        const thumbUrl =
                            Array.isArray(char.image_urls) && char.image_urls.length > 0 && char.image_urls[0]
                                ? char.image_urls[0]
                                : '/no-image.png';

                        return (
                            <button
                                key={char.id}
                                type="button"
                                onClick={() => goToCharaEditPage(char.id)}
                                className="text-left rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm hover:border-indigo-400 hover:shadow-md transition-all flex items-center gap-3 cursor-pointer"
                            >
                                <img
                                    src={thumbUrl}
                                    alt={char.name}
                                    className="w-12 h-12 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-bold text-slate-800 truncate">{char.name}</p>
                                    <p className="text-xs text-slate-400 truncate">
                                        {char.kana || 'ふりがな未設定'}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </fieldset>
    );
}