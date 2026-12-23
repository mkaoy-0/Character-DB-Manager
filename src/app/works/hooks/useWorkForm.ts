// src/app/works/hooks/useWorkForm.ts
'use client';

import React, { useState } from "react";
import * as workService from "@/app/services/workService";
import { HierarchicalEntry } from "@/app/types/dataTypes";
import {
    WORK_FIELD_CONFIGS,
    WorkFieldKey,
    WorkFormFieldValues,
    WorkHierarchicalFields,
    computeAddedCustomKeys,
    createInitialWorkFieldValues,
    normalizeCustomKeys,
    workFormFieldValuesToPayloadFields,
} from "@/app/works/config/workFields";

// handleSubmit の引数に、保存成功時の Storage 一括削除を行うコールバックを追加
type CommitImagesFn = (currentUrls: (string | null | undefined)[]) => Promise<void>;

// カスタム項目同期の基準情報（編集開始時のキャラID一覧・キー一覧と、保存成功後の基準更新コールバック）
export interface CustomSyncBaseline {
    initialCharaIds: string[];
    initialCustomKeys: string[];
    onCommitted?: (nextCharaIds: string[], nextCustomKeys: string[]) => void;
}

export function useWorkForm(
    workId: string | null,
    _initialImageUrls: string[] = [],
    commitImagesOnSaveSuccess?: CommitImagesFn // useImageSessionTracker.commitOnSaveSuccess を渡す想定
) {
    // WORK_FIELD_CONFIGS に定義した全項目を1つのStateで管理
    const [fieldValues, setFieldValues] = useState<WorkFormFieldValues>(() =>
        createInitialWorkFieldValues()
    );

    // 配列・JSONB など WORK_FIELD_CONFIGS 外で管理するState
    const [image_urls, setImage_urls] = useState<string[]>([]);
    const [created_at, setCreated_at] = useState<string>();
    const [updated_at, setUpdated_at] = useState<string>();
    const [hierarchical, setHierarchical] = useState<WorkHierarchicalFields>({
        glossary: [],
        details: [],
    });

    // =============================
    // 入力ハンドラ群

    // 通常テキスト（input / textarea）
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!(name in WORK_FIELD_CONFIGS)) return;
        const key = name as WorkFieldKey;
        setFieldValues((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    // チェックボックス（boolean）
    const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        if (!(name in WORK_FIELD_CONFIGS)) return;
        const key = name as WorkFieldKey;
        setFieldValues((prev) => ({
            ...prev,
            [key]: checked,
        }));
    };

    // キー指定で直接値を更新する汎用ハンドラ
    const handleFieldValueChange = <K extends WorkFieldKey>(
        key: K,
        value: WorkFormFieldValues[K]
    ) => {
        setFieldValues((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    // =============================
    // JSONB (hierarchical: glossary / details)
    const handleSaveHierarchicalEntry = (
        section: keyof WorkHierarchicalFields,
        nextEntry: HierarchicalEntry,
        targetIndex?: number
    ) => {
        setHierarchical((prev) => {
            const list = prev[section];
            if (typeof targetIndex === 'number') {
                return {
                    ...prev,
                    [section]: list.map((item, idx) => (idx === targetIndex ? nextEntry : item)),
                };
            }
            return {
                ...prev,
                [section]: [nextEntry, ...list],
            };
        });
    };

    const handleDeleteHierarchicalEntry = (
        section: keyof WorkHierarchicalFields,
        index: number
    ) => {
        setHierarchical((prev) => ({
            ...prev,
            [section]: prev[section].filter((_, idx) => idx !== index),
        }));
    };

    // =============================
    // Submit処理
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        charasInWork: any[],
        setIsLoading: (loading: boolean) => void,
        customSyncBaseline?: CustomSyncBaseline
    ): Promise<string | undefined> => {
        e.preventDefault();

        const convertedFields = workFormFieldValuesToPayloadFields(fieldValues);
        const custom_keysArray = normalizeCustomKeys(
            Array.isArray(convertedFields.default_custom_keys)
                ? convertedFields.default_custom_keys
                : []
        );

        const payload = {
            ...convertedFields,
            default_custom_keys: custom_keysArray,
            image_urls: image_urls,
            glossary: hierarchical.glossary,
            details: hierarchical.details,
        } as any;

        // 編集開始時との差分キー（今回追加されたキーのみ）
        const baselineCharaIdSet = new Set(
            (customSyncBaseline?.initialCharaIds ?? []).map((id) => String(id))
        );
        const addedCustomKeys = computeAddedCustomKeys(
            customSyncBaseline?.initialCustomKeys ?? [],
            custom_keysArray
        );

        try {
            setIsLoading(true);

            let targetWorkId = workId;
            if (targetWorkId) {
                await workService.updateWork(targetWorkId, payload);
            } else {
                targetWorkId = await workService.createWork(payload);
            }

            if (!targetWorkId) {
                throw new Error("作品IDが確定できませんでした");
            }

            // 新規キャラをDB作成してID確定（作成時に custom_keysArray 全体を初期投入済み）
            const resolvedCharas = await Promise.all(
                (charasInWork || []).map(async (chara: any) => {
                    if (!chara.id && chara.createPage) {
                        const created = await workService.createNewCharaFromWorkPage(
                            chara.name,
                            custom_keysArray
                        );
                        return {
                            ...chara,
                            id: created.id,
                            custom_fields: chara.custom_fields ?? {},
                            isNewlyCreated: true, // 二重更新防止フラグ
                        };
                    }
                    return {
                        ...chara,
                        isNewlyCreated: false,
                    };
                })
            );

            // IDを持つキャラのカスタム項目を補完
            // - 新規作成キャラ：createNewCharaFromWorkPage で初期投入済みなのでスキップ
            // - 既存紐づけキャラ：編集開始時からの追加差分（addedCustomKeys）のみ補完
            // - 新規紐づけキャラ：custom_keysArray 全体を補完
            for (const chara of resolvedCharas) {
                if (!chara.id) continue;
                if (chara.isNewlyCreated) continue;

                const isExistingLinked = baselineCharaIdSet.has(String(chara.id));
                const keysToApply = isExistingLinked ? addedCustomKeys : custom_keysArray;

                if (keysToApply.length === 0) continue;

                const currentFields: Record<string, string> = chara.custom_fields || {};
                try {
                    await workService.updateCharaCustomFieldByWorkPage(
                        chara.id,
                        currentFields,
                        keysToApply
                    );
                } catch (error) {
                    alert("キャラのカスタム項目更新エラー");
                }
            }

            // 中間テーブルを一度全削除してから、IDを持つキャラを再登録
            if (workId) {
                await workService.deleteChara_WorksByWorkId(targetWorkId);
            }
            for (const chara of resolvedCharas) {
                if (!chara.id) continue;
                await workService.insertChara_WorkByworkId(targetWorkId, chara.id);
            }

            const currentImageUrls: (string | null | undefined)[] = [
                ...(Array.isArray(image_urls) ? image_urls : []),
                typeof convertedFields.logo === 'string'
                    ? convertedFields.logo
                    : undefined,
            ];
            if (commitImagesOnSaveSuccess) {
                await commitImagesOnSaveSuccess(currentImageUrls);
            }

            // 保存成功後に基準スナップショットを最新化（同画面での連続保存対策）
            const savedCharaIds = resolvedCharas
                .map((c: any) => c?.id)
                .filter((id: any) => id != null)
                .map((id: any) => String(id));
            customSyncBaseline?.onCommitted?.(savedCharaIds, custom_keysArray);

            console.log("作品情報・キャラ紐づけの一括保存完了！");
            return targetWorkId;
        } catch (error) {
            alert("作品情報の保存エラー");
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        fieldValues,
        setFieldValues,
        image_urls,
        setImage_urls,
        hierarchical,
        setHierarchical,
        glossaryList: hierarchical.glossary,
        detailsList: hierarchical.details,
        created_at,
        setCreated_at,
        updated_at,
        setUpdated_at,
        handleChange,
        handleToggleChange,
        handleFieldValueChange,
        handleSaveHierarchicalEntry,
        handleDeleteHierarchicalEntry,
        handleSubmit,
    };
}
