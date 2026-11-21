'use client';

import { useState, useEffect } from "react";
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
                // 取得したデータをそれぞれのStateにセットして表示
                setFormData((prev: any) => ({
                    ...prev,
                    ...data, // dataの中身を一気に上書き展開
                }));

                if (data.default_custom_keys) {
                    setDefault_custom_keys(data.default_custom_keys.join('、'));
                }

                if (data.image_urls) {
                    setImage_urls(data.image_urls);
                }

                if (data.created_at) {
                    setCreated_at(data.created_at);
                }

                if (data.updated_at) {
                    setUpdated_at(data.updated_at);
                }

                if (data.glossary) {
                    // data.glossary は {"魔法": "説明"} のようなオブジェクト
                    // Object.entries() で [ ["魔法", "説明"], ["HP", "体力"] ] のような配列に変換
                    const glossaryArray = Object.entries(data.glossary).map(([term, description]) => ({
                        term: term,
                        description: description as string,
                    }));

                    // 用語が1つも登録されていなければ、最低1行分の空行を用意する
                    if (glossaryArray.length > 0) {
                        setGlossaryList(glossaryArray);
                    } else {
                        setGlossaryList([
                            { term: '', description: ''}
                        ]);
                    }
                }
            }

            // 作品に紐づくキャラ一覧を取得
            if (workData){
                // workData.character_worksからキャラの情報を抽出
                const extractedCharacters = workData.character_works
                    ?.map((cw: any) => cw.characters) // 中間テーブルからcharactersを取り出す
                    .filter(Boolean) || []; // 空データを除外
               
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