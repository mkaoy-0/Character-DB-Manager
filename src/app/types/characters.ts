// 型定義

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

export type CharacterUpdateData = {
    name: string;
    kana: string;
    real_name: string;
    real_name_kana: string;
    gender: string | null;
    age: string;
    real_age: string;
    birthday: string;
    height: number | null;
    theme_color: string;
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
};
