// src/app/characters/hooks/useFetchChara.ts

'use client';

import { useState } from "react";
import * as characterService from "@/app/services/characterService";

export function useFetchChara(charaId: string | null) {
    const [allWorks, setAllWorks] = useState<any[]>([]);
    // 軽量全キャラリスト（ID、名前、画像URLのみ）
    const [allCharasIdNameImg, setAllCharasIdNameImg] = useState<any[]>([]);

    const [isLoading, setIsLoading] = useState(false); // データ取得中のローディング状態

    const fetchCharaData = async (
        setFormData: Function,
        setTheme_color: Function,
        setLikes: Function,
        setDislikes: Function,
        setSkills: Function,
        setImage_urls: Function,
        setCreated_at: Function,
        setUpdated_at: Function,
        setCustomFields: Function,
        setRelationships: Function,
        setSelectedWorkIds: Function
    ) => {
        if (!charaId) return;

        setIsLoading(true);
        try {
            const [workData, data, relationData, summaryData] = await Promise.all([
                characterService.fetchAllWorksOfDefaultCustomFields(),
                characterService.fetchCharacterById(charaId),
                characterService.fetchWorkIdByCharaId(charaId),
                characterService.fetchAllCharaOfIdNameImage()
            ]);

            // 全作品取得
            if (workData) {
                setAllWorks(workData);
            }

            // 全キャラ取得
            if (summaryData) {
                setAllCharasIdNameImg(summaryData);
            }

            // キャラデータを取得
            if (data) {
                // 取得したデータをそれぞれのStateにセットして表示
                setFormData((prev: any) => ({
                    ...prev,
                    ...data, // dataの中身を一気に上書き展開
                }));

                if (data.theme_color) {
                    setTheme_color(data.theme_color);
                }

                if (data.likes) {
                    setLikes(data.likes.join('、'));
                }
                if (data.dislikes) {
                    setDislikes(data.dislikes.join('、'));
                }
                if (data.skills) {
                    setSkills(data.skills.join('、'));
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

                // JSONB（custom_fields）の復元
                if (data.custom_fields) {
                    const customArray = Object.entries(data.custom_fields).map(([term, description]) => ({
                        term,
                        description: description as string,
                    }));

                    if (customArray.length > 0) {
                        setCustomFields(customArray);
                    }
                }

                // JSONB（relationships）の復元
                if (data.relationships) {
                    // DBに配列として保存されている前提の処理
                    if (Array.isArray(data.relationships) && data.relationships.length > 0) {
                        setRelationships(data.relationships);
                    }
                }
            }

            // 中間テーブルから「このキャラが所属している作品ID」を取得
            if (relationData) {
                setSelectedWorkIds(relationData.map((r: any) => r.work_id));
            }

        } catch (error) {
            console.error("作品リスト取得エラー:", error);
        } finally {
            setIsLoading(false);
        }
    };

    return {
        allWorks,
        allCharasIdNameImg,
        isLoading,
        setIsLoading,
        fetchCharaData,
    };
}