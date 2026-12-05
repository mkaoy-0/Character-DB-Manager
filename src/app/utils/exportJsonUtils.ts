// src/app/utils/exportJsonUtils.ts

import type {
  Character,
  CharacterWorks,
  CustomItem,
  GlossaryItem,
  RelationshipSet,
  Work,
} from "@/app/types/dataTypes";
import type { WorkCharacterSummary } from "@/app/works/hooks/useFetchWorkCharacters";
import {
  formFieldValuesToPayloadFields,
  type CharaFormFieldValues,
} from "@/app/characters/config/charaFields";
import {
  workFormFieldValuesToPayloadFields,
  type WorkFormFieldValues,
} from "@/app/works/config/workFields";

export type ExportEntityType = "work" | "character";

export type ExportedCharacter = Omit<
  Character,
  "show_details" | "show_introductions" | "show_sample_voices" | "show_character"
> & {
  workIds: string[];
};

export type ExportedWork = Omit<
  Work,
  "show_details" | "show_synopsis" | "show_overview" | "show_work"
> & {
  characterIds: string[];
};

export type JsonExportBundle<T> = {
  exportedAt: string;
  timestamp: string;
  entityType: ExportEntityType;
  mode: "list" | "single";
  count: number;
  data: T;
};

type SingleCharacterFormSource = {
  id: string | null | undefined;
  fieldValues: CharaFormFieldValues;
  imageUrls?: string[] | null;
  customFields?: CustomItem[] | null;
  relationships?: RelationshipSet[] | null;
  workIds?: string[];
  createdAt?: string;
  updatedAt?: string;
};

type SingleWorkFormSource = {
  id: string | null | undefined;
  fieldValues: WorkFormFieldValues;
  imageUrls?: string[] | null;
  glossaryList?: GlossaryItem[] | null;
  characterIds?: string[];
  createdAt?: string;
  updatedAt?: string;
};

type ExportJsonParams =
  | {
      entityType: "work";
      target: Work[] | string;
      worksPool: Work[];
      workCharactersMap?: Map<string, WorkCharacterSummary[]>;
      singleCharacterIds?: string[];
    }
  | {
      entityType: "work";
      singleSource: SingleWorkFormSource;
    }
  | {
      entityType: "character";
      target: Character[] | string;
      charactersPool: Character[];
      charaWorks?: CharacterWorks[];
      singleWorkIds?: string[];
    }
  | {
      entityType: "character";
      singleSource: SingleCharacterFormSource;
    };

function createTimestampParts(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = now.getFullYear();
  const MM = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const ss = pad(now.getSeconds());

  return {
    iso: now.toISOString(),
    filePrefix: `${yyyy}-${MM}-${dd}_${HH}-${mm}-${ss}`,
    compactTimestamp: `${yyyy}${MM}${dd}${HH}${mm}${ss}`,
  };
}

function toRecord(
  items?: Array<{ term: string; description: string }> | null
): Record<string, string> {
  return (items ?? []).reduce<Record<string, string>>((acc, item) => {
    if (item.term) {
      acc[item.term] = item.description ?? "";
    }
    return acc;
  }, {});
}

function buildCharacterFromForm(source: SingleCharacterFormSource): {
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
    custom_fields: toRecord(source.customFields),
    relationships: source.relationships ?? [],
    created_at: source.createdAt,
    updated_at: source.updatedAt,
  };

  return {
    character,
    workIds: Array.from(new Set(source.workIds ?? [])),
  };
}

function buildWorkFromForm(source: SingleWorkFormSource): {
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
    glossary: toRecord(source.glossaryList),
    created_at: source.createdAt,
    updated_at: source.updatedAt,
  };

  return {
    work,
    characterIds: Array.from(new Set(source.characterIds ?? [])),
  };
}

function sanitizeCharacter(
  character: Character,
  workIds: string[]
): ExportedCharacter {
  const {
    show_details: _showDetails,
    show_introductions: _showIntroductions,
    show_sample_voices: _showSampleVoices,
    show_character: _showCharacter,
    ...rest
  } = character;

  return {
    ...rest,
    workIds,
  };
}

function sanitizeWork(
  work: Work,
  characterIds: string[]
): ExportedWork {
  const {
    show_details: _showDetails,
    show_synopsis: _showSynopsis,
    show_overview: _showOverview,
    show_work: _showWork,
    ...rest
  } = work;

  return {
    ...rest,
    characterIds,
  };
}

function triggerJsonDownload(payload: unknown, filename: string) {
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

export function exportDataToJson(params: ExportJsonParams): boolean {
  if ("singleSource" in params && !params.singleSource.id) {
    console.warn("出力対象のIDが存在しません。");
    return false;
  }

  const { filePrefix, compactTimestamp, iso } = createTimestampParts();

  if (params.entityType === "work") {
    if ("singleSource" in params) {
      const built = buildWorkFromForm(params.singleSource);
      if (!built) {
        console.warn("出力対象の作品IDが存在しません。");
        return false;
      }

      const { work, characterIds } = built;
      const exportedWork = sanitizeWork(work, characterIds);
      const bundle: JsonExportBundle<ExportedWork> = {
        exportedAt: iso,
        timestamp: compactTimestamp,
        entityType: "work",
        mode: "single",
        count: 1,
        data: exportedWork,
      };

      triggerJsonDownload(bundle, `${filePrefix}_work_${work.id}.json`);
      return true;
    }

    const resolveCharacterIds = (workId: string): string[] => {
      if (typeof params.target === "string" && params.singleCharacterIds) {
        return Array.from(new Set(params.singleCharacterIds));
      }
      const list = params.workCharactersMap?.get(workId) ?? [];
      return Array.from(new Set(list.map((item) => item.id)));
    };

    if (typeof params.target === "string") {
      const found = params.worksPool.find((w) => w.id === params.target);
      if (!found) {
        console.warn(`指定された作品IDが見つかりません: ${params.target}`);
        return false;
      }

      const exportedWork = sanitizeWork(found, resolveCharacterIds(found.id));
      const bundle: JsonExportBundle<ExportedWork> = {
        exportedAt: iso,
        timestamp: compactTimestamp,
        entityType: "work",
        mode: "single",
        count: 1,
        data: exportedWork,
      };

      triggerJsonDownload(bundle, `${filePrefix}_work_${found.id}.json`);
      return true;
    }

    const exportedWorks = params.target.map((w) =>
      sanitizeWork(w, resolveCharacterIds(w.id))
    );
    const bundle: JsonExportBundle<ExportedWork[]> = {
      exportedAt: iso,
      timestamp: compactTimestamp,
      entityType: "work",
      mode: "list",
      count: exportedWorks.length,
      data: exportedWorks,
    };

    triggerJsonDownload(bundle, `${filePrefix}_works.json`);
    return true;
  }

  if ("singleSource" in params) {
    const built = buildCharacterFromForm(params.singleSource);
    if (!built) {
      console.warn("出力対象のキャラIDが存在しません。");
      return false;
    }

    const { character, workIds } = built;
    const exportedCharacter = sanitizeCharacter(character, workIds);
    const bundle: JsonExportBundle<ExportedCharacter> = {
      exportedAt: iso,
      timestamp: compactTimestamp,
      entityType: "character",
      mode: "single",
      count: 1,
      data: exportedCharacter,
    };

    triggerJsonDownload(bundle, `${filePrefix}_character_${character.id}.json`);
    return true;
  }

  const resolveWorkIds = (characterId: string): string[] => {
    if (typeof params.target === "string" && params.singleWorkIds) {
      return Array.from(new Set(params.singleWorkIds));
    }
    const links = params.charaWorks ?? [];
    return Array.from(
      new Set(
        links
          .filter((cw) => cw.character_id === characterId)
          .map((cw) => cw.work_id)
      )
    );
  };

  if (typeof params.target === "string") {
    const found = params.charactersPool.find((c) => c.id === params.target);
    if (!found) {
      console.warn(`指定されたキャラIDが見つかりません: ${params.target}`);
      return false;
    }

    const exportedCharacter = sanitizeCharacter(
      found,
      resolveWorkIds(found.id)
    );
    const bundle: JsonExportBundle<ExportedCharacter> = {
      exportedAt: iso,
      timestamp: compactTimestamp,
      entityType: "character",
      mode: "single",
      count: 1,
      data: exportedCharacter,
    };

    triggerJsonDownload(bundle, `${filePrefix}_character_${found.id}.json`);
    return true;
  }

  const exportedCharacters = params.target.map((c) =>
    sanitizeCharacter(c, resolveWorkIds(c.id))
  );
  const bundle: JsonExportBundle<ExportedCharacter[]> = {
    exportedAt: iso,
    timestamp: compactTimestamp,
    entityType: "character",
    mode: "list",
    count: exportedCharacters.length,
    data: exportedCharacters,
  };

  triggerJsonDownload(bundle, `${filePrefix}_characters.json`);
  return true;
}