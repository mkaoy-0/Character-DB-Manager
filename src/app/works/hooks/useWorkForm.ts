// src/app/works/hooks/useWorkForm.ts

'use client';

import React, { useState } from "react";
import * as workService from "@/app/services/workService";
import { GlossaryItem } from "@/app/types/dataTypes";
import {
    WORK_FIELD_CONFIGS,
    WorkFieldKey,
    WorkFormFieldValues,
    createInitialWorkFieldValues,
    workFormFieldValuesToPayloadFields,
} from "@/app/works/config/workFields";
import { deleteImagesFromSupabase, getRemovedImageUrls } from '@/app/hooks/useImageUpload';

export function useWorkForm(workId: string | null, initialImageUrls: string[] = []) {
    // WORK_FIELD_CONFIGS に定義した全項目を1つのStateで管理
    const [fieldValues, setFieldValues] = useState<WorkFormFieldValues>(() =>
        createInitialWorkFieldValues()
    );

    // 配列・JSONB など WORK_FIELD_CONFIGS 外で管理するState
    const [image_urls, setImage_urls] = useState<string[]>([]);
    const [created_at, setCreated_at] = useState<string>();
    const [updated_at, setUpdated_at] = useState<string>();
    const [glossaryList, setGlossaryList] = useState<GlossaryItem[]>([]);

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
    // JSONB (glossary - 親・子入れ子)
    const handleAddGlossaryRow = () => {
        setGlossaryList((prev) => [
            { term: '', description: '', children: [] },
            ...prev,
        ]);
    };

    const handleSaveGlossaryEntry = (
        nextEntry: GlossaryItem,
        targetIndex?: number
    ) => {
        setGlossaryList((prev) => {
            if (targetIndex === undefined) {
                return [nextEntry, ...prev];
            }
            return prev.map((item, idx) => (idx === targetIndex ? nextEntry : item));
        });
    };

    const handleGlossaryChange = (
        index: number,
        field: 'term' | 'description',
        value: string
    ) => {
        setGlossaryList((prev) =>
            prev.map((item, idx) =>
                idx === index ? { ...item, [field]: value } : item
            )
        );
    };

    const handleDeleteGlossaryRow = (index: number) => {
        setGlossaryList((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleAddGlossaryChild = (parentIndex: number) => {
        setGlossaryList((prev) =>
            prev.map((item, idx) =>
                idx === parentIndex
                    ? {
                        ...item,
                        children: [...item.children, { term: '', description: '' }],
                    }
                    : item
            )
        );
    };

    const handleGlossaryChildChange = (
        parentIndex: number,
        childIndex: number,
        field: 'term' | 'description',
        value: string
    ) => {
        setGlossaryList((prev) =>
            prev.map((item, idx) =>
                idx === parentIndex
                    ? {
                        ...item,
                        children: item.children.map((child, cIdx) =>
                            cIdx === childIndex ? { ...child, [field]: value } : child
                        ),
                    }
                    : item
            )
        );
    };

    const handleDeleteGlossaryChild = (parentIndex: number, childIndex: number) => {
        setGlossaryList((prev) =>
            prev.map((item, idx) =>
                idx === parentIndex
                    ? {
                        ...item,
                        children: item.children.filter((_, cIdx) => cIdx !== childIndex),
                    }
                    : item
            )
        );
    };

    // =============================
    // Submit処理
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        charasInWork: any[],
        setIsLoading: (loading: boolean) => void
    ): Promise<string | undefined> => {
        e.preventDefault();

        const convertedFields = workFormFieldValuesToPayloadFields(fieldValues);
        const custom_keysArray = Array.isArray(convertedFields.default_custom_keys)
            ? convertedFields.default_custom_keys
            : [];

        const payload = {
            ...convertedFields,
            image_urls: image_urls,
            glossary: glossaryList,
        } as any;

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

            // 新規キャラをDB作成してID確定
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
                        };
                    }
                    return chara;
                })
            );

            // IDを持つキャラのカスタム項目を更新（追加のみ）
            for (const chara of resolvedCharas) {
                if (!chara.id) continue;
                const currentFields: Record<string, string> = chara.custom_fields || {};
                try {
                    await workService.updateCharaCustomFieldByWorkPage(
                        chara.id,
                        currentFields,
                        custom_keysArray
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

            const currentImageUrls: string[] = [
                ...(Array.isArray(image_urls) ? image_urls : []),
                ...(typeof convertedFields.logo === 'string' && convertedFields.logo.length > 0
                    ? [convertedFields.logo]
                    : []),
            ];

            const removedUrls = getRemovedImageUrls(initialImageUrls, currentImageUrls);
            if (removedUrls.length > 0) {
                try {
                    await deleteImagesFromSupabase(removedUrls);
                    console.log("不要画像のストレージ削除完了:", removedUrls);
                } catch (storageError) {
                    console.error("不要画像のストレージ削除に失敗しました:", storageError);
                }
            }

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
        glossaryList,
        setGlossaryList,
        created_at,
        setCreated_at,
        updated_at,
        setUpdated_at,
        handleChange,
        handleToggleChange,
        handleFieldValueChange,
        handleAddGlossaryRow,
        handleSaveGlossaryEntry,
        handleGlossaryChange,
        handleDeleteGlossaryRow,
        handleAddGlossaryChild,
        handleGlossaryChildChange,
        handleDeleteGlossaryChild,
        handleSubmit,
    };
}