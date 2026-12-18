// src/app/types/colorMap.ts
import { BASE_COLOR } from '@/app/components/StyleDesign';

export const COLOR_MAP: Record<string, string> = {
    '赤': '#d74d4d',
    'オレンジ': '#ff8c00',
    '黄・金': '#ffd700',
    '黄緑': '#a5ce52',
    '緑': '#2e8b57',
    '水色': '#62c1e0',
    '青': '#3e5fc4',
    '紫': '#8b47cb',
    'ピンク': '#f07ab7', 
    '茶色': '#8b4513',
    '白': '#f0f3f7', 
    '黒': '#333333',
    '灰・銀': '#686868',
    'その他': '#ffffff',
};

const BG_COLOR_MAP: Record<string, string> = {
    '赤': '#cb7f7f',
    'オレンジ': '#e8ac62',
    '黄・金': '#e9d676',
    '黄緑': '#c0dc88',
    '緑': '#699b7f',
    '水色': '#97cbda',
    '青': '#8c99be',
    '紫': '#a98fc2',
    'ピンク': '#e0a5c3', 
    '茶色': '#a3836b',
    '白': '#e4eaf2', 
    '黒': '#7a7a7d',
    '灰・銀': '#afafaf',
    'その他': '#ffffff',
};

// 色分類に応じた背景色
export const currentBgThemeColor = (category: string) => 
    (category && BG_COLOR_MAP[category]) 
    ? BG_COLOR_MAP[category] 
    : '#ffffff';

// 色分類がその他のときはデフォルト色にする
export const currentActionThemeColor = (category?: string) => {
    if (!category || category === 'その他') {
        return BASE_COLOR.bgColor;
    }
    return BG_COLOR_MAP[category] ?? BASE_COLOR.bgColor;
};