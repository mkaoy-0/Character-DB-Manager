// src/app/works/hooks/useFetchWork.ts

'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";

export function useFetchWork(workId: string | null) {
    // 作品に登場するキャラ一覧
    const [charasInWork, setCharasInWork] = useState<{ id: string; name: string; custom_fields: Record<string, string>; image_urls: string[] }[]>([]);

    // 全キャラ
    const [allCharasIdName, setAllCharasIdName] = useState<any[]>([]);

    // LoadingUI設定用
    const [isLoading, setIsLoading] = useState(false);

    const fetchWorkData = async (
        setFormData: Function,
        setDefault_custom_keys: Function,
        setImage_urls: Function,
        setCreated_at: Function,
        setUpdated_at: Function,
        setGlossaryList: Function
    ) => {
        if (!workId) return;
        setIsLoading(true);
        try {
            const [data, workData, summaryData] = await Promise.all([
                workService.fetchWorkDataById(workId),
                workService.fetchCharasByWork(workId),
                workService.fetchAllCharaOfIdName()
            ]);

            // 作品データが取得できた場合、フォームにセット
            if (data) {
                // null を空文字に正規化して State にセット（formDataのキー名に合わせて調整してください）
                setFormData((prev: any) => ({
                    ...prev,
                    title: data.title ?? '',
                    kana: data.kana ?? '',
                    release_date: data.release_date ?? '',
                    synopsis: data.synopsis ?? '',
                    details: data.details ?? '',
                    overview: data.overview ?? '',
                    logo: data.logo ?? '',

                    show_details: data.show_details ?? '',
                    show_synopsis: data.show_synopsis ?? '',
                    show_overview: data.show_overview ?? '',
                }));

                if (data.default_custom_keys) {
                    setDefault_custom_keys(
                        Array.isArray(data.default_custom_keys)
                            ? data.default_custom_keys.join('、')
                            : ''
                    );
                } else {
                    setDefault_custom_keys('');
                }

                if (data.image_urls) {
                    setImage_urls(Array.isArray(data.image_urls) ? data.image_urls : []);
                } else {
                    setImage_urls([]);
                }

                if (data.created_at) {
                    setCreated_at(data.created_at);
                }

                if (data.updated_at) {
                    setUpdated_at(data.updated_at);
                }

                // 用語集（glossary）の復元：空のときは空行を入れずに [] にする
                if (data.glossary && typeof data.glossary === 'object') {
                    const glossaryArray = Object.entries(data.glossary).map(([term, description]) => ({
                        term,
                        description: description == null ? '' : String(description),
                    }));
                    setGlossaryList(glossaryArray);
                } else {
                    setGlossaryList([]);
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
        isLoading,
        setIsLoading,
        fetchWorkData,
    };
}