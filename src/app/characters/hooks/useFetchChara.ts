'use client';

import { useState } from "react";
import * as characterService from "@/app/services/characterService";

export function useFetchChara(charaId: string | null) {
    const [allWorks, setAllWorks] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false); // データ取得中のローディング状態

    const fetchCharaData = async (
        setFormData: Function,
        setTheme_color: Function,
        setLikes: Function,
        setDislikes: Function,
        setSkills: Function,
        setImage_urls: Function,
        setCustomFields: Function,
        setRelationships: Function,
        setSelectedWorkIds: Function
    ) => {
        if (!charaId) return;

        setIsLoading(true);
        try {
            const [workData, data, relationData] = await Promise.all([
                characterService.fetchAllWorksOfDefaultCustomFields(),
                characterService.fetchCharacterById(charaId),
                characterService.fetchWorkIdByCharaId(charaId)
            ]);

            // 全作品取得
            if (workData) {
                setAllWorks(workData);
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
                    const relationshipArray = Object.entries(data.relationships).map(([chara, description]) => ({
                        chara,
                        description: description as string,
                    }));
                    if (relationshipArray.length > 0) {
                        setRelationships(relationshipArray);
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
        isLoading,
        setIsLoading,
        fetchCharaData,
    };
}