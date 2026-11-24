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

    const workForm = useWorkForm(workId);
    const fetchWork = useFetchWork(workId);

    useEffect(() => {
        fetchWork.fetchWorkData(
            workForm.setFormData,
            workForm.setDefault_custom_keys,
            workForm.setImage_urls,
            workForm.setCreated_at,
            workForm.setUpdated_at,
            workForm.setGlossaryList
        );
    }, [workId]);

    const characterSubmit = useCharacterSubmit({
        initialCharas: fetchWork.charasInWork,
    });

    return {
        workId,
        formData: workForm.formData,
        default_custom_keys: workForm.default_custom_keys,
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
        handleChangeCustomKeys: workForm.handleChangeCustomKeys,
        handleAddGlossaryRow: workForm.handleAddGlossaryRow,
        handleGlossaryChange: workForm.handleGlossaryChange,
        handleDeleteGlossaryRow: workForm.handleDeleteGlossaryRow,
        handleToggleChange: workForm.handleToggleChange,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>, charasToSave = characterSubmit.draftCharas) =>
            workForm.handleSubmit(e, charasToSave, fetchWork.setIsLoading),
    };
}