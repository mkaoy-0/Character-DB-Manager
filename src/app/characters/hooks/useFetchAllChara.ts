// src/app/characters/hooks/useFetchAllChara.ts
'use client';

import { useState, useEffect } from "react";
import * as characterService from "@/app/services/characterService";
import * as workService from "@/app/services/workService";

export function useFetchAllChara() {
    const [allCharas, setAllCharas] = useState<any[]>([]);
    const [allCharaWorks, setAllCharaWorks] = useState<any[]>([]);
    const [allWorks, setAllWorks] = useState<any[]>([]);

    const [isLoading, setIsLoading] = useState(false);

    const fetchAllCharaData = async () => {
        setIsLoading(true);
        try {
            const [charaData, charaWorksData, workData] = await Promise.all([
                characterService.fetchAllChara(),
                characterService.fetchAllCharaWorks(),
                workService.fetchALlWorks()
            ]);

            if (charaData) {
                setAllCharas(charaData);
            }

            if (charaWorksData) {
                setAllCharaWorks(charaWorksData);
            }

            if (workData) {
                setAllWorks(workData);
            }

        } catch (error) {
            console.error("全キャラ取得エラー:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // ページマウント時に自動でフェッチを走らせる
    useEffect(() => {
        fetchAllCharaData();
    }, []);

    return {
        allCharas,
        allCharaWorks,
        allWorks,
        isLoading,
        fetchAllCharaData, // 再取得ボタン用などに残しておく
    };
}