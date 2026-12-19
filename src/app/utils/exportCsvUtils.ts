// src/app/utils/exportCsvUtils.ts

import type {
    Character,
    CharacterWorks,
    CustomItem,
    HierarchicalEntry,
    RelationshipSet,
    Work,
} from "@/app/types/dataTypes";
import type { WorkCharacterSummary } from "@/app/works/hooks/useFetchWorkCharacters";
import {
    formFieldValuesToPayloadFields,
    normalizeDetailsList,
    type CharaFormFieldValues,
} from "@/app/characters/config/charaFields";
import {
    normalizeDetailsList as normalizeWorkDetailsList,
    normalizeGlossaryList,
    workFormFieldValuesToPayloadFields,
    type WorkFormFieldValues,
} from "@/app/works/config/workFields";

export type CsvEntityType = "work" | "character";

type SingleCharacterCsvSource = {
    id: string | null | undefined;
    fieldValues: CharaFormFieldValues;
    imageUrls?: string[] | null;
    detailsList?: HierarchicalEntry[] | null;
    customFields?: CustomItem[] | null;
    relationships?: RelationshipSet[] | null;
    workIds?: string[];
    workNames?: string[];
    works?: Work[];
    createdAt?: string;
    updatedAt?: string;
};

type SingleWorkCsvSource = {
    id: string | null | undefined;
    fieldValues: WorkFormFieldValues;
    imageUrls?: string[] | null;
    glossaryList?: HierarchicalEntry[] | null;
    detailsList?: HierarchicalEntry[] | null;
    characterIds?: string[];
    characterNames?: string[];
    characters?: Array<{ id?: string | null; character_id?: string | null; name?: string | null }>;
    createdAt?: string;
    updatedAt?: string;
};

type ExportCsvParams =
    | {
        entityType: "work";
        target: Work[] | string;
        worksPool: Work[];
        workCharactersMap?: Map<string, WorkCharacterSummary[]>;
        allCharacters?: Array<{ id: string; name: string }>;
        singleCharacterIds?: string[];
        singleCharacterNames?: string[];
    }
    | {
        entityType: "work";
        singleSource: SingleWorkCsvSource;
    }
    | {
        entityType: "character";
        target: Character[] | string;
        charactersPool: Character[];
        charaWorks?: CharacterWorks[];
        works?: Work[];
        singleWorkIds?: string[];
        singleWorkNames?: string[];
    }
    | {
        entityType: "character";
        singleSource: SingleCharacterCsvSource;
    };

function createFilePrefix(now = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, "0");
    const yyyy = now.getFullYear();
    const MM = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const HH = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    return `${yyyy}-${MM}-${dd}_${HH}-${mm}-${ss}`;
}

function escapeCsvCell(value: unknown): string {
    if (value == null) return "";
    const str = String(value);
    const needsQuote = /[",\r\n]/.test(str);
    const escaped = str.replace(/"/g, '""');
    return needsQuote ? `"${escaped}"` : escaped;
}

function normalizeNewlinesToLiteral(value: unknown): string {
    if (value == null) return "";
    return String(value).replace(/\r\n|\r|\n/g, "\\n");
}

function joinComma(items?: Array<string | null | undefined> | null): string {
    if (!Array.isArray(items)) return "";
    return items
        .map((item) => (item == null ? "" : String(item).trim()))
        .filter((item) => item.length > 0)
        .join(", ");
}

function toJsonCell(value: unknown): string {
    if (value == null) return "";
    return JSON.stringify(value);
}

// キャラのカスタム項目のみ旧来の辞書形式を維持
function toCustomFieldsRecord(
    items?: CustomItem[] | null
): Record<string, string> {
    return (items ?? []).reduce<Record<string, string>>((acc, item) => {
        if (item.term) {
            acc[item.term] = item.description ?? "";
        }
        return acc;
    }, {});
}

function buildCharacterFromForm(source: SingleCharacterCsvSource): {
    character: Character;
    workIds: string[];
} | null {
    if (!source.id) return null;

    const payload = formFieldValuesToPayloadFields(source.fieldValues);

    const character: Character = {
        ...(payload as unknown as Partial<Character>),
        id: source.id,
        name: String(payload.name ?? ""),
        image_urls: source.imageUrls ?? [],
        details: normalizeDetailsList(source.detailsList),
        custom_fields: toCustomFieldsRecord(source.customFields),
        relationships: source.relationships ?? [],
        created_at: source.createdAt,
        updated_at: source.updatedAt,
    };

    return {
        character,
        workIds: Array.from(new Set(source.workIds ?? [])),
    };
}

function buildWorkFromForm(source: SingleWorkCsvSource): {
    work: Work;
    characterIds: string[];
} | null {
    if (!source.id) return null;

    const payload = workFormFieldValuesToPayloadFields(source.fieldValues);

    const work: Work = {
        ...(payload as unknown as Partial<Work>),
        id: source.id,
        title: String(payload.title ?? ""),
        image_urls: source.imageUrls ?? [],
        glossary: normalizeGlossaryList(source.glossaryList),
        details: normalizeWorkDetailsList(source.detailsList),
        created_at: source.createdAt,
        updated_at: source.updatedAt,
    };

    return {
        work,
        characterIds: Array.from(new Set(source.characterIds ?? [])),
    };
}

const CHARACTER_CSV_HEADERS = [
    "id",
    "name",
    "kana",
    "real_name",
    "real_name_kana",
    "gender",
    "age",
    "real_age",
    "birthday",
    "height",
    "theme_category",
    "theme_color",
    "first_person",
    "second_person",
    "work_names",
    "work_ids",
    "likes",
    "dislikes",
    "skills",
    "sample_voices",
    "image_urls",
    "image_url_fullbody",
    "introduction",
    "details",
    "custom_fields",
    "relationships",
    "created_at",
    "updated_at",
] as const;

const WORK_CSV_HEADERS = [
    "id",
    "title",
    "kana",
    "release_date",
    "logo",
    "character_names",
    "character_ids",
    "default_custom_keys",
    "image_urls",
    "synopsis",
    "overview",
    "details",
    "glossary",
    "created_at",
    "updated_at",
] as const;

function characterToCsvRow(
    character: Character,
    workIds: string[],
    workNames: string[]
): string {
    const normalizedDetails = normalizeDetailsList(character.details);

    const values = [
        character.id,
        character.name,
        character.kana ?? "",
        character.real_name ?? "",
        character.real_name_kana ?? "",
        character.gender ?? "",
        character.age ?? "",
        character.real_age ?? "",
        character.birthday ?? "",
        character.height ?? "",
        character.theme_category ?? "",
        character.theme_color ?? "",
        character.first_person ?? "",
        character.second_person ?? "",
        joinComma(workNames),
        joinComma(workIds),
        joinComma(character.likes),
        joinComma(character.dislikes),
        joinComma(character.skills),
        joinComma(character.sample_voices),
        joinComma(character.image_urls),
        character.image_url_fullbody ?? "",
        normalizeNewlinesToLiteral(character.introduction),
        toJsonCell(normalizedDetails),
        toJsonCell(character.custom_fields ?? {}),
        toJsonCell(character.relationships ?? []),
        character.created_at ?? "",
        character.updated_at ?? "",
    ];

    return values.map(escapeCsvCell).join(",");
}

function workToCsvRow(
    work: Work,
    characterIds: string[],
    characterNames: string[]
): string {
    const normalizedDetails = normalizeWorkDetailsList(work.details);
    const normalizedGlossary = normalizeGlossaryList(work.glossary);

    const values = [
        work.id,
        work.title,
        work.kana ?? "",
        work.release_date ?? "",
        work.logo ?? "",
        joinComma(characterNames),
        joinComma(characterIds),
        joinComma(work.default_custom_keys),
        joinComma(work.image_urls),
        normalizeNewlinesToLiteral(work.synopsis),
        normalizeNewlinesToLiteral(work.overview),
        toJsonCell(normalizedDetails),
        toJsonCell(normalizedGlossary),
        work.created_at ?? "",
        work.updated_at ?? "",
    ];

    return values.map(escapeCsvCell).join(",");
}

function triggerCsvDownload(csvText: string, filename: string) {
    const bom = "\uFEFF";
    const blob = new Blob([bom + csvText], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

export function exportDataToCsv(params: ExportCsvParams): boolean {
    if ("singleSource" in params && !params.singleSource.id) {
        console.warn("出力対象のIDが存在しません。");
        return false;
    }

    const filePrefix = createFilePrefix();

    if (params.entityType === "character") {
        if ("singleSource" in params) {
            const built = buildCharacterFromForm(params.singleSource);
            if (!built) {
                console.warn("出力対象のキャラIDが存在しません。");
                return false;
            }

            const { character, workIds } = built;
            const workTitleMap = new Map<string, string>(
                (params.singleSource.works ?? []).map((w) => [w.id, w.title])
            );
            const workNames =
                params.singleSource.workNames && params.singleSource.workNames.length > 0
                    ? params.singleSource.workNames
                    : workIds.map((id) => workTitleMap.get(id) ?? id);

            const csv = [
                CHARACTER_CSV_HEADERS.map(escapeCsvCell).join(","),
                characterToCsvRow(character, workIds, workNames),
            ].join("\r\n");

            triggerCsvDownload(csv, `${filePrefix}_character_${character.id}.csv`);
            return true;
        }

        const workTitleMap = new Map<string, string>(
            (params.works ?? []).map((w) => [w.id, w.title])
        );

        const resolveWorksForCharacter = (characterId: string) => {
            if (typeof params.target === "string") {
                const ids = Array.from(new Set(params.singleWorkIds ?? []));
                const names =
                    params.singleWorkNames && params.singleWorkNames.length > 0
                        ? params.singleWorkNames
                        : ids.map((id) => workTitleMap.get(id) ?? id);
                return { ids, names };
            }

            const ids = Array.from(
                new Set(
                    (params.charaWorks ?? [])
                        .filter((cw) => cw.character_id === characterId)
                        .map((cw) => cw.work_id)
                )
            );
            const names = ids.map((id) => workTitleMap.get(id) ?? id);
            return { ids, names };
        };

        if (typeof params.target === "string") {
            const found = params.charactersPool.find((c) => c.id === params.target);
            if (!found) {
                console.warn(`指定されたキャラIDが見つかりません: ${params.target}`);
                return false;
            }

            const { ids, names } = resolveWorksForCharacter(found.id);
            const csv = [
                CHARACTER_CSV_HEADERS.map(escapeCsvCell).join(","),
                characterToCsvRow(found, ids, names),
            ].join("\r\n");

            triggerCsvDownload(csv, `${filePrefix}_character_${found.id}.csv`);
            return true;
        }

        const rows = params.target.map((chara) => {
            const { ids, names } = resolveWorksForCharacter(chara.id);
            return characterToCsvRow(chara, ids, names);
        });

        const csv = [CHARACTER_CSV_HEADERS.map(escapeCsvCell).join(","), ...rows].join(
            "\r\n"
        );
        triggerCsvDownload(csv, `${filePrefix}_characters.csv`);
        return true;
    }

    if ("singleSource" in params) {
        const built = buildWorkFromForm(params.singleSource);
        if (!built) {
            console.warn("出力対象の作品IDが存在しません。");
            return false;
        }

        const { work, characterIds } = built;
        const charaNameMap = new Map<string, string>();
        for (const c of params.singleSource.characters ?? []) {
            const cid = c.id ?? c.character_id;
            if (cid && c.name) {
                charaNameMap.set(cid, c.name);
            }
        }

        const characterNames =
            params.singleSource.characterNames && params.singleSource.characterNames.length > 0
                ? params.singleSource.characterNames
                : characterIds.map((id) => charaNameMap.get(id) ?? id);

        const csv = [
            WORK_CSV_HEADERS.map(escapeCsvCell).join(","),
            workToCsvRow(work, characterIds, characterNames),
        ].join("\r\n");

        triggerCsvDownload(csv, `${filePrefix}_work_${work.id}.csv`);
        return true;
    }

    const charaNameMap = new Map<string, string>(
        (params.allCharacters ?? []).map((c) => [c.id, c.name])
    );

    const resolveCharactersForWork = (workId: string) => {
        if (typeof params.target === "string") {
            const ids = Array.from(new Set(params.singleCharacterIds ?? []));
            const names =
                params.singleCharacterNames && params.singleCharacterNames.length > 0
                    ? params.singleCharacterNames
                    : ids.map((id) => charaNameMap.get(id) ?? id);
            return { ids, names };
        }

        const summaries = params.workCharactersMap?.get(workId) ?? [];
        const ids = Array.from(new Set(summaries.map((s) => s.id)));
        const names = ids.map((id) => charaNameMap.get(id) ?? sName(summaries, id) ?? id);
        return { ids, names };
    };

    if (typeof params.target === "string") {
        const found = params.worksPool.find((w) => w.id === params.target);
        if (!found) {
            console.warn(`指定された作品IDが見つかりません: ${params.target}`);
            return false;
        }

        const { ids, names } = resolveCharactersForWork(found.id);
        const csv = [
            WORK_CSV_HEADERS.map(escapeCsvCell).join(","),
            workToCsvRow(found, ids, names),
        ].join("\r\n");

        triggerCsvDownload(csv, `${filePrefix}_work_${found.id}.csv`);
        return true;
    }

    const rows = params.target.map((work) => {
        const { ids, names } = resolveCharactersForWork(work.id);
        return workToCsvRow(work, ids, names);
    });

    const csv = [WORK_CSV_HEADERS.map(escapeCsvCell).join(","), ...rows].join(
        "\r\n"
    );
    triggerCsvDownload(csv, `${filePrefix}_works.csv`);
    return true;
}

function sName(
    summaries: WorkCharacterSummary[],
    id: string
): string | undefined {
    return summaries.find((item) => item.id === id)?.name;
}
