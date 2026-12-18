// src/app/works/hooks/useWorkEdit.ts

'use client';

import { useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useFetchWork } from "./useFetchWork";
import { useWorkForm } from "./useWorkForm";
import { useCharacterSubmit } from "./useCharacterSubmit";

export function useWorkEdit() {
    const params = useParams();
    const searchParams = useSearchParams();

    const rawParamId = params?.id;
    const paramId = Array.isArray(rawParamId) ? rawParamId[0] : rawParamId;
    const workId = paramId ?? searchParams.get('id');

    const fetchWork = useFetchWork(workId);
    const workForm = useWorkForm(workId, fetchWork.initialImageUrls);

    useEffect(() => {
        fetchWork.fetchWorkData({
            setFieldValues: workForm.setFieldValues,
            setImageUrls: workForm.setImage_urls,
            setCreatedAt: workForm.setCreated_at,
            setUpdatedAt: workForm.setUpdated_at,
            setGlossaryList: workForm.setGlossaryList,
        });
    }, [workId]);

    const characterSubmit = useCharacterSubmit({
        initialCharas: fetchWork.charasInWork,
    });

    return {
        workId,
        fieldValues: workForm.fieldValues,
        setFieldValues: workForm.setFieldValues,
        glossaryList: workForm.glossaryList,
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
        handleAddGlossaryRow: workForm.handleAddGlossaryRow,
        handleSaveGlossaryEntry: workForm.handleSaveGlossaryEntry,
        handleGlossaryChange: workForm.handleGlossaryChange,
        handleDeleteGlossaryRow: workForm.handleDeleteGlossaryRow,
        handleAddGlossaryChild: workForm.handleAddGlossaryChild,
        handleGlossaryChildChange: workForm.handleGlossaryChildChange,
        handleDeleteGlossaryChild: workForm.handleDeleteGlossaryChild,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>, charasToSave = characterSubmit.draftCharas) =>
            workForm.handleSubmit(e, charasToSave, fetchWork.setIsLoading),
    };
}
