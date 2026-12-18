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
    birthday: string;
    height: string;
    theme_color: string | null;
    theme_category: string;
    first_person: string;
    second_person: string;
    introduction: string;
    image_url_fullbody: string;
    details: string;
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
    birthday?: string | null;
    height?: string | number | null;
    theme_color?: string | null;
    theme_category?: string | null;
    first_person?: string | null;
    second_person?: string | null;
    introduction?: string | null;
    image_url_fullbody?: string | null;
    details?: string | null;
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
export type GlossaryChildItem = {
    term: string;
    description: string;
};

export type GlossaryItem = {
    term: string;
    description: string;
    children: GlossaryChildItem[];
};

export type WorkGlossaryValue = GlossaryItem[] | Record<string, string>;

export type Work = {
    id: string;
    title: string;
    kana?: string | null;
    release_date?: string | null;
    synopsis?: string | null;
    details?: string | null;
    overview?: string | null;
    logo?: string | null;
    image_urls?: string[] | null;
    default_custom_keys?: string[] | null;
    glossary?: WorkGlossaryValue | null;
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
    details: string;
    overview: string;
    logo?: string | null;
    image_urls?: string[];
    default_custom_keys: string[];
    glossary: GlossaryItem[];

    show_details: boolean;
    show_synopsis: boolean;
    show_overview: boolean;
    show_work: boolean;
};
