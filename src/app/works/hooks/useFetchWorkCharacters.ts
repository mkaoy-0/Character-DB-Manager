// src/app/works/hooks/useFetchWorkCharacters.ts
'use client';

import { useEffect, useState, useCallback } from "react";
import * as characterService from "@/app/services/characterService";
import * as workService from "@/app/services/workService";
import {
    getWorkCharactersCache,
    setWorkCharactersCache,
    WorkCharacterSummary,
} from "@/app/hooks/dataCache";

export type { WorkCharacterSummary };

export function useFetchWorkCharacters() {
    const initialCache = getWorkCharactersCache();
    const shouldFetchInitially = initialCache.data === null || initialCache.isDirty;

    const [workCharactersMap, setWorkCharactersMap] = useState<
        Map<string, WorkCharacterSummary[]>
    >(() => initialCache.data ?? new Map());
    const [isLoadingCharacters, setIsLoadingCharacters] =
        useState<boolean>(shouldFetchInitially);

    const loadWorkCharacters = useCallback(async (force = false) => {
        const cache = getWorkCharactersCache();
        if (!force && cache.data !== null && !cache.isDirty) {
            setWorkCharactersMap(cache.data);
            setIsLoadingCharacters(false);
            return;
        }

        setIsLoadingCharacters(true);
        try {
            const [links, characters] = await Promise.all([
                characterService.fetchAllCharaWorks(),
                workService.fetchAllCharaOfIdName(),
            ]);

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

            setWorkCharactersCache(nextMap);
            setWorkCharactersMap(nextMap);
        } catch (error) {
            console.error("作品別登場キャラの取得エラー:", error);
        } finally {
            setIsLoadingCharacters(false);
        }
    }, []);

    useEffect(() => {
        const cache = getWorkCharactersCache();
        if (cache.data !== null && !cache.isDirty) {
            setWorkCharactersMap(cache.data);
            setIsLoadingCharacters(false);
            return;
        }
        loadWorkCharacters(true);
    }, [loadWorkCharacters]);

    return {
        workCharactersMap,
        isLoadingCharacters,
        loadWorkCharacters,
    };
}