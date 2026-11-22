// src/app/utils/normalizeTextUtils.ts

// カタカナとかをひらがなに揃える
export function normalizeText(text: string): string {
    return text
        .normalize('NFKC')
        .replace(/[\u30a1-\u30f6]/g, (char) =>
            String.fromCharCode(char.charCodeAt(0) - 0x60)
        )
        .toLowerCase();
}