// src/app/characters/hooks/useGenderField.ts

'use client';

import React, { useState, useEffect, useRef } from "react";
import { GenderCategory } from "@/app/types/dataTypes";

// 性別選択ボタンの選択肢（未選択を表す '' は除外）
export const GENDER_OPTIONS: Exclude<GenderCategory, ''>[] = ['男', '女', '不明', 'その他'];

/**
 * 保存済みの gender 文字列を「カテゴリ」と「補足テキスト」に分解する。
 * 既存データとの互換性を保つため、従来のパース規則をそのまま維持している。
 */
export function parseGenderValue(genderValue: string): {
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
        // 「不明（...）」形式なら括弧内を補足として取り出す
        const match = genderValue.match(/^不明（([\s\S]*)）$/);
        if (match) {
            return { category: '不明', detail: match[1] };
        }
        // 括弧なしの「不明〜」形式へのフォールバック
        return { category: '不明', detail: genderValue.slice(2) };
    }
    if (genderValue === 'その他') {
        return { category: 'その他', detail: '' };
    }
    // 「その他」以外の自由記述文字列は、カテゴリを「その他」として扱う
    return { category: 'その他', detail: genderValue };
}

/**
 * カテゴリと補足テキストから、DB保存用の gender 文字列を組み立てる。
 */
export function buildGenderValue(category: GenderCategory, detail: string): string {
    if (category === '') {
        return '';
    }
    if (category === '男' || category === '女') {
        return category;
    }
    if (category === 'その他') {
        // 補足があればそのまま保存、なければ 'その他'
        return detail !== '' ? detail : 'その他';
    }
    // 不明は補足があれば「不明（...）」形式で保存
    return detail !== '' ? `不明（${detail}）` : '不明';
}

interface UseGenderFieldParams {
    genderValue: string; // fieldValues.gender（初期読込・リセット等を含む外部の現在値）
    onGenderValueChange: (nextGender: string) => void; // fieldValues.gender を更新するコールバック
}

/**
 * 性別の「カテゴリ」「補足詳細」Stateと、外部の gender 文字列との双方向同期を管理するフック。
 */
export function useGenderField({
    genderValue,
    onGenderValueChange,
}: UseGenderFieldParams) {
    const [genderCategory, setGenderCategory] = useState<GenderCategory>('');
    const [genderDetail, setGenderDetail] = useState<string>('');

    // フック内操作で genderValue を更新した直後の useEffect 再パースを1回スキップするフラグ
    // （入力中の意図しない detail 上書きを防ぐ）
    const isInternalGenderUpdateRef = useRef<boolean>(false);

    // 外部（DB読込やフォーム初期化など）から genderValue が変わったときだけ同期
    useEffect(() => {
        if (isInternalGenderUpdateRef.current) {
            isInternalGenderUpdateRef.current = false;
            return;
        }
        const parsed = parseGenderValue(genderValue);
        setGenderCategory(parsed.category);
        setGenderDetail(parsed.detail);
    }, [genderValue]);

    // カテゴリ選択：同じボタンを再クリックしたら選択解除（''）
    const handleGenderSelect = (option: Exclude<GenderCategory, ''>) => {
        isInternalGenderUpdateRef.current = true;
        if (genderCategory === option) {
            setGenderCategory('');
            onGenderValueChange('');
            return;
        }
        setGenderCategory(option);
        const nextGender = buildGenderValue(option, genderDetail);
        onGenderValueChange(nextGender);
    };

    // 補足テキスト変更：「その他」「不明」のときだけ保存値へ反映（元挙動を維持）
    const handleGenderDetailChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const nextDetail = e.target.value;
        setGenderDetail(nextDetail);
        if (genderCategory === 'その他' || genderCategory === '不明') {
            isInternalGenderUpdateRef.current = true;
            const nextGender = buildGenderValue(genderCategory, nextDetail);
            onGenderValueChange(nextGender);
        }
    };

    return {
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    };
}
