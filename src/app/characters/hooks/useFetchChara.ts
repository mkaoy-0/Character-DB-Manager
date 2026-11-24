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
        setSample_voices: Function,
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
                // null を空文字に正規化して State にセット
                setFormData((prev: any) => ({
                    ...prev,
                    name: data.name ?? '',
                    kana: data.kana ?? '',
                    real_name: data.real_name ?? '',
                    real_name_kana: data.real_name_kana ?? '',
                    gender: data.gender ?? '',
                    age: data.age ?? '',
                    real_age: data.real_age ?? '',
                    birthday: data.birthday ?? '',
                    height: data.height == null ? '' : String(data.height),
                    first_person: data.first_person ?? '',
                    second_person: data.second_person ?? '',
                    introduction: data.introduction ?? '',
                    details: data.details ?? '',
                    theme_category: data.theme_category ?? '',
                    image_url_fullbody: data.image_url_fullbody ?? '',

                    show_details: data.show_details ?? false,
                    show_introductions: data.show_introductions ?? true,
                    show_sample_voices: data.show_sample_voices ?? true,
                }));

                if (data.theme_color) {
                    setTheme_color(data.theme_color);
                }

                if (data.likes) {
                    setLikes(Array.isArray(data.likes) ? data.likes.join('、') : '');
                } else {
                    setLikes('');
                }

                if (data.dislikes) {
                    setDislikes(Array.isArray(data.dislikes) ? data.dislikes.join('、') : '');
                } else {
                    setDislikes('');
                }

                if (data.skills) {
                    setSkills(Array.isArray(data.skills) ? data.skills.join('、') : '');
                } else {
                    setSkills('');
                }

                if (data.sample_voices) {
                    setSample_voices(Array.isArray(data.sample_voices) ? data.sample_voices.join('\n') : '');
                } else {
                    setSample_voices('');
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

                // JSONB（custom_fields）の復元（空の場合は空配列にして初期空行を出さない）
                if (data.custom_fields && typeof data.custom_fields === 'object') {
                    const customArray = Object.entries(data.custom_fields).map(([term, description]) => ({
                        term,
                        description: description == null ? '' : String(description),
                    }));
                    setCustomFields(customArray);
                } else {
                    setCustomFields([]);
                }

                // JSONB（relationships）の復元
                if (Array.isArray(data.relationships)) {
                    setRelationships(data.relationships);
                } else {
                    setRelationships([]);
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