'use client';

import { useState, useEffect } from "react";

export type CandidateCharacter = {
    id: string;
    name: string;
    kana?: string | null;
    image_urls?: string[] | null;
};

export type DraftWorkCharacter = {
    id: string | null;
    tempKey: string;
    name: string;
    kana?: string | null;
    custom_fields?: Record<string, string>;
    image_urls?: string[] | null;
    createPage?: boolean;
};

type UseCharacterSubmitProps = {
    initialCharas: any[];
};

export function useCharacterSubmit({ initialCharas }: UseCharacterSubmitProps) {
    const [draftCharas, setDraftCharas] = useState<DraftWorkCharacter[]>([]);
    const serializedInitial = JSON.stringify(initialCharas ?? []);

    useEffect(() => {
        const parsed: any[] = JSON.parse(serializedInitial);
        const mapped: DraftWorkCharacter[] = parsed.map((c: any, idx: number) => ({
            id: c.id ?? null,
            tempKey: c.id ? `existing-${c.id}` : `init-${idx}-${c.name}`,
            name: c.name,
            kana: c.kana ?? null,
            custom_fields: c.custom_fields ?? {},
            image_urls: c.image_urls ?? null,
            createPage: Boolean(c.id),
        }));
        setDraftCharas(mapped);
    }, [serializedInitial]);
    
    // 既存キャラをドラフトリストに追加
    const addExistingCharacter = (chara: CandidateCharacter) => {
        setDraftCharas((prev) => {
            const exists = prev.some((item) => item.id && item.id === chara.id);
            if (exists) return prev;
            return [
                ...prev,
                {
                    id: chara.id,
                    tempKey: `chara-${chara.id}`,
                    name: chara.name,
                    kana: chara.kana ?? null,
                    custom_fields: {},
                    image_urls: chara.image_urls ?? null,
                    createPage: true,
                },
            ];
        });
    };

    // 新規キャラをドラフトリストに追加（createPage は既定で true）
    // もうcreatePage使ってないから消してもOK
    const addNewCharacter = (name: string, createPage: boolean = true) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        setDraftCharas((prev) => [
            ...prev,
            {
                id: null,
                tempKey: `${createPage ? 'new' : 'temp'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: trimmed,
                kana: null,
                custom_fields: {},
                image_urls: null,
                createPage,
            },
        ]);
    };

    // ドラフトリストから削除
    const removeDraftCharacter = (index: number) => {
        setDraftCharas((prev) => prev.filter((_, idx) => idx !== index));
    };

    return {
        draftCharas,
        setDraftCharas,
        addExistingCharacter,
        addNewCharacter,
        removeDraftCharacter,
    };
}