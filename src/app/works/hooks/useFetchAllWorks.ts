// src/app/works/hooks/useFetchAllWorks.ts
'use client';

import { useState, useEffect, useCallback } from "react";
import * as workService from "@/app/services/workService";
import { Work } from "@/app/types/dataTypes";
import { getWorksCache, setWorksCache } from "@/app/hooks/dataCache";

export function useFetchAllWorks() {
    const initialCache = getWorksCache();
    const shouldFetchInitially = initialCache.data === null || initialCache.isDirty;

    const [allWorks, setAllWorks] = useState<Work[]>(initialCache.data ?? []);
    const [isLoading, setIsLoading] = useState<boolean>(shouldFetchInitially);

    const fetchAllWorksData = useCallback(async (force = false) => {
        const cache = getWorksCache();
        if (!force && cache.data !== null && !cache.isDirty) {
            setAllWorks(cache.data);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const workData = await workService.fetchAllWorks();
            if (workData) {
                setWorksCache(workData);
                setAllWorks(workData);
            }
        } catch (error) {
            console.error("全作品取得エラー:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const cache = getWorksCache();
        if (cache.data !== null && !cache.isDirty) {
            setAllWorks(cache.data);
            setIsLoading(false);
            return;
        }
        fetchAllWorksData(true);
    }, [fetchAllWorksData]);

    return {
        allWorks,
        isLoading,
        fetchAllWorksData,
    };
}