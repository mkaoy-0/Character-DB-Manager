// src/app/works/config/workFields.ts
import { HierarchicalChild, HierarchicalEntry } from "@/app/types/dataTypes";

export type WorkFieldKind = "text" | "boolean" | "delimitedList";

export interface WorkTextFieldConfig {
    kind: "text";
    defaultValue: string;
}

export interface WorkBooleanFieldConfig {
    kind: "boolean";
    defaultValue: boolean;
}

export interface WorkDelimitedListFieldConfig {
    kind: "delimitedList";
    defaultValue: string;
    delimiter: string;
}

export type WorkFieldConfig =
    | WorkTextFieldConfig
    | WorkBooleanFieldConfig
    | WorkDelimitedListFieldConfig;

export const WORK_FIELD_CONFIGS = {
    title: { kind: "text", defaultValue: "" },
    kana: { kind: "text", defaultValue: "" },
    release_date: { kind: "text", defaultValue: "" },
    synopsis: { kind: "text", defaultValue: "" },
    overview: { kind: "text", defaultValue: "" },
    logo: { kind: "text", defaultValue: "" },
    abbreviation: { kind: "text", defaultValue: ""},

    show_details: { kind: "boolean", defaultValue: false },
    show_synopsis: { kind: "boolean", defaultValue: true },
    show_overview: { kind: "boolean", defaultValue: false },
    show_work: { kind: "boolean", defaultValue: true },

    default_custom_keys: { kind: "delimitedList", defaultValue: "", delimiter: "、" },
} as const satisfies Record<string, WorkFieldConfig>;

export type WorkFieldKey = keyof typeof WORK_FIELD_CONFIGS;

export type WorkFormFieldValues = {
    [K in WorkFieldKey]: (typeof WORK_FIELD_CONFIGS)[K]["defaultValue"] extends boolean
    ? boolean
    : string;
};

// 階層構造（glossary / details）をまとめて扱うState型
export type WorkHierarchicalFields = {
    glossary: HierarchicalEntry[];
    details: HierarchicalEntry[];
};

export function createInitialWorkFieldValues(): WorkFormFieldValues {
    const result = {} as WorkFormFieldValues;
    (Object.keys(WORK_FIELD_CONFIGS) as WorkFieldKey[]).forEach((key) => {
        const config: WorkFieldConfig = WORK_FIELD_CONFIGS[key];
        (result[key] as WorkFormFieldValues[WorkFieldKey]) = config.defaultValue;
    });
    return result;
}

export function dbWorkDataToFormFieldValues(
    data: Record<string, unknown>
): WorkFormFieldValues {
    const result = {} as WorkFormFieldValues;

    (Object.keys(WORK_FIELD_CONFIGS) as WorkFieldKey[]).forEach((key) => {
        const config: WorkFieldConfig = WORK_FIELD_CONFIGS[key];
        const raw = data[key];

        if (config.kind === "boolean") {
            (result[key] as boolean) =
                typeof raw === "boolean" ? raw : config.defaultValue;
            return;
        }

        if (config.kind === "delimitedList") {
            (result[key] as string) = Array.isArray(raw)
                ? raw.map((v) => String(v)).join(config.delimiter)
                : config.defaultValue;
            return;
        }

        (result[key] as string) =
            raw === "" || raw == null ? config.defaultValue : String(raw);
    });

    return result;
}

export function workFormFieldValuesToPayloadFields(
    values: WorkFormFieldValues
): Record<string, string | boolean | string[]> {
    const output: Record<string, string | boolean | string[]> = {};

    (Object.keys(WORK_FIELD_CONFIGS) as WorkFieldKey[]).forEach((key) => {
        const config: WorkFieldConfig = WORK_FIELD_CONFIGS[key];
        const current = values[key];

        if (config.kind === "boolean") {
            output[key] = Boolean(current);
            return;
        }

        if (config.kind === "delimitedList") {
            output[key] = String(current)
                .split(config.delimiter)
                .map((item) => item.trim())
                .filter((item) => item !== "");
            return;
        }

        output[key] = String(current);
    });

    return output;
}

// カスタム項目キー配列を正規化（trim・空文字除外・重複排除、順序維持）
export function normalizeCustomKeys(
    keys: readonly (string | null | undefined)[] | null | undefined
): string[] {
    if (!Array.isArray(keys)) return [];
    const result: string[] = [];
    const seen = new Set<string>();

    for (const rawKey of keys) {
        if (typeof rawKey !== "string") continue;
        const trimmed = rawKey.trim();
        if (!trimmed || seen.has(trimmed)) continue;
        seen.add(trimmed);
        result.push(trimmed);
    }

    return result;
}

// 編集開始時（基準）と保存時を比較し、「今回追加されたキー」だけを返す
export function computeAddedCustomKeys(
    baselineKeys: readonly (string | null | undefined)[] | null | undefined,
    currentKeys: readonly (string | null | undefined)[] | null | undefined
): string[] {
    const baselineSet = new Set(normalizeCustomKeys(baselineKeys));
    const normalizedCurrent = normalizeCustomKeys(currentKeys);
    return normalizedCurrent.filter((key) => !baselineSet.has(key));
}

// 子要素の配列を安全に正規化
function normalizeHierarchicalChildren(raw: unknown): HierarchicalChild[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((child): child is { term?: unknown; description?: unknown } =>
            typeof child === "object" && child !== null
        )
        .map((child) => ({
            term: child.term == null ? "" : String(child.term),
            description: child.description == null ? "" : String(child.description),
        }));
}

// glossary 用正規化（配列形式・旧 Record<string, string> 両対応）
export function normalizeGlossaryList(raw: unknown): HierarchicalEntry[] {
    if (!raw) return [];

    if (Array.isArray(raw)) {
        return raw
            .filter((item): item is { term?: unknown; description?: unknown; children?: unknown } =>
                typeof item === "object" && item !== null
            )
            .map((item) => ({
                term: item.term == null ? "" : String(item.term),
                description: item.description == null ? "" : String(item.description),
                children: normalizeHierarchicalChildren(item.children),
            }));
    }

    if (typeof raw === "object") {
        return Object.entries(raw as Record<string, unknown>).map(([term, description]) => ({
            term,
            description: description == null ? "" : String(description),
            children: [],
        }));
    }

    return [];
}

// details 用正規化（配列形式・旧文字列 TEXT 両対応）
export function normalizeDetailsList(raw: unknown): HierarchicalEntry[] {
    if (!raw) return [];

    if (Array.isArray(raw)) {
        return raw
            .filter((item): item is { term?: unknown; description?: unknown; children?: unknown } =>
                typeof item === "object" && item !== null
            )
            .map((item) => ({
                term: item.term == null ? "" : String(item.term),
                description: item.description == null ? "" : String(item.description),
                children: normalizeHierarchicalChildren(item.children),
            }));
    }

    if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed) return [];
        return [
            {
                term: "詳細",
                description: raw,
                children: [],
            },
        ];
    }

    return [];
}
