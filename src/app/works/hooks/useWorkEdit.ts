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

    // フォーム関連
    const workForm = useWorkForm(workId);

    // データ取得関連
    const fetchWork = useFetchWork(workId);

    // 編集対象の作品を表示 (useEffectをここで一括管理)
    useEffect(() => {
        fetchWork.fetchWorkData(
            workForm.setFormData,
            workForm.setDefault_custom_keys,
            workForm.setImage_urls,
            workForm.setGlossaryList
        );
    }, [workId]);

    // キャラ追加関連
    const characterSubmit = useCharacterSubmit({
        workId,
        custom_keysArray: workForm.custom_keysArray,
        onSuccess: () => fetchWork.fetchWorkData(
            workForm.setFormData,
            workForm.setDefault_custom_keys,
            workForm.setImage_urls,
            workForm.setGlossaryList
        ),
    });

    console.log("workId:", workId);

    return {
        workId,
        formData: workForm.formData,
        default_custom_keys: workForm.default_custom_keys,
        glossaryList: workForm.glossaryList,
        image_urls: workForm.image_urls,
        setImage_urls: workForm.setImage_urls,
        charasInWork: fetchWork.charasInWork,
        allCharasIdName: fetchWork.allCharasIdName,
        isLoading: fetchWork.isLoading,
        newCharaName: characterSubmit.newCharaName,
        setNewCharaName: characterSubmit.setNewCharaName,
        handleChange: workForm.handleChange,
        handleChangeCustomKeys: workForm.handleChangeCustomKeys,
        handleAddGlossaryRow: workForm.handleAddGlossaryRow,
        handleGlossaryChange: workForm.handleGlossaryChange,
        handleSubmit: (e: React.FormEvent<HTMLFormElement>) => workForm.handleSubmit(e, fetchWork.charasInWork, fetchWork.setIsLoading),
        handleCharacterSubmit: characterSubmit.handleCharacterSubmit,
        handleSelectExistingCharacter: characterSubmit.handleSelectExistingCharacter,
    };
}