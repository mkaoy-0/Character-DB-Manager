// src/app/characters/components/sortUtils.ts
import { Character } from "@/app/types/dataTypes";
import { extractNumber } from "../utils/ageUtils";

export type SortField =
    | "name"
    | "real_name"
    | "age"
    | "real_age"
    | "apparent_age"
    | "death_age"
    | "height"
    | "birthday"
    | "created_at"
    | "updated_at"
    | "random";

export type SortOrder = "asc" | "desc";

/**
 * キャラクターのソートを実行する関数
 */
export function sortCharacters(
    charas: Character[],
    field: SortField,
    order: SortOrder,
    randomKey: number // ランダム再シャッフル用のトリガーキー
): Character[] {
    // ランダムの場合（キーが変更されるたびにシャッフルを実行）
    if (field === "random") {
        const shuffled = [...charas];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    const multiplier = order === "asc" ? 1 : -1;

    return [...charas].sort((a, b) => {
        // 1. 名前・本名のソート（kana / real_name_kana があれば優先、空欄・記号始まりは最後尾）
        if (field === "name" || field === "real_name") {
            const valA = field === "name"
                ? (a.kana || a.name || "")
                : (a.real_name_kana || a.real_name || "");
            const valB = field === "name"
                ? (b.kana || b.name || "")
                : (b.real_name_kana || b.real_name || "");

            const isTailA = isSymbolOrEmpty(valA);
            const isTailB = isSymbolOrEmpty(valB);

            if (isTailA && !isTailB) return 1;
            if (!isTailA && isTailB) return -1;
            if (isTailA && isTailB) {
                // 最後尾グループ同士は空欄をさらに後ろにし、記号同士は文字コード順で安定させる
                if (valA.trim() === "" && valB.trim() !== "") return 1;
                if (valB.trim() === "" && valA.trim() !== "") return -1;
                return valA.localeCompare(valB, "ja");
            }

            return valA.localeCompare(valB, "ja") * multiplier;
        }

        // 2. 年齢・実年齢・見た目年齢・享年のソート（数値化・空欄/数値なし/0は昇順・降順問わず最後尾）
        if (
            field === "age" ||
            field === "real_age" ||
            field === "apparent_age" ||
            field === "death_age"
        ) {
            // 対象フィールドに応じた生値を取得
            const rawA =
                field === "age" ? a.age :
                    field === "real_age" ? a.real_age :
                        field === "apparent_age" ? a.apparent_age :
                            a.death_age;

            const rawB =
                field === "age" ? b.age :
                    field === "real_age" ? b.real_age :
                        field === "apparent_age" ? b.apparent_age :
                            b.death_age;

            // 文字列から数値を抽出（空欄や数値が含まれない文字列は null）
            const numA = extractNumber(rawA);
            const numB = extractNumber(rawB);

            // 有効な数値（null 以外かつ 0 以外）かどうかを判定
            const isValidA = numA !== null;
            const isValidB = numB !== null;

            // 片方だけ無効なら、無効側を必ず最後尾（+1 / -1）へ送る
            if (!isValidA && isValidB) return 1;
            if (isValidA && !isValidB) return -1;
            // 両方無効なら順序を維持
            if (!isValidA && !isValidB) return 0;

            // 両方有効なら数値比較（multiplier で昇順/降順を切り替え）
            return (numA! - numB!) * multiplier;
        }

        // 3. 身長のソート（数値化・未入力や0は最後尾）
        if (field === "height") {
            const numA = typeof a.height === 'number' ? a.height : extractNumber(a.height ?? undefined);
            const numB = typeof b.height === 'number' ? b.height : extractNumber(b.height ?? undefined);

            const isValidA = numA !== null && numA !== 0;
            const isValidB = numB !== null && numB !== 0;

            if (!isValidA && isValidB) return 1;
            if (isValidA && !isValidB) return -1;
            if (!isValidA && !isValidB) return 0;

            return (numA! - numB!) * multiplier;
        }

        // 4. 誕生日のソート（MMDD形式を数値変換・空欄は最後尾）
        if (field === "birthday") {
            const getMonthDayNum = (bd?: string | null) => {
                if (!bd || bd.length < 2) return null;
                const parsed = parseInt(bd, 10);
                return isNaN(parsed) || parsed === 0 ? null : parsed;
            };

            const numA = getMonthDayNum(a.birthday);
            const numB = getMonthDayNum(b.birthday);

            const isValidA = numA !== null;
            const isValidB = numB !== null;

            if (!isValidA && isValidB) return 1;
            if (isValidA && !isValidB) return -1;
            if (!isValidA && !isValidB) return 0;

            return (numA! - numB!) * multiplier;
        }

        // 5. 作成日時・更新日時のソート（ISO文字列比較・空欄は最後尾）
        if (field === "created_at" || field === "updated_at") {
            const timeA = field === "created_at" ? a.created_at : a.updated_at;
            const timeB = field === "created_at" ? b.created_at : b.updated_at;

            if (!timeA && timeB) return 1;
            if (timeA && !timeB) return -1;
            if (!timeA && !timeB) return 0;

            const dateA = new Date(timeA!).getTime();
            const dateB = new Date(timeB!).getTime();

            return (dateA - dateB) * multiplier;
        }

        return 0;
    });
}

/**
 * 空欄、または記号始まり（日本語・英数字以外で始まる）の文字列かどうか判定する
 */
function isSymbolOrEmpty(val: string): boolean {
    const trimmed = val.trim();
    if (!trimmed) return true;
    // 先頭がひらがな・カタカナ・漢字・英数字でなければ記号始まりとみなす
    return !/^[ぁ-んァ-ヶー一-龠々a-zA-Z0-9０-９ａ-ｚＡ-Ｚ]/.test(trimmed);
}