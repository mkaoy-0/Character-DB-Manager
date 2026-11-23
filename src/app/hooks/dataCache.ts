// src/app/hooks/dataCache.ts
import { Work } from "@/app/types/dataTypes";

export type WorkCharacterSummary = {
    id: string;
    name: string;
    kana?: string | null;
    imageUrl?: string | null;
};

export type AllCharaBundle = {
    allCharas: any[];
    allCharaWorks: any[];
    allWorks: any[];
};

type CacheEntry<T> = {
    data: T | null;
    isDirty: boolean;
};

const worksCache: CacheEntry<Work[]> = {
    data: null,
    isDirty: true,
};

const workCharactersCache: {
    data: Map<string, WorkCharacterSummary[]> | null;
    isDirty: boolean;
} = {
    data: null,
    isDirty: true,
};

const charaAllCache: CacheEntry<AllCharaBundle> = {
    data: null,
    isDirty: true,
};

export function getWorksCache(): CacheEntry<Work[]> {
    return worksCache;
}

export function setWorksCache(data: Work[]): void {
    worksCache.data = data;
    worksCache.isDirty = false;
}

export function invalidateWorksCache(): void {
    worksCache.isDirty = true;
    // useFetchAllChara 内の allWorks も最新化されるようにする
    charaAllCache.isDirty = true;
}

export function getWorkCharactersCache(): {
    data: Map<string, WorkCharacterSummary[]> | null;
    isDirty: boolean;
} {
    return workCharactersCache;
}

export function setWorkCharactersCache(map: Map<string, WorkCharacterSummary[]>): void {
    workCharactersCache.data = map;
    workCharactersCache.isDirty = false;
}

export function invalidateWorkCharactersCache(): void {
    workCharactersCache.isDirty = true;
}

export function getCharaAllCache(): CacheEntry<AllCharaBundle> {
    return charaAllCache;
}

export function setCharaAllCache(bundle: AllCharaBundle): void {
    charaAllCache.data = bundle;
    charaAllCache.isDirty = false;
}

export function invalidateCharactersCache(): void {
    charaAllCache.isDirty = true;
    // キャラ名・かな・画像・紐付けが変わると作品一覧の「登場キャラ」列にも影響する
    workCharactersCache.isDirty = true;
}