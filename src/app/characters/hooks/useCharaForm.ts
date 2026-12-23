// src/app/characters/hooks/useCharaForm.ts

'use client';

import React, { useState } from "react";
import {
    CustomItem,
    RelationshipSet,
    GenderCategory,
    CharacterWritePayload,
} from "@/app/types/dataTypes";
import * as characterService from "@/app/services/characterService";
import {
    CHARA_FIELD_CONFIGS,
    CharaFieldKey,
    CharaFormFieldValues,
    HierarchicalEntry,
    createInitialCharaFieldValues,
    formFieldValuesToPayloadFields,
} from "@/app/characters/config/charaFields";
import { useGenderField, GENDER_OPTIONS } from '@/app/characters/hooks/useGenderField';

// handleSubmit の引数に、保存成功時の Storage 一括削除を行うコールバックを追加
type CommitImagesFn = (currentUrls: (string | null | undefined)[]) => Promise<void>;

export function useCharaForm(
    charaId: string | null,
    _initialImageUrls: string[] = [],
    commitImagesOnSaveSuccess?: CommitImagesFn // useImageSessionTracker.commitOnSaveSuccess を渡す想定
) {
    // CHARA_FIELD_CONFIGS に定義した全項目（テキスト・フラグ・区切り文字配列）を1つのStateで管理
    const [fieldValues, setFieldValues] = useState<CharaFormFieldValues>(() =>
        createInitialCharaFieldValues()
    );

    // 配列・JSONB など CHARA_FIELD_CONFIGS 外で管理するState
    const [detailsList, setDetailsList] = useState<HierarchicalEntry[]>([]);
    const [image_urls, setImage_urls] = useState<string[]>([]);
    const [created_at, setCreated_at] = useState<string>();
    const [updated_at, setUpdated_at] = useState<string>();

    const [customFields, setCustomFields] = useState<CustomItem[]>([]);
    const [relationships, setRelationships] = useState<RelationshipSet[]>([
        { targetCharaId: '', charaName: '', imageUrl: '', relationType: [], description: '', thoughts: '' }
    ]);

    // 送信直前に customFields をオブジェクトへ変換
    const customObj = customFields.reduce(
        (acc, item) => {
            if (item.term) {
                acc[item.term] = item.description;
            }
            return acc;
        },
        {} as Record<string, string>
    );

    // 性別ロジックは useGenderField に委譲
    const {
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    } = useGenderField({
        genderValue: fieldValues.gender,
        onGenderValueChange: (nextGender) => {
            setFieldValues((prev) => ({
                ...prev,
                gender: nextGender,
            }));
        },
    });

    // =============================
    // 入力ハンドラ群

    // 通常テキスト（input / textarea）
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!(name in CHARA_FIELD_CONFIGS)) return;
        const key = name as CharaFieldKey;
        setFieldValues((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    // チェックボックス（boolean）
    const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        if (!(name in CHARA_FIELD_CONFIGS)) return;
        const key = name as CharaFieldKey;
        setFieldValues((prev) => ({
            ...prev,
            [key]: checked,
        }));
    };

    // キー指定で直接値を更新する汎用ハンドラ（ColorPicker や区切り配列入力などに利用）
    const handleFieldValueChange = <K extends CharaFieldKey>(
        key: K,
        value: CharaFormFieldValues[K]
    ) => {
        setFieldValues((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    // JSONB: detailsList（階層構造）
    const handleSaveDetailsEntry = (nextEntry: HierarchicalEntry, targetIndex?: number) => {
        setDetailsList((prev) => {
            if (typeof targetIndex === 'number') {
                return prev.map((item, idx) => (idx === targetIndex ? nextEntry : item));
            }
            return [...prev, nextEntry];
        });
    };

    const handleDeleteDetailsEntry = (index: number) => {
        setDetailsList((prev) => prev.filter((_, idx) => idx !== index));
    };

    // JSONB: customFields
    const handleAddCustomField = () => {
        setCustomFields([
            ...customFields,
            { term: '', description: '' }
        ]);
    };

    const handleCustomFieldChange = (index: number, field: 'term' | 'description', value: string) => {
        const updated = [...customFields];
        updated[index][field] = value;
        setCustomFields(updated);
    };

    const handleRemoveCustomField = (index: number) => {
        setCustomFields(customFields.filter((_, i) => i !== index));
    };

    // JSONB: relationships
    const handleAddRelationship = () => {
        setRelationships([
            ...relationships,
            { targetCharaId: '', charaName: '', imageUrl: '', relationType: [], description: '', thoughts: '' }
        ]);
    };

    const handleRelationshipChange = (index: number, field: keyof RelationshipSet, value: any) => {
        const updated = [...relationships];
        updated[index] = {
            ...updated[index],
            [field]: value
        };
        setRelationships(updated);
    };

    const handleRemoveRelationship = (index: number) => {
        setRelationships(relationships.filter((_, i) => i !== index));
    };

    // =============================
    // Submit処理
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        selectedWorkIds: string[],
        setIsLoading: (loading: boolean) => void
    ): Promise<string | undefined> => {
        e.preventDefault();

        // CHARA_FIELD_CONFIGS に基づいて配列化・補完ルールを一括適用
        const convertedFields = formFieldValuesToPayloadFields(fieldValues);

        const payload = {
            ...convertedFields,
            details: detailsList,
            image_urls: image_urls,
            custom_fields: customObj,
            relationships: relationships,
        } as unknown as CharacterWritePayload;

        try {
            setIsLoading(true);

            let targetCharaId = charaId;
            if (targetCharaId) {
                await characterService.updateChara(targetCharaId, payload);
            } else {
                targetCharaId = await characterService.createCharacter(payload);
            }

            if (!targetCharaId) {
                throw new Error("キャラIDが確定できませんでした");
            }

            try {
                await characterService.insertChara_WorkByCharaId(targetCharaId, selectedWorkIds);
            } catch (error) {
                alert("キャラと作品の紐づけ更新エラー");
                throw error;
            }

            const currentImageUrls: (string | null | undefined)[] = [
                ...(Array.isArray(image_urls) ? image_urls : []),
                typeof convertedFields.image_url_fullbody === 'string'
                    ? convertedFields.image_url_fullbody
                    : undefined,
            ];
            if (commitImagesOnSaveSuccess) {
                await commitImagesOnSaveSuccess(currentImageUrls);
            }

            console.log('保存成功!');
            return targetCharaId;
        } catch (error) {
            alert("キャラ保存エラー");
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        fieldValues,
        setFieldValues,
        detailsList,
        setDetailsList,
        image_urls,
        setImage_urls,
        created_at,
        setCreated_at,
        updated_at,
        setUpdated_at,
        customFields,
        setCustomFields,
        relationships,
        setRelationships,
        handleChange,
        handleToggleChange,
        handleFieldValueChange,
        handleSaveDetailsEntry,
        handleDeleteDetailsEntry,
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        handleAddRelationship,
        handleRelationshipChange,
        handleRemoveRelationship,
        handleSubmit,
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    };
}

export type { GenderCategory };
