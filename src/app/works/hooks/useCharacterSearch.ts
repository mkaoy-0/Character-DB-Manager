'use client';

import { useState, useMemo } from "react";
import type { CandidateCharacter } from "./useCharacterSubmit";
import { normalizeText } from "@/app/utils/normalizeTextUtils";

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
        const normalizedQuery = normalizeText(searchTerm.trim());
        if (!normalizedQuery) return [];

        return allCharasIdName.filter((chara) => {
            if (linkedIds.has(chara.id)) return false;
            const nameMatch = normalizeText(chara.name || '').includes(normalizedQuery);
            const kanaMatch = normalizeText(chara.kana || '').includes(normalizedQuery);
            return nameMatch || kanaMatch;
        });
    }, [searchTerm, allCharasIdName, linkedIds]);

    return {
        isFocused,
        setIsFocused,
        filteredCandidates,
    };
}