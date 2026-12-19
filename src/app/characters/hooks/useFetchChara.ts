// src/app/characters/hooks/useFetchChara.ts

'use client';

import { useState } from "react";
import * as characterService from "@/app/services/characterService";
import {
    CharaFormFieldValues,
    HierarchicalEntry,
    dbDataToFormFieldValues,
    normalizeDetailsList,
} from "@/app/characters/config/charaFields";
import { CustomItem, RelationshipSet } from "@/app/types/dataTypes";

export interface FetchCharaSetters {
    setFieldValues: (values: CharaFormFieldValues) => void;
    setImageUrls: (urls: string[]) => void;
    setCreatedAt: (value: string | undefined) => void;
    setUpdatedAt: (value: string | undefined) => void;
    setCustomFields: (items: CustomItem[]) => void;
    setDetailsList: (items: HierarchicalEntry[]) => void;
    setRelationships: (items: RelationshipSet[]) => void;
    setSelectedWorkIds: (ids: string[]) => void;
}

export function useFetchChara(charaId: string | null) {
    const [allWorks, setAllWorks] = useState<any[]>([]);
    // 軽量全キャラリスト（ID、名前、画像URLのみ）
    const [allCharasIdNameImg, setAllCharasIdNameImg] = useState<any[]>([]);

    // ロード時に取得した初期画像URL
    const [initialImageUrls, setInitialImageUrls] = useState<string[]>([]);

    const [isLoading, setIsLoading] = useState(false); // データ取得中のローディング状態

    const fetchCharaData = async (setters: FetchCharaSetters) => {
        if (!charaId) {
            setInitialImageUrls([]);
            return;
        }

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
                // CHARA_FIELD_CONFIGS の定義に従って、テキスト・フラグ・区切り文字配列をまとめて復元
                const convertedFields = dbDataToFormFieldValues(data as Record<string, unknown>);
                setters.setFieldValues(convertedFields);

                // JSONB / 旧テキスト（details）の正規化復元
                setters.setDetailsList(normalizeDetailsList(data.details));

                const loadedGalleryUrls = Array.isArray(data.image_urls) ? data.image_urls : [];
                setters.setImageUrls(loadedGalleryUrls);

                const snapshotUrls: string[] = [...loadedGalleryUrls];
                if (typeof convertedFields.image_url_fullbody === 'string' && convertedFields.image_url_fullbody.length > 0) {
                    snapshotUrls.push(convertedFields.image_url_fullbody);
                }
                setInitialImageUrls(snapshotUrls);

                // タイムスタンプ
                setters.setCreatedAt(data.created_at);
                setters.setUpdatedAt(data.updated_at);

                // JSONB（custom_fields）の復元（空の場合は空配列にして初期空行を出さない）
                if (data.custom_fields && typeof data.custom_fields === 'object') {
                    const customArray: CustomItem[] = Object.entries(data.custom_fields).map(
                        ([term, description]) => ({
                            term,
                            description: description == null ? '' : String(description),
                        })
                    );
                    setters.setCustomFields(customArray);
                } else {
                    setters.setCustomFields([]);
                }

                // JSONB（relationships）の復元
                if (Array.isArray(data.relationships)) {
                    setters.setRelationships(data.relationships);
                } else {
                    setters.setRelationships([]);
                }
            }

            // 中間テーブルから「このキャラが所属している作品ID」を取得
            if (relationData) {
                setters.setSelectedWorkIds(relationData.map((r: any) => r.work_id));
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
        initialImageUrls,
        isLoading,
        setIsLoading,
        fetchCharaData,
    };
}
