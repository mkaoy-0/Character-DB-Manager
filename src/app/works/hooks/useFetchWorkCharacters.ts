// src/app/works/hooks/useFetchWorkCharacters.ts
'use client';

import { useEffect, useState } from "react";
import * as characterService from "@/app/services/characterService";
import * as workService from "@/app/services/workService";

export type WorkCharacterSummary = {
    id: string;
    name: string;
    kana?: string | null;
    imageUrl?: string | null;
};

export function useFetchWorkCharacters() {
    const [workCharactersMap, setWorkCharactersMap] = useState<
        Map<string, WorkCharacterSummary[]>
    >(() => new Map());
    const [isLoadingCharacters, setIsLoadingCharacters] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadWorkCharacters = async () => {
            setIsLoadingCharacters(true);
            try {
                const [links, characters] = await Promise.all([
                    characterService.fetchAllCharaWorks(),
                    workService.fetchAllCharaOfIdName(),
                ]);

                if (!isMounted) return;

                const charaMap = new Map<string, WorkCharacterSummary>();
                if (Array.isArray(characters)) {
                    for (const c of characters) {
                        if (!c?.id) continue;
                        const firstImage =
                            Array.isArray(c.image_urls) && c.image_urls.length > 0
                                ? c.image_urls[0]
                                : null;
                        charaMap.set(String(c.id), {
                            id: String(c.id),
                            name: c.name ?? "",
                            kana: c.kana ?? null,
                            imageUrl: firstImage,
                        });
                    }
                }

                const nextMap = new Map<string, WorkCharacterSummary[]>();
                if (Array.isArray(links)) {
                    for (const row of links as Array<{ character_id?: string; work_id?: string }>) {
                        if (!row?.work_id || !row?.character_id) continue;
                        const workId = String(row.work_id);
                        const chara = charaMap.get(String(row.character_id));
                        if (!chara) continue;

                        const existing = nextMap.get(workId) ?? [];
                        if (!existing.some((item) => item.id === chara.id)) {
                            existing.push(chara);
                            nextMap.set(workId, existing);
                        }
                    }
                }

                setWorkCharactersMap(nextMap);
            } catch (error) {
                console.error("作品別登場キャラの取得エラー:", error);
            } finally {
                if (isMounted) {
                    setIsLoadingCharacters(false);
                }
            }
        };

        loadWorkCharacters();

        return () => {
            isMounted = false;
        };
    }, []);

    return {
        workCharactersMap,
        isLoadingCharacters,
    };
}