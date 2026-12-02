// src/app/characters/config/charaFields.ts

export type FieldKind = "text" | "boolean" | "number" | "delimitedList";

/**
 * 補完ルールの識別子（条件分岐の詳細は applyFallbackRule に集約）
 */
export type FallbackRuleKey =
    | "fromName"
    | "fromAge"
    | "fromRealNameOrKana";

export interface TextFieldConfig {
    kind: "text";
    defaultValue: string;
    fallbackRule?: FallbackRuleKey;
}

export interface BooleanFieldConfig {
    kind: "boolean";
    defaultValue: boolean;
}

export interface NumberFieldConfig {
    kind: "number";
    /** フォーム入力中は空文字を許容するため string で保持 */
    defaultValue: string;
}

export interface DelimitedListFieldConfig {
    kind: "delimitedList";
    /** フォーム入力中は区切り文字つなぎの string で保持 */
    defaultValue: string;
    delimiter: string;
}

export type FieldConfig =
    | TextFieldConfig
    | BooleanFieldConfig
    | NumberFieldConfig
    | DelimitedListFieldConfig;

/**
 * 通常のフォーム項目定義
 * カラム追加時はここに1エントリ追加する（必要なら dataTypes.ts も同期）
 */
export const CHARA_FIELD_CONFIGS = {
    name: { kind: "text", defaultValue: "" },
    kana: { kind: "text", defaultValue: "", fallbackRule: "fromName" },
    real_name: { kind: "text", defaultValue: "", fallbackRule: "fromName" },
    real_name_kana: {
        kind: "text",
        defaultValue: "",
        fallbackRule: "fromRealNameOrKana",
    },
    gender: { kind: "text", defaultValue: "" },
    age: { kind: "text", defaultValue: "" },
    real_age: { kind: "text", defaultValue: "", fallbackRule: "fromAge" },
    birthday: { kind: "text", defaultValue: "" },
    height: { kind: "number", defaultValue: "" },
    first_person: { kind: "text", defaultValue: "" },
    second_person: { kind: "text", defaultValue: "" },
    introduction: { kind: "text", defaultValue: "" },
    details: { kind: "text", defaultValue: "" },
    theme_color: { kind: "text", defaultValue: "" },
    theme_category: { kind: "text", defaultValue: "" },
    image_url_fullbody: { kind: "text", defaultValue: "" },

    show_details: { kind: "boolean", defaultValue: false },
    show_introductions: { kind: "boolean", defaultValue: true },
    show_sample_voices: { kind: "boolean", defaultValue: true },

    likes: { kind: "delimitedList", defaultValue: "", delimiter: "、" },
    dislikes: { kind: "delimitedList", defaultValue: "", delimiter: "、" },
    skills: { kind: "delimitedList", defaultValue: "", delimiter: "、" },
    sample_voices: { kind: "delimitedList", defaultValue: "", delimiter: "\n" },
} as const satisfies Record<string, FieldConfig>;

export type CharaFieldKey = keyof typeof CHARA_FIELD_CONFIGS;

/**
 * フォーム内部で保持する値の型
 * （number / delimitedList も入力途中を扱いやすいよう string）
 */
export type CharaFormFieldValues = {
  [K in CharaFieldKey]: (typeof CHARA_FIELD_CONFIGS)[K]["defaultValue"] extends boolean
    ? boolean
    : string;
};

const isEmptyText = (val: unknown): boolean => val === "" || val == null;

/**
 * 補完ルールの実体（条件分岐はここに閉じ込める）
 */
export function applyFallbackRule(
    rule: FallbackRuleKey | undefined,
    currentValue: string,
    values: CharaFormFieldValues
): string {
    if (!rule || !isEmptyText(currentValue)) {
        return currentValue;
    }

    switch (rule) {
        case "fromName":
            // kana / real_name 用。空ならnameを返す
            return values.name;

        case "fromAge":
            // real_age 用。空なら age を返す
            return values.age;

        case "fromRealNameOrKana": {
            // real_name_kana 用。real_name が空でなく、かつ name と違う値なら real_name を返す
            const hasDistinctRealName = !isEmptyText(values.real_name) && values.real_name !== values.name;
            if (hasDistinctRealName) {
                return values.real_name;
            }
            // そうでなければ kana が空でなければ kana を返す
            if (!isEmptyText(values.kana)) {
                return values.kana;
            }
            // どちらも空なら name を返す
            return values.name;
        }

        default:
            // ルールがないときとかは currentValue をそのまま返す
            return currentValue;
    }
}

/**
 * 初期値オブジェクトを生成する
 */
export function createInitialCharaFieldValues(): CharaFormFieldValues {
    const result = {} as CharaFormFieldValues;
    (Object.keys(CHARA_FIELD_CONFIGS) as CharaFieldKey[]).forEach((key) => {
        // 各項目の defaultValue を初期値としてセット
        (result[key] as CharaFormFieldValues[CharaFieldKey]) = CHARA_FIELD_CONFIGS[key].defaultValue;
    });
    return result;
}

/**
 * DBから取得したレコードをフォーム入力用の値に変換する
 */
export function dbDataToFormFieldValues(
    data: Record<string, unknown>
): CharaFormFieldValues {
    const result = {} as CharaFormFieldValues;

    (Object.keys(CHARA_FIELD_CONFIGS) as CharaFieldKey[]).forEach((key) => {
        const config: FieldConfig = CHARA_FIELD_CONFIGS[key];
        const raw = data[key]; // DBからきた生の値

        if (config.kind === "boolean") {
            (result[key] as boolean) = typeof raw === "boolean" ? raw : config.defaultValue;
            return;
        }

        if (config.kind === "number") {
            (result[key] as string) = raw === "" || raw == null ? "" : String(raw);
            return;
        }

        if (config.kind === "delimitedList") {
            // 区切り文字配列項目：配列なら区切り文字（'、' や '\n'）で1本の文字列に結合、違えば初期値
            (result[key] as string) = Array.isArray(raw)
                ? raw.map((v) => String(v)).join(config.delimiter)
                : config.defaultValue;
            return;
        }

        // kind === "text"
        (result[key] as string) = raw === "" || raw == null ? config.defaultValue : String(raw);
    });

    return result;
}

/**
 * フォーム入力値を送信ペイロード用の変換済みマップへ組み立てる
 */
export function formFieldValuesToPayloadFields(
    values: CharaFormFieldValues
): Record<string, string | boolean | number | null | string[]> {
    const output: Record<string, string | boolean | number | null | string[]> =
        {};

    (Object.keys(CHARA_FIELD_CONFIGS) as CharaFieldKey[]).forEach((key) => {
        const config: FieldConfig = CHARA_FIELD_CONFIGS[key];
        const current = values[key];

        if (config.kind === "boolean") {
            output[key] = Boolean(current);
            return;
        }

        if (config.kind === "number") {
            output[key] = current === "" ? null : Number(current);
            return;
        }

        if (config.kind === "delimitedList") {
            // 区切り文字で分割 → 前後空白を trim → 空要素を除外して string[] にする
            output[key] = String(current)
                .split(config.delimiter)
                .map((item) => item.trim())
                .filter((item) => item !== "");
            return;
        }

        // kind === "text"
        output[key] = applyFallbackRule(config.fallbackRule, String(current), values);
    });

    return output;
}