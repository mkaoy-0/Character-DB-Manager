'use client';

import { useState, useMemo } from "react";
import type { CandidateCharacter } from "./useCharacterSubmit";

type WorkCharaRef = {
    id: string;
};

type UseCharacterSearchProps = {
    searchTerm: string;
    allCharasIdName: CandidateCharacter[];
    charasInWork: WorkCharaRef[];
};

export function useCharacterSearch({
    searchTerm,
    allCharasIdName,
    charasInWork,
}: UseCharacterSearchProps) {
    const [isFocused, setIsFocused] = useState<boolean>(false);

    const linkedIds = useMemo(
        () => new Set(charasInWork.map((c) => c.id)),
        [charasInWork]
    );

    const filteredCandidates = useMemo(() => {
        const trimmed = searchTerm.trim().toLowerCase();
        if (!trimmed) return [];

        return allCharasIdName.filter((chara) => {
            if (linkedIds.has(chara.id)) return false;
            const nameMatch = (chara.name || '').toLowerCase().includes(trimmed);
            const kanaMatch = (chara.kana || '').toLowerCase().includes(trimmed);
            return nameMatch || kanaMatch;
        });
    }, [searchTerm, allCharasIdName, linkedIds]);

    return {
        isFocused,
        setIsFocused,
        filteredCandidates,
    };
}