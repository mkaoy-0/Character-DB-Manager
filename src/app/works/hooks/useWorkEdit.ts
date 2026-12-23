// src/app/works/hooks/useWorkEdit.ts
'use client';

import { useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useFetchWork } from "./useFetchWork";
import { useWorkForm } from "./useWorkForm";
import { useCharacterSubmit } from "./useCharacterSubmit";
import { useImageSessionTracker } from "@/app/hooks/useImageSessionTracker";

export function useWorkEdit() {
    const params = useParams();
    const searchParams = useSearchParams();

    const rawParamId = params?.id;
    const paramId = Array.isArray(rawParamId) ? rawParamId[0] : rawParamId;
    const workId = paramId ?? searchParams.get('id');

    const fetchWork = useFetchWork(workId);
    // セッション追跡フックを初期化
    const imageTracker = useImageSessionTracker();
    const workForm = useWorkForm(
        workId,
        fetchWork.initialImageUrls,
        imageTracker.commitOnSaveSuccess
    );

    useEffect(() => {
        fetchWork.fetchWorkData({
            setFieldValues: workForm.setFieldValues,
            setImageUrls: workForm.setImage_urls,
            setCreatedAt: workForm.setCreated_at,
            setUpdatedAt: workForm.setUpdated_at,
            setHierarchical: workForm.setHierarchical,
        });
    }, [workId]);

    // 初期データ取得で initialImageUrls が確定したら、基準スナップショットを登録
    useEffect(() => {
        imageTracker.initSession(fetchWork.initialImageUrls);
    }, [fetchWork.initialImageUrls, imageTracker.initSession]);

    const characterSubmit = useCharacterSubmit({
        initialCharas: fetchWork.charasInWork,
    });

    return {
        workId,
        fieldValues: workForm.fieldValues,
        setFieldValues: workForm.setFieldValues,
        hierarchical: workForm.hierarchical,
        glossaryList: workForm.hierarchical.glossary,
        detailsList: workForm.hierarchical.details,
        image_urls: workForm.image_urls,
        setImage_urls: workForm.setImage_urls,
        created_at: workForm.created_at,
        updated_at: workForm.updated_at,
        allCharasIdName: fetchWork.allCharasIdName,
        isLoading: fetchWork.isLoading,
        draftCharas: characterSubmit.draftCharas,
        addExistingCharacter: characterSubmit.addExistingCharacter,
        addNewCharacter: characterSubmit.addNewCharacter,
        removeDraftCharacter: characterSubmit.removeDraftCharacter,
        handleChange: workForm.handleChange,
        handleToggleChange: workForm.handleToggleChange,
        handleFieldValueChange: workForm.handleFieldValueChange,
        handleSaveHierarchicalEntry: workForm.handleSaveHierarchicalEntry,
        handleDeleteHierarchicalEntry: workForm.handleDeleteHierarchicalEntry,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>, charasToSave = characterSubmit.draftCharas) =>
            workForm.handleSubmit(e, charasToSave, fetchWork.setIsLoading),
        imageTracker, // page.tsx 側から同期・破棄を呼べるように公開
    };
}
