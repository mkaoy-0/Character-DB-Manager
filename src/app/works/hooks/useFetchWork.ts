// src/app/works/hooks/useFetchWork.ts

'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";
import {
    WorkFormFieldValues,
    dbWorkDataToFormFieldValues,
} from "@/app/works/config/workFields";
import { GlossaryItem } from "@/app/types/dataTypes";

export interface FetchWorkSetters {
    setFieldValues: (values: WorkFormFieldValues) => void;
    setImageUrls: (urls: string[]) => void;
    setCreatedAt: (value: string | undefined) => void;
    setUpdatedAt: (value: string | undefined) => void;
    setGlossaryList: (items: GlossaryItem[]) => void;
}

export function useFetchWork(workId: string | null) {
    // 作品に登場するキャラ一覧
    const [charasInWork, setCharasInWork] = useState<{ id: string; name: string; custom_fields: Record<string, string>; image_urls: string[] }[]>([]);

    // 全キャラ
    const [allCharasIdName, setAllCharasIdName] = useState<any[]>([]);

    // ロード時に取得した初期画像URL
    const [initialImageUrls, setInitialImageUrls] = useState<string[]>([]);

    // LoadingUI設定用
    const [isLoading, setIsLoading] = useState(false);

    const fetchWorkData = async (setters: FetchWorkSetters) => {
        if (!workId) {
            setInitialImageUrls([]);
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

                setters.setCreatedAt(data.created_at);
                setters.setUpdatedAt(data.updated_at);

                // 用語集（glossary）の復元：空のときは空行を入れずに [] にする
                if (data.glossary && typeof data.glossary === 'object') {
                    const glossaryArray: GlossaryItem[] = Object.entries(data.glossary).map(
                        ([term, description]) => ({
                            term,
                            description: description == null ? '' : String(description),
                        })
                    );
                    setters.setGlossaryList(glossaryArray);
                } else {
                    setters.setGlossaryList([]);
                }
            }

            // 作品に紐づくキャラ一覧を取得
            if (workData) {
                const extractedCharacters = workData.character_works
                    ?.map((cw: any) => cw.characters)
                    .filter(Boolean) || [];

                setCharasInWork(extractedCharacters);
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
        isLoading,
        setIsLoading,
        fetchWorkData,
    };
}