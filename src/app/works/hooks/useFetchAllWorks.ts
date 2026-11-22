// src/app/works/hooks/useFetchAllWorks.ts
'use client';

import { useState, useEffect } from "react";
import * as workService from "@/app/services/workService";
import { Work } from "@/app/types/dataTypes";

export function useFetchAllWorks() {
    const [allWorks, setAllWorks] = useState<Work[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchAllWorksData = async () => {
        setIsLoading(true);
        try {
            const workData = await workService.fetchAllWorks();
            if (workData) {
                setAllWorks(workData);
            }
        } catch (error) {
            console.error("全作品取得エラー:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAllWorksData();
    }, []);

    return {
        allWorks,
        isLoading,
        fetchAllWorksData,
    };
}