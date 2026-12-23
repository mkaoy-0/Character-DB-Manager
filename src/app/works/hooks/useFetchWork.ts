// src/app/works/hooks/useFetchWork.ts
'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";
import {
    WorkFormFieldValues,
    WorkHierarchicalFields,
    dbWorkDataToFormFieldValues,
    normalizeCustomKeys,
    normalizeDetailsList,
    normalizeGlossaryList,
} from "@/app/works/config/workFields";

export interface FetchWorkSetters {
    setFieldValues: (values: WorkFormFieldValues) => void;
    setImageUrls: (urls: string[]) => void;
    setCreatedAt: (value: string | undefined) => void;
    setUpdatedAt: (value: string | undefined) => void;
    setHierarchical: (value: WorkHierarchicalFields) => void;
}

export function useFetchWork(workId: string | null) {
    // 作品に登場するキャラ一覧
    const [charasInWork, setCharasInWork] = useState<{ id: string; name: string; custom_fields: Record<string, string>; image_urls: string[] }[]>([]);

    // 全キャラ
    const [allCharasIdName, setAllCharasIdName] = useState<any[]>([]);

    // ロード時に取得した初期画像URL
    const [initialImageUrls, setInitialImageUrls] = useState<string[]>([]);

    // 編集開始時に紐づいていたキャラID一覧（既存/新規紐づけ判定用）
    const [initialCharaIds, setInitialCharaIds] = useState<string[]>([]);

    // 編集開始時の default_custom_keys 一覧（追加差分計算用）
    const [initialCustomKeys, setInitialCustomKeys] = useState<string[]>([]);

    // LoadingUI設定用
    const [isLoading, setIsLoading] = useState(false);

    const fetchWorkData = async (setters: FetchWorkSetters) => {
        if (!workId) {
            setInitialImageUrls([]);
            setInitialCharaIds([]);
            setInitialCustomKeys([]);
            return;
        }
        setIsLoading(true);
        try {
            const [data, workData, summaryData] = await Promise.all([
                workService.fetchWorkDataById(workId),
                workService.fetchCharasByWork(workId),
                workService.fetchAllCharaOfIdName()
            ]);

            // 作品データが取得できた場合、フォームにセット
            if (data) {
                const convertedFields = dbWorkDataToFormFieldValues(data as Record<string, unknown>);
                setters.setFieldValues(convertedFields);

                const loadedGalleryUrls = Array.isArray(data.image_urls) ? data.image_urls : [];
                setters.setImageUrls(loadedGalleryUrls);

                const snapshotUrls: string[] = [...loadedGalleryUrls];
                if (typeof convertedFields.logo === 'string' && convertedFields.logo.length > 0) {
                    snapshotUrls.push(convertedFields.logo);
                }
                setInitialImageUrls(snapshotUrls);

                // DB上の default_custom_keys を初期基準キーとして保存
                const rawCustomKeys = Array.isArray(data.default_custom_keys)
                    ? data.default_custom_keys
                    : [];
                setInitialCustomKeys(normalizeCustomKeys(rawCustomKeys));

                setters.setCreatedAt(data.created_at);
                setters.setUpdatedAt(data.updated_at);

                // glossary / details を階層 jsonb 配列へ正規化してセット
                setters.setHierarchical({
                    glossary: normalizeGlossaryList(data.glossary),
                    details: normalizeDetailsList(data.details),
                });
            }

            // 作品に紐づくキャラ一覧を取得
            if (workData) {
                const extractedCharacters = workData.character_works
                    ?.map((cw: any) => cw.characters)
                    .filter(Boolean) || [];

                setCharasInWork(extractedCharacters);

                // 初期紐づけキャラIDを重複排除して保存
                const idSet = new Set<string>();
                for (const chara of extractedCharacters) {
                    if (chara?.id != null) {
                        idSet.add(String(chara.id));
                    }
                }
                setInitialCharaIds(Array.from(idSet));
            } else {
                setInitialCharaIds([]);
            }

            // 全キャラ取得
            if (summaryData) {
                setAllCharasIdName(summaryData);
            }

            console.log("data:", data);
        } catch (error) {
            alert("作品情報取得エラー");
        } finally {
            setIsLoading(false);
        }
    };

    return {
        charasInWork,
        allCharasIdName,
        initialImageUrls,
        initialCharaIds,
        initialCustomKeys,
        isLoading,
        setIsLoading,
        fetchWorkData,
    };
}
