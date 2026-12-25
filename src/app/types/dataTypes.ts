// src/app/types/dataTypes.ts

export type CustomItem = {
    term: string; // 項目
    description: string; // 中身
};

export type RelationshipSet = {
    targetCharaId: string;
    charaName: string;
    imageUrl: string;
    relationType: string[];
    description: string;
    thoughts: string;
};

export type CharaIdNameImg = {
    id: string;
    name: string;
    kana?: string | null;
    image_urls: string[] | string;
};

export type GenderCategory = '男' | '女' | '不明' | 'その他' | '';

export type CharacterWritePayload = {
    name: string;
    kana: string;
    real_name: string;
    real_name_kana: string;
    gender: string | null;
    age: string;
    real_age: string;
    apparent_age: string;
    death_age: string;
    birthday: string;
    height: string;
    theme_color: string | null;
    theme_category: string;
    first_person: string;
    second_person: string;
    introduction: string;
    image_url_fullbody: string;
    details: HierarchicalEntry[];
    likes: string[];
    dislikes: string[];
    skills: string[];
    image_urls: string[];
    custom_fields: Record<string, string>;
    relationships: RelationshipSet[];
    sample_voices: string[];

    show_details: boolean;
    show_introductions: boolean;
    show_sample_voices: boolean;
    show_character: boolean;
};

export type Character = {
    id: string;
    name: string;
    kana?: string | null;
    real_name?: string | null;
    real_name_kana?: string | null;
    gender?: string | null;
    age?: string | null;
    real_age?: string | null;
    apparent_age?: string | null;
    death_age?: string | null;
    birthday?: string | null;
    height?: string | number | null;
    theme_color?: string | null;
    theme_category?: string | null;
    first_person?: string | null;
    second_person?: string | null;
    introduction?: string | null;
    image_url_fullbody?: string | null;
    details?: HierarchicalEntry[] | string | null;
    likes?: string[] | null;
    dislikes?: string[] | null;
    skills?: string[] | null;
    image_urls?: string[] | null;
    custom_fields?: Record<string, string> | null;
    relationships?: RelationshipSet[] | null;
    sample_voices?: string[] | null;
    show_details?: boolean | null;
    show_introductions?: boolean | null;
    show_sample_voices?: boolean | null;
    show_character?: boolean | null;
    created_at?: string;
    updated_at?: string;
};

export type CharacterWorks = {
    character_id: string;
    work_id: string;
};

// 作品マスタの型
// 階層構造（親・子）の共通型定義
export type HierarchicalChild = {
    term: string;
    description: string;
};

export type HierarchicalEntry = {
    term: string;
    description: string;
    children: HierarchicalChild[];
};

// 既存互換エイリアス（glossary 由来コード向け）
export type GlossaryItem = HierarchicalEntry;

// DB取得・移行中も許容する glossary 型
export type WorkGlossaryValue = HierarchicalEntry[] | Record<string, string>;

export type Work = {
    id: string;
    title: string;
    kana?: string | null;
    release_date?: string | null;
    synopsis?: string | null;
    details?: HierarchicalEntry[] | string | null; // jsonb配列（移行中互換あり）
    overview?: string | null;
    logo?: string | null;
    image_urls?: string[] | null;
    default_custom_keys?: string[] | null;
    glossary?: WorkGlossaryValue | null;
    abbreviation?: string | null;
    show_details?: boolean | null;
    show_synopsis?: boolean | null;
    show_overview?: boolean | null;
    show_work?: boolean | null;
    created_at?: string;
    updated_at?: string;
};

export type WorkWritePayload = {
    title: string;
    kana: string;
    release_date: string;
    synopsis: string;
    details: HierarchicalEntry[]; // jsonb配列で保存
    overview: string;
    logo?: string | null;
    image_urls?: string[];
    default_custom_keys: string[];
    glossary: HierarchicalEntry[]; // jsonb配列で保存
    abbreviation: string | null;
    
    show_details: boolean;
    show_synopsis: boolean;
    show_overview: boolean;
    show_work: boolean;
};
