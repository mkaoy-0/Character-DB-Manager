// src/app/works/hooks/useWorkEdit.ts
'use client';

import { useEffect, useRef, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useFetchWork } from "./useFetchWork";
import { useWorkForm, type CustomSyncBaseline } from "./useWorkForm";
import { useCharacterSubmit } from "./useCharacterSubmit";
import { useImageSessionTracker } from "@/app/hooks/useImageSessionTracker";
import { normalizeCustomKeys } from "@/app/works/config/workFields";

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

    // 編集セッション開始時の基準（キャラID一覧・カスタム項目キー一覧）
    const baselineCharaIdsRef = useRef<string[]>([]);
    const baselineCustomKeysRef = useRef<string[]>([]);
    const isCustomBaselineInitializedRef = useRef<boolean>(false);

    useEffect(() => {
        // workId が切り替わったら基準をリセットして再取得に備える
        isCustomBaselineInitializedRef.current = false;
        baselineCharaIdsRef.current = [];
        baselineCustomKeysRef.current = [];
        imageTracker.resetSession();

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

    // 初期データ取得で initialCharaIds / initialCustomKeys が確定したら基準を登録
    useEffect(() => {
        if (!workId) return;
        if (isCustomBaselineInitializedRef.current) return;
        if (fetchWork.initialCharaIds.length === 0 && fetchWork.initialCustomKeys.length === 0) {
            return;
        }
        baselineCharaIdsRef.current = fetchWork.initialCharaIds.map(String);
        baselineCustomKeysRef.current = normalizeCustomKeys(fetchWork.initialCustomKeys);
        isCustomBaselineInitializedRef.current = true;
    }, [workId, fetchWork.initialCharaIds, fetchWork.initialCustomKeys]);

    // 保存成功時に基準を最新化するコールバック
    const handleCustomBaselineCommitted = useCallback(
        (nextCharaIds: string[], nextCustomKeys: string[]) => {
            baselineCharaIdsRef.current = nextCharaIds.map(String);
            baselineCustomKeysRef.current = normalizeCustomKeys(nextCustomKeys);
            isCustomBaselineInitializedRef.current = true;
        },
        []
    );

    const characterSubmit = useCharacterSubmit({
        initialCharas: fetchWork.charasInWork,
    });

    // ページ側から customSyncBaseline を渡せるようにし、
    // 省略された場合のみ useWorkEdit 側の基準 Ref を使う
    const handleSubmit = useCallback(
        (
            e: React.FormEvent<HTMLFormElement>,
            charasToSave = characterSubmit.draftCharas,
            customSyncBaseline?: CustomSyncBaseline
        ) => {
            const effectiveBaseline: CustomSyncBaseline = {
                initialCharaIds:
                    customSyncBaseline?.initialCharaIds ?? baselineCharaIdsRef.current,
                initialCustomKeys:
                    customSyncBaseline?.initialCustomKeys ?? baselineCustomKeysRef.current,
                onCommitted: (nextCharaIds, nextCustomKeys) => {
                    // 編集フック側の基準 Ref も最新化（連続保存時のズレ防止）
                    handleCustomBaselineCommitted(nextCharaIds, nextCustomKeys);
                    // ページ側から追加の onCommitted が渡されていればそれも呼ぶ
                    customSyncBaseline?.onCommitted?.(nextCharaIds, nextCustomKeys);
                },
            };

            return workForm.handleSubmit(
                e,
                charasToSave,
                fetchWork.setIsLoading,
                effectiveBaseline
            );
        },
        [
            characterSubmit.draftCharas,
            fetchWork.setIsLoading,
            handleCustomBaselineCommitted,
            workForm.handleSubmit,
        ]
    );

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
        handleSubmit,
        imageTracker, // page.tsx 側から同期・破棄を呼べるように公開
        // 編集ページから参照・受け渡しできるよう公開
        initialCharaIds: fetchWork.initialCharaIds,
        initialCustomKeys: fetchWork.initialCustomKeys,
        handleCustomBaselineCommitted,
    };
}
