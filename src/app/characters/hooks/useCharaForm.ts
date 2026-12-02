// src/app/characters/hooks/useCharaForm.ts

'use client';

import React, { useState, useEffect, useRef } from "react";
import { CustomItem, RelationshipSet, GenderCategory } from "@/app/types/dataTypes";
import * as characterService from "@/app/services/characterService";
import {
    CHARA_FIELD_CONFIGS,
    CharaFieldKey,
    CharaFormFieldValues,
    createInitialCharaFieldValues,
    formFieldValuesToPayloadFields,
} from "@/app/characters/config/charaFields";

const GENDER_OPTIONS: Exclude<GenderCategory, ''>[] = ['男', '女', '不明', 'その他'];

function parseGenderValue(genderValue: string): {
    category: GenderCategory;
    detail: string;
} {
    if (!genderValue) {
        return { category: '', detail: '' };
    }
    if (genderValue === '男') {
        return { category: '男', detail: '' };
    }
    if (genderValue === '女') {
        return { category: '女', detail: '' };
    }
    if (genderValue.startsWith('不明')) {
        if (genderValue === '不明') {
            return { category: '不明', detail: '' };
        }
        const match = genderValue.match(/^不明（([\s\S]*)）$/);
        if (match) {
            return { category: '不明', detail: match[1] };
        }
        return { category: '不明', detail: genderValue.slice(2) };
    }
    if (genderValue === 'その他') {
        return { category: 'その他', detail: '' };
    }
    return { category: 'その他', detail: genderValue };
}

function buildGenderValue(category: GenderCategory, detail: string): string {
    if (category === '') {
        return '';
    }
    if (category === '男' || category === '女') {
        return category;
    }
    if (category === 'その他') {
        return detail !== '' ? detail : 'その他';
    }
    return detail !== '' ? `不明（${detail}）` : '不明';
}

export function useCharaForm(charaId: string | null) {
    // CHARA_FIELD_CONFIGS に定義した全項目（テキスト・フラグ・数値・区切り文字配列・theme_color）を1つのStateで管理
    const [fieldValues, setFieldValues] = useState<CharaFormFieldValues>(() =>
        createInitialCharaFieldValues()
    );

    // 配列・JSONB など CHARA_FIELD_CONFIGS 外で管理するState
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

    // 性別（カテゴリ + 詳細テキストの双方向同期）
    const [genderCategory, setGenderCategory] = useState<GenderCategory>('');
    const [genderDetail, setGenderDetail] = useState<string>('');
    const isInternalGenderUpdateRef = useRef<boolean>(false);

    useEffect(() => {
        if (isInternalGenderUpdateRef.current) {
            isInternalGenderUpdateRef.current = false;
            return;
        }
        const parsed = parseGenderValue(fieldValues.gender);
        setGenderCategory(parsed.category);
        setGenderDetail(parsed.detail);
    }, [fieldValues.gender]);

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

    // 区切り文字配列（likes / dislikes / skills / sample_voices）
    const handleArrayChange = (
        field: 'likes' | 'dislikes' | 'skills' | 'sample_voices',
        value: string
    ) => {
        setFieldValues((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // キー指定で直接値を更新するヘルパー（ColorPicker の onColorChange などに利用可能）
    const handleFieldValueChange = <K extends CharaFieldKey>(
        key: K,
        value: CharaFormFieldValues[K]
    ) => {
        setFieldValues((prev) => ({
            ...prev,
            [key]: value,
        }));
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

    // 性別
    const handleGenderSelect = (option: Exclude<GenderCategory, ''>) => {
        isInternalGenderUpdateRef.current = true;
        if (genderCategory === option) {
            setGenderCategory('');
            setFieldValues((prev) => ({
                ...prev,
                gender: '',
            }));
            return;
        }
        setGenderCategory(option);
        const nextGender = buildGenderValue(option, genderDetail);
        setFieldValues((prev) => ({
            ...prev,
            gender: nextGender,
        }));
    };

    const handleGenderDetailChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const nextDetail = e.target.value;
        setGenderDetail(nextDetail);
        if (genderCategory === 'その他' || genderCategory === '不明') {
            isInternalGenderUpdateRef.current = true;
            const nextGender = buildGenderValue(genderCategory, nextDetail);
            setFieldValues((prev) => ({
                ...prev,
                gender: nextGender,
            }));
        }
    };

    // =============================
    // Submit処理
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        selectedWorkIds: string[],
        setIsLoading: Function
    ): Promise<string | undefined> => {
        e.preventDefault();

        // CHARA_FIELD_CONFIGS に基づいて型変換・配列化・補完ルールを一括適用
        const convertedFields = formFieldValuesToPayloadFields(fieldValues);

        const payload = {
            ...convertedFields,
            image_urls: image_urls,
            custom_fields: customObj,
            relationships: relationships,
        } as any;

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
        // 統合されたフォーム値（従来 formData で参照していた項目＋theme_color・配列系もここに入る）
        fieldValues,
        setFieldValues,
        // 既存ページとの互換性を保つためのエイリアス（段階移行用）
        formData: fieldValues,
        theme_color: fieldValues.theme_color,
        likes: fieldValues.likes,
        dislikes: fieldValues.dislikes,
        skills: fieldValues.skills,
        sample_voices: fieldValues.sample_voices,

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
        handleArrayChange,
        handleFieldValueChange,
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