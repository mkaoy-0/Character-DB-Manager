// src/app/characters/hooks/useCharaEdit.ts

'use client';

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useFetchChara } from "./useFetchChara";
import { useCharaForm } from "./useCharaForm";
import { useCharacterWork } from "./useCharacterWork";
import { useImageSessionTracker } from "@/app/hooks/useImageSessionTracker";

export function useCharaEdit() {
    const params = useParams(); // URL解析用
    const charaId = params?.id as string | undefined; // [id]フォルダの値を取り出す

    const fetchChara = useFetchChara(charaId || null);
    // セッション追跡フックを初期化
    const imageTracker = useImageSessionTracker();
    const charaForm = useCharaForm(
        charaId || null,
        fetchChara.initialImageUrls,
        imageTracker.commitOnSaveSuccess
    );

    const charaWork = useCharacterWork({
        allWorks: fetchChara.allWorks,
        customFields: charaForm.customFields,
        setCustomFields: charaForm.setCustomFields,
    });

    // 編集対象のキャラデータを取得
    useEffect(() => {
        fetchChara.fetchCharaData({
            setFieldValues: charaForm.setFieldValues,
            setImageUrls: charaForm.setImage_urls,
            setCreatedAt: charaForm.setCreated_at,
            setUpdatedAt: charaForm.setUpdated_at,
            setCustomFields: charaForm.setCustomFields,
            setDetailsList: charaForm.setDetailsList,
            setRelationships: charaForm.setRelationships,
            setSelectedWorkIds: charaWork.setSelectedWorkIds,
        });
    }, [charaId]);

    // 初期データ取得で initialImageUrls が確定したら、基準スナップショットを登録
    useEffect(() => {
        imageTracker.initSession(fetchChara.initialImageUrls);
    }, [fetchChara.initialImageUrls, imageTracker.initSession]);

    return {
        charaId,
        fieldValues: charaForm.fieldValues,
        setFieldValues: charaForm.setFieldValues,
        detailsList: charaForm.detailsList,
        setDetailsList: charaForm.setDetailsList,
        image_urls: charaForm.image_urls,
        created_at: charaForm.created_at,
        updated_at: charaForm.updated_at,
        customFields: charaForm.customFields,
        relationships: charaForm.relationships,
        allWorks: fetchChara.allWorks,
        allCharasIdNameImg: fetchChara.allCharasIdNameImg,
        selectedWorkIds: charaWork.selectedWorkIds,
        isLoading: fetchChara.isLoading,

        handleChange: charaForm.handleChange,
        handleToggleChange: charaForm.handleToggleChange,
        handleFieldValueChange: charaForm.handleFieldValueChange,
        setImage_urls: charaForm.setImage_urls,
        handleAddCustomField: charaForm.handleAddCustomField,
        handleCustomFieldChange: charaForm.handleCustomFieldChange,
        handleRemoveCustomField: charaForm.handleRemoveCustomField,
        handleSaveDetailsEntry: charaForm.handleSaveDetailsEntry,
        handleDeleteDetailsEntry: charaForm.handleDeleteDetailsEntry,
        setRelationships: charaForm.setRelationships,
        handleAddRelationship: charaForm.handleAddRelationship,
        handleRelationshipChange: charaForm.handleRelationshipChange,
        handleRemoveRelationship: charaForm.handleRemoveRelationship,
        handleWorkChange: charaWork.handleWorkChange,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>) =>
            charaForm.handleSubmit(e, charaWork.selectedWorkIds, fetchChara.setIsLoading),
        imageTracker, // page.tsx 側から同期・破棄を呼べるように公開
        GENDER_OPTIONS: charaForm.GENDER_OPTIONS,
        genderCategory: charaForm.genderCategory,
        genderDetail: charaForm.genderDetail,
        handleGenderSelect: charaForm.handleGenderSelect,
        handleGenderDetailChange: charaForm.handleGenderDetailChange,
    };
}
