// src/app/characters/hooks/useFetchAllChara.ts
'use client';

import { useState, useEffect, useCallback } from "react";
import * as characterService from "@/app/services/characterService";
import * as workService from "@/app/services/workService";
import { getCharaAllCache, setCharaAllCache } from "@/app/hooks/dataCache";

export function useFetchAllChara() {
    const initialCache = getCharaAllCache();
    const shouldFetchInitially = initialCache.data === null || initialCache.isDirty;

    const [allCharas, setAllCharas] = useState<any[]>(initialCache.data?.allCharas ?? []);
    const [allCharaWorks, setAllCharaWorks] = useState<any[]>(
        initialCache.data?.allCharaWorks ?? []
    );
    const [allWorks, setAllWorks] = useState<any[]>(initialCache.data?.allWorks ?? []);
    const [isLoading, setIsLoading] = useState<boolean>(shouldFetchInitially);

    const fetchAllCharaData = useCallback(async (force = false) => {
        const cache = getCharaAllCache();
        if (!force && cache.data !== null && !cache.isDirty) {
            setAllCharas(cache.data.allCharas);
            setAllCharaWorks(cache.data.allCharaWorks);
            setAllWorks(cache.data.allWorks);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const [charaData, charaWorksData, workData] = await Promise.all([
                characterService.fetchAllChara(),
                characterService.fetchAllCharaWorks(),
                workService.fetchAllWorks(),
            ]);

            const nextCharas = charaData ?? [];
            const nextCharaWorks = charaWorksData ?? [];
            const nextWorks = workData ?? [];

            setAllCharas(nextCharas);
            setAllCharaWorks(nextCharaWorks);
            setAllWorks(nextWorks);

            setCharaAllCache({
                allCharas: nextCharas,
                allCharaWorks: nextCharaWorks,
                allWorks: nextWorks,
            });
        } catch (error) {
            console.error("全キャラ取得エラー:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const cache = getCharaAllCache();
        if (cache.data !== null && !cache.isDirty) {
            setAllCharas(cache.data.allCharas);
            setAllCharaWorks(cache.data.allCharaWorks);
            setAllWorks(cache.data.allWorks);
            setIsLoading(false);
            return;
        }
        fetchAllCharaData(true);
    }, [fetchAllCharaData]);

    return {
        allCharas,
        allCharaWorks,
        allWorks,
        isLoading,
        fetchAllCharaData,
    };
}