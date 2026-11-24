// src/app/characters/hooks/useCharaForm.ts

'use client';

import { useState, useEffect, useRef } from "react";
import { CustomItem, RelationshipSet } from "@/app/types/dataTypes";
import * as characterService from "@/app/services/characterService";
import { GenderCategory } from "@/app/types/dataTypes";

const GENDER_OPTIONS: Exclude<GenderCategory, ''>[] = ['男', '女', '不明', 'その他'];
function parseGenderValue(genderValue: string): {
    category: GenderCategory;
    detail: string;
} {
    if (!genderValue) {
        return { category: '', detail: '' };
    }
    if (genderValue === '男') {
        return { category: '男', detail: '' };
    }
    if (genderValue === '女') {
        return { category: '女', detail: '' };
    }
    if (genderValue.startsWith('不明')) {
        if (genderValue === '不明') {
            return { category: '不明', detail: '' };
        }
        const match = genderValue.match(/^不明（([\s\S]*)）$/);
        if (match) {
            return { category: '不明', detail: match[1] };
        }
        return { category: '不明', detail: genderValue.slice(2) };
    }
    if (genderValue === 'その他') {
        return { category: 'その他', detail: '' };
    }
    return { category: 'その他', detail: genderValue };
}

function buildGenderValue(category: GenderCategory, detail: string): string {
    if (category === '') {
        return '';
    }
    if (category === '男' || category === '女') {
        return category;
    }
    if (category === 'その他') {
        return detail !== '' ? detail : 'その他';
    }
    // category === '不明'
    return detail !== '' ? `不明（${detail}）` : '不明';
}

export function useCharaForm(charaId: string | null) {
    // 入力フォームのState
    // 単純なテキスト＆表示フラグ（boolean）
    const [formData, setFormData] = useState({
        name: '',
        kana: '',
        real_name: '',
        real_name_kana: '',
        gender: '',
        age: '',
        real_age: '',
        birthday: '',
        height: '',
        first_person: '',
        second_person: '',
        introduction: '',
        details: '',
        theme_category: '',
        image_url_fullbody: '',
        show_details: false,
        show_introductions: true,
        show_sample_voices: true,
    });

    // 数値型の項目が空文字だったら null に変換する処理
    const sanitizedFormData = {
        ...formData,
        height: formData.height === '' ? '' : Number(formData.height),
    };

    const [theme_color, setTheme_color] = useState<string>(''); // 初期値

    // 配列
    const [likes, setLikes] = useState<string>('');
    const _likes = likes.split('、').map(k => k.trim()); // "、"で分けて前後の余計なスペース削除
    const likesArray = _likes.filter(k => k !== ''); // 空じゃなければ配列に入れる

    const [dislikes, setDislikes] = useState<string>('');
    const _dislikes = dislikes.split('、').map(k => k.trim()); // "、"で分けて前後の余計なスペース削除
    const dislikesArray = _dislikes.filter(k => k !== ''); // 空じゃなければ配列に入れる

    const [skills, setSkills] = useState<string>('');
    const _skills = skills.split('、').map(k => k.trim()); // "、"で分けて前後の余計なスペース削除
    const skillsArray = _skills.filter(k => k !== ''); // 空じゃなければ配列に入れる

    // サンプルボイス（1要素＝1セリフとして配列管理）
    const [sample_voices, setSample_voices] = useState<string>('');
    const sampleVoicesArray = sample_voices
        .split('\n')
        .map((voice) => voice.trim())
        .filter((voice) => voice !== '');
    
    const [image_urls, setImage_urls] = useState<string[]>([]);

    const [created_at, setCreated_at] = useState<string>();
    const [updated_at, setUpdated_at] = useState<string>();

    /// JSONB (customField)
    const [customFields, setCustomFields] = useState<CustomItem[]>([]);

    const [relationships, setRelationships] = useState<RelationshipSet[]>([
        { targetCharaId: '', charaName: '', imageUrl: '', relationType: [], description: '', thoughts: '' }
    ]);

    // 送信直前に、リストをオブジェクトに変換する処理
    const customObj = customFields.reduce(
        (acc, item) => {
            if (item.term) { // 用語名が空でなければ
                acc[item.term] = item.description; // 箱に追加する
            }
            return acc;
        },
        {} as Record<string, string> // 初期値は空の辞書型オブジェクト
    );

    // 性別
    const [genderCategory, setGenderCategory] = useState<GenderCategory>('');
    const [genderDetail, setGenderDetail] = useState<string>('');
    const isInternalGenderUpdateRef = useRef<boolean>(false);

    useEffect(() => {
        if (isInternalGenderUpdateRef.current) {
            isInternalGenderUpdateRef.current = false;
            return;
        }
        const parsed = parseGenderValue(formData.gender);
        setGenderCategory(parsed.category);
        setGenderDetail(parsed.detail);
    }, [formData.gender]);

    // =============================
    // 入力フォームの値が変更されるたびに呼び出される処理
    // 通常テキスト
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData({
            ...formData, // 既存のフォームデータを保持
            [name]: value, // 変更されたフォームデータだけを更新
        });
    };

    // チェックボックス（boolean）
    const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: checked,
        }));
    };

    // 配列
    const handleArrayChange = (field: 'likes' | 'dislikes' | 'skills' | 'sample_voices', value: string) => {
        if (field === 'likes') setLikes(value);
        if (field === 'dislikes') setDislikes(value);
        if (field === 'skills') setSkills(value);
        if (field === 'sample_voices') setSample_voices(value);
    };

    // JSONB
    const handleAddCustomField = () => {
        setCustomFields([
            ...customFields,
            { term: '', description: '' } // 新しい空っぽの行を1個追加
        ]);
    };
    const handleCustomFieldChange = (index: number, field: 'term' | 'description', value: string) => {
        const updated = [...customFields];
        updated[index][field] = value;
        setCustomFields(updated);
    };
    const handleRemoveCustomField = (index: number) => {
        setCustomFields(customFields.filter((_, i) => i !== index));
    };

    const handleAddRelationship = () => {
        setRelationships([
            ...relationships,
            { targetCharaId: '', charaName: '', imageUrl: '', relationType: [], description: '', thoughts: '' } // 新しい空っぽの行を1個追加
        ]);
    };

    const handleRelationshipChange = (index: number, field: keyof RelationshipSet, value: any) => {
        const updated = [...relationships];
        updated[index] = {
            ...updated[index],
            [field]: value
        };
        setRelationships(updated);
    };

    const handleRemoveRelationship = (index: number) => {
        setRelationships(relationships.filter((_, i) => i !== index));
    };

    // 性別
    const handleGenderSelect = (option: Exclude<GenderCategory, ''>) => {
        isInternalGenderUpdateRef.current = true;
        if (genderCategory === option) {
            setGenderCategory('');
            setFormData((prev) => ({
                ...prev,
                gender: '',
            }));
            return;
        }
        setGenderCategory(option);
        const nextGender = buildGenderValue(option, genderDetail);
        setFormData((prev) => ({
            ...prev,
            gender: nextGender,
        }));
    };

    const handleGenderDetailChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const nextDetail = e.target.value;
        setGenderDetail(nextDetail);
        if (genderCategory === 'その他' || genderCategory === '不明') {
            isInternalGenderUpdateRef.current = true;
            const nextGender = buildGenderValue(genderCategory, nextDetail);
            setFormData((prev) => ({
                ...prev,
                gender: nextGender,
            }));
        }
    };

    // =============================
    // Submitした（編集完了ボタンが押された）ときの処理
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        selectedWorkIds: string[],
        setIsLoading: Function
    ): Promise<string | undefined> => {
        e.preventDefault();

        const payload = {
            ...sanitizedFormData,
            kana: (sanitizedFormData.kana === '' || sanitizedFormData.kana == null)
                ? sanitizedFormData.name
                : sanitizedFormData.kana,
            real_name: (sanitizedFormData.real_name === '' || sanitizedFormData.real_name == null)
                ? sanitizedFormData.name
                : sanitizedFormData.real_name,
            real_name_kana: (sanitizedFormData.real_name_kana === '' || sanitizedFormData.real_name_kana == null)
                ? (
                    (sanitizedFormData.real_name !== '' && sanitizedFormData.real_name != null && sanitizedFormData.real_name !== sanitizedFormData.name)
                        ? sanitizedFormData.real_name
                        : ((sanitizedFormData.kana === '' || sanitizedFormData.kana == null) ? sanitizedFormData.name : sanitizedFormData.kana)
                )
                : sanitizedFormData.real_name_kana,
            real_age: (sanitizedFormData.real_age === '' || sanitizedFormData.real_age == null)
                ? sanitizedFormData.age
                : sanitizedFormData.real_age,
            height: sanitizedFormData.height === '' ? null : Number(sanitizedFormData.height),
            theme_color: theme_color,
            likes: likesArray,
            dislikes: dislikesArray,
            skills: skillsArray,
            sample_voices: sampleVoicesArray,
            image_urls: image_urls,
            custom_fields: customObj,
            relationships: relationships,
        };

        try {
            setIsLoading(true);

            let targetCharaId = charaId;
            if (targetCharaId) {
                await characterService.updateChara(targetCharaId, payload);
            } else {
                targetCharaId = await characterService.createCharacter(payload);
            }

            if (!targetCharaId) {
                throw new Error("キャラIDが確定できませんでした");
            }

            try {
                await characterService.insertChara_WorkByCharaId(targetCharaId, selectedWorkIds);
            } catch (error) {
                alert("キャラと作品の紐づけ更新エラー");
                throw error;
            }

            console.log('保存成功!');
            return targetCharaId;
        } catch (error) {
            alert("キャラ保存エラー");
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        formData,
        setFormData,
        theme_color,
        setTheme_color,
        likes,
        setLikes,
        dislikes,
        setDislikes,
        skills,
        setSkills,
        sample_voices,
        setSample_voices,
        image_urls,
        setImage_urls,
        created_at,
        setCreated_at,
        updated_at,
        setUpdated_at,
        customFields,
        setCustomFields,
        relationships,
        setRelationships,
        handleChange,
        handleToggleChange,
        handleArrayChange,
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        handleAddRelationship,
        handleRelationshipChange,
        handleRemoveRelationship,
        handleSubmit,
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    };
}