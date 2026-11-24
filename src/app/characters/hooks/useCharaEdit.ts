// src/app/characters/hooks/useCharaEdit.ts

'use client';

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useFetchChara } from "./useFetchChara";
import { useCharaForm } from "./useCharaForm";
import { useCharacterWork } from "./useCharacterWork";

export function useCharaEdit() {
    const params = useParams(); // URL解析用
    const charaId = params?.id as string | undefined; // [id]フォルダの値を取り出す

    const charaForm = useCharaForm(charaId || null);
    const fetchChara = useFetchChara(charaId || null);
    
    const charaWork = useCharacterWork({
        allWorks: fetchChara.allWorks,
        customFields: charaForm.customFields,
        setCustomFields: charaForm.setCustomFields,
    });

    // 編集対象のキャラデータを取得
    useEffect(() => {
        fetchChara.fetchCharaData(
            charaForm.setFormData,
            charaForm.setTheme_color,
            charaForm.setLikes,
            charaForm.setDislikes,
            charaForm.setSkills,
            charaForm.setSample_voices,
            charaForm.setImage_urls,
            charaForm.setCreated_at,
            charaForm.setUpdated_at,
            charaForm.setCustomFields,
            charaForm.setRelationships,
            charaWork.setSelectedWorkIds
        );
    }, [charaId]);

    return {
        charaId,
        formData: charaForm.formData,
        theme_color: charaForm.theme_color,
        likes: charaForm.likes,
        dislikes: charaForm.dislikes,
        skills: charaForm.skills,
        sample_voices: charaForm.sample_voices,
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
        setTheme_color: charaForm.setTheme_color,
        handleArrayChange: charaForm.handleArrayChange,
        setImage_urls: charaForm.setImage_urls,
        handleAddCustomField: charaForm.handleAddCustomField,
        handleCustomFieldChange: charaForm.handleCustomFieldChange,
        handleRemoveCustomField: charaForm.handleRemoveCustomField,
        setRelationships: charaForm.setRelationships,
        handleAddRelationship: charaForm.handleAddRelationship,
        handleRelationshipChange: charaForm.handleRelationshipChange,
        handleRemoveRelationship: charaForm.handleRemoveRelationship,
        handleWorkChange: charaWork.handleWorkChange,
        handleToggleChange: charaForm.handleToggleChange,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>) => charaForm.handleSubmit(e, charaWork.selectedWorkIds, fetchChara.setIsLoading),
        GENDER_OPTIONS: charaForm.GENDER_OPTIONS,
        genderCategory: charaForm.genderCategory,
        genderDetail: charaForm.genderDetail,
        handleGenderSelect: charaForm.handleGenderSelect,
        handleGenderDetailChange: charaForm.handleGenderDetailChange,
    };
}