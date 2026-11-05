// 誕生日

import React from "react";

// 0101を1月1日に変換
export function formatBirthday(val: string) {
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.length === 4) {
        const month = parseInt(cleaned.slice(0, 2), 10);
        const day = parseInt(cleaned.slice(2, 4), 10);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            return `${month}月${day}日`;
        }
    }
    return val;
}
// フォーカス時誕生日の入力値をmmdd形式に変換
export function formatBirthdayInput(
    e: React.FocusEvent<HTMLTextAreaElement>,
    handleChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
) {
    const val = e.target.value;
    const match = val.match(/^(\d{1,2})月(\d{1,2})日$/);
    if (match) {
        const month = match[1].padStart(2, '0');
        const day = match[2].padStart(2, '0');
        const rawValue = `${month}${day}`;
        const syntheticEvent = {
            target: { name: 'birthday', value: rawValue }
        } as React.ChangeEvent<HTMLTextAreaElement>;
        handleChange(syntheticEvent);
    }
}

// 誕生日フォーカス外れ時：「0101」を「1月1日」に変換する
export function formatBirthdayBlur(
    e: React.FocusEvent<HTMLTextAreaElement>,
    handleChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
) {
    const val = e.target.value.trim();
    const formatted = formatBirthday(val);
    if (formatted !== val) {
        const syntheticEvent = {
            target: { name: 'birthday', value: formatted }
        } as React.ChangeEvent<HTMLTextAreaElement>;
        handleChange(syntheticEvent);
    }
};