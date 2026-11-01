// キャラ編集ページ

'use client';

import { useState, useEffect, Suspense } from "react"; // useState:値が変わったときに画面を更新する
import { supabase } from "@/lib/supabase";
import { useSearchParams } from "next/navigation"; // URLから作品idを読み取る
import { useRouter } from "next/navigation";

// 型定義
type CustomItem = {
    term: string; // 項目
    description: string; // 中身
};

type RelationshipSet = {
    chara: string;
    description: string;
};

// キャラ追加・編集ページ
function CreateCharaForm() {
    const router = useRouter(); // ページ遷移用

    // 入力フォームのState
    // 単純なテキスト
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
        theme_color: '',

        first_person: '',
        second_person: '',

        introduction: '',
        details: '',
    });
    // 数値型の項目が空文字だったら null に変換する処理
    const sanitizedFormData = {
        ...formData,
        height: formData.height === '' ? null : Number(formData.height),
        gender: formData.gender === '' ? "不明" : formData.gender,
    };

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
    
    /// JSONB (customField) 
    const [customFields, setCustomFields] = useState<CustomItem[]>([
        { term: '', description: '' }
    ]);
    const [relationships, setRelationships] = useState<RelationshipSet[]>([
        { chara: '', description: '' }
    ]);
    // 送信直前に、リストをオブジェクトに変換する処理
    // custom_fields
    const customObj = customFields.reduce(
        (acc, item) => {
            if (item.term) { // 用語名が空でなければ
                acc[item.term] = item.description; // 箱に追加する
            }
            return acc;
        }, 
        {} as Record<string, string> // 初期値は空の辞書型オブジェクト
    );
    // relationships
    const relationshipsObj = relationships.reduce((acc, item) => {
        if (item.chara) {
            acc[item.chara] = item.description;
        }
        return acc;
    }, {} as Record<string, string>);

    // 作品との紐づけ用
    const [selectedWorkIds, setSelectedWorkIds] = useState<string[]>([]);
    const [allWorks, setAllWorks] = useState<any[]>([]);

    // =========================
    const searchParams = useSearchParams(); // URL解析用
    const charaId = searchParams.get('id'); // URLから?id=xxxの値を取り出す

    // 編集対象の作品を表示
    useEffect(() => {
        if (!charaId) return;

        const fetchCharaData = async() => {
            // 全作品リストを取得
            const { data: workData, error: workError } = await supabase
                .from('works')
                .select('id, title, default_custom_keys');
            
            if (workError) {
                console.error("作品取得エラー:", workError);
            } else {
                setAllWorks(workData);
            }
                
            // キャラデータを取得
            const { data, error } = await supabase
                .from('characters')
                .select('*')
                .eq('id', charaId)
                .single(); // 1件だけ取得

            if (error) {
                console.error("取得エラー:", error);
                return;
            } 

            if (data) {
                // 取得したデータをそれぞれのStateにセットして表示
                setFormData({
                    name: data.name || '',
                    kana: data.kana || '',
                    real_name: data.real_name || '',
                    real_name_kana: data.real_name_kana || '',
                    gender: data.gender || '',
                    age: data.age || '',
                    real_age: data.real_age || '',
                    birthday: data.birthday || '',
                    height: data.height || '',
                    theme_color: data.theme_color || '',

                    first_person: data.first_person || '',
                    second_person: data.second_person || '',

                    introduction: data.introduction || '',
                    details: data.details || '',
                });

                if (data.likes) {
                    setLikes(data.likes.join('、'));
                }
                if (data.ldisikes) {
                    setDislikes(data.dislikes.join('、'));
                }
                if (data.skills) {
                    setSkills(data.skills.join('、'));
                }

                // JSONB（custom_fields）の復元
                if (data.custom_fields) {
                    const customArray = Object.entries(data.custom_fields).map(([term, description]) => ({
                        term,
                        description: description as string,
                    }));

                    if (customArray.length > 0) {
                        setCustomFields(customArray);
                    }
                }

                // JSONB（relationships）の復元
                if (data.relationships) {
                    const relationshipArray = Object.entries(data.relationships).map(([chara, description]) => ({
                        chara,
                        description: description as string,
                    }));
                    if (relationshipArray.length > 0) {
                        setRelationships(relationshipArray);
                    }
                }

                // 中間テーブルから「このキャラが所属している作品ID」を取得
                const { data: relationData } = await supabase
                    .from('character_works')
                    .select('work_id')
                    .eq('character_id', charaId);
                
                if (relationData) {
                    setSelectedWorkIds(relationData.map(r => r.work_id));
                }
            }
        };
        fetchCharaData();
    }, [charaId]); // charaIdが変わったときに実行


    // =============================
    // 選んだ作品のカスタム項目を自動連動
    const handleWorkChange = (workId: string) => {
        let nextSelectedWorkIds = [...selectedWorkIds];

        if (nextSelectedWorkIds.includes(workId)) {
            nextSelectedWorkIds = nextSelectedWorkIds.filter(id => id !== workId);
        } else {
            nextSelectedWorkIds.push(workId);
        }

        // 今チェックが外された作品のカスタム項目を重複なしで全て集める
        const removedWorkIds = selectedWorkIds.filter(id => !nextSelectedWorkIds.includes(id));
        const removedKeysSet = new Set<string>();
        removedWorkIds.forEach(id => {
            const targetWork = allWorks.find(w => w.id === id);
            if (targetWork && targetWork.default_custom_keys) {
                targetWork.default_custom_keys.forEach((key: string) => {
                    removedKeysSet.add(key);
                });
            }
        })
        
        setSelectedWorkIds(nextSelectedWorkIds);

        // 現在選択中の全作品のカスタム項目を重複なしで全て集める
        const activeDefaultKeysSet = new Set<string>();
        nextSelectedWorkIds.forEach(id => {
            const targetWork = allWorks.find(w => w.id === id);
            if (targetWork && targetWork.default_custom_keys) {
                targetWork.default_custom_keys.forEach((key: string) => {
                    activeDefaultKeysSet.add(key);
                });
            }
        });

        // 現在入力されているカスタム項目の値（description）を一時的に保存しておく
        const currentValuesMap = new Map<string, string>();
        customFields.forEach(field => {
            if (field.term) {
                currentValuesMap.set(field.term, field.description);
            }
        });

        // 新しいカスタム項目のリストを組み立てる
        const newFields: CustomItem[] = [];

        // アクティブなデフォルト追加項目（と説明文）を順に追加
        activeDefaultKeysSet.forEach(key => {
            newFields.push({
                term: key,
                description: currentValuesMap.get(key) || '',
            });
        });

        // デフォルト項目の他に手動で追加されたもの、削除した項目のうち他のアクティブな作品も持っている項目があれば残す
        currentValuesMap.forEach((desc, term) => {
            // すでにアクティブセットに入っているものはすでに追加済みのためスキップ
            if (activeDefaultKeysSet.has(term)) return;

            // 削除された作品のデフォルト項目で他のアクティブ作品も持っていない項目は除外
            const isRemovedExclusiveKey = removedKeysSet.has(term) && !activeDefaultKeysSet.has(term);
            if (!isRemovedExclusiveKey) {
                newFields.push({
                    term,
                    description: desc
                });
            }
        });
        setCustomFields(newFields);
    };

    // =============================
    // Submitした（編集完了ボタンが押された）ときの処理
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault(); // フォームのデフォルトの送信動作（リロード）をキャンセルする

        const { error } = await supabase
            .from('characters')
            .update(
                { 
                    ...sanitizedFormData, // 変換済みのデータを使う,

                    likes: likesArray,
                    dislikes: dislikesArray,
                    skills: skillsArray,

                    custom_fields: customObj,
                    relationships: relationshipsObj,                    
                }
            )
            .eq('id', charaId);

        // 中間テーブルのデータ更新
        // 一旦全削除して再登録
        await supabase
            .from('character_works')
            .delete()
            .eq('character_id', charaId);
        if (selectedWorkIds.length > 0) {
            const inserRelations = selectedWorkIds.map(workId => ({
                character_id: charaId,
                work_id: workId,
            }));
            await supabase
                .from('character_works')
                .insert(inserRelations);
        }
        
        if (error) {
            console.error('保存エラー:', error.message);
        } else {
            console.log('保存成功!');
        }

    };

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
    // 配列
    const handleChangeLikes = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setLikes(e.target.value);
    };
    const handleChangeDislikes = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDislikes(e.target.value);
    };
    const handleChangeSkills = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setSkills(e.target.value);
    };
    // JSONB
    // custom_fieldsの追加・変更・削除
    const handleAddCustomField = () => {
        setCustomFields([
            ...customFields,
            { term: '', description: ''} // 新しい空っぽの行を1個追加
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
    // relationships
    const handleAddRelationship = () => {
        setRelationships([
            ...relationships,
            { chara: '', description: ''} // 新しい空っぽの行を1個追加
        ]);
    };
    const handleRelationshipChange = (index: number, field: 'chara' | 'description', value: string) => {
        const updated = [...relationships];
        updated[index][field] = value;
        setRelationships(updated);
    };
    const handleRemoveRelationship = (index: number) => {
        setRelationships(relationships.filter((_, i) => i !== index));
    };
    
    // ==============================
    // キャラ一覧に戻る
    // ==============================
    const BackToCharasPage = () => {
        router.push(`/characters`);
    };

    return (
        <main style={{ padding: '20px' }}>
            <h1>キャラクター編集（ID: {charaId}）</h1>
            <form onSubmit={handleSubmit}>
                <label>
                    名前 (name):
                    <input type="text" name="name" value={formData.name} onChange={handleChange} />
                </label>
                <br />
                <label>
                    読み (kana):
                    <input type="text" name="kana" value={formData.kana} onChange={handleChange} />
                </label>
                <br />
                <label>
                    本名 (real_name):
                    <input type="text" name="real_name" value={formData.real_name} onChange={handleChange} />
                </label>
                <br />
                <label>
                    本名読み (real_name_kana):
                    <input type="text" name="real_name_kana" value={formData.real_name_kana} onChange={handleChange} />
                </label>
                <br />
                <label>
                    性別 (gender):
                    <input type="text" name="gender" value={formData.gender} onChange={handleChange} />
                </label>
                <br />
                <label>
                    年齢 (age):
                    <input type="text" name="age" value={formData.age} onChange={handleChange} />
                </label>
                <br />
                <label>
                    実年齢 (real_age):
                    <input type="text" name="real_age" value={formData.real_age} onChange={handleChange} />
                </label>
                <br />
                <label>
                    誕生日 (birthday):
                    <input type="text" name="birthday" value={formData.birthday} onChange={handleChange} />
                </label>
                <br />
                <label>
                    身長 (height):
                    <input type="text" name="height" value={formData.height} onChange={handleChange} />
                </label>
                <br />
                <label>
                    テーマカラー (theme_color):
                    <input type="text" name="theme_color" value={formData.theme_color} onChange={handleChange} />
                </label>
                <br />
                <label>
                    一人称 (first_person):
                    <input type="text" name="first_person" value={formData.first_person} onChange={handleChange} />
                </label>
                <br />
                <label>
                    二人称 (second_person):
                    <input type="text" name="second_person" value={formData.second_person} onChange={handleChange} />
                </label>
                <br />
                <label>
                    紹介文 (introduction):
                    <textarea name="introduction" value={formData.introduction} onChange={handleChange} />
                </label>
                <br />
                <label>
                    詳細 (details):
                    <textarea name="details" value={formData.details} onChange={handleChange} />
                </label>
                <br />

                {/* 配列系テキスト (「、」区切り) */}
                <label>
                    好きなもの (likes - 「、」区切り):
                    <input type="text" value={likes} onChange={handleChangeLikes} />
                </label>
                <br />
                <label>
                    嫌いなもの (dislikes - 「、」区切り):
                    <input type="text" value={dislikes} onChange={handleChangeDislikes} />
                </label>
                <br />
                <label>
                    スキル (skills - 「、」区切り):
                    <input type="text" value={skills} onChange={handleChangeSkills} />
                </label>
                <br />

                {/* カスタムフィールド (JSONB) */}
                <fieldset>
                    <legend>カスタムフィールド (Custom Fields)</legend>
                    {customFields.map((item, index) => (
                        <div key={index} style={{ marginBottom: '10px' }}>
                            <input
                                type="text"
                                placeholder="項目名"
                                value={item.term}
                                onChange={(e) => handleCustomFieldChange(index, 'term', e.target.value)}
                            />
                            {' : '}
                            <input
                                type="text"
                                placeholder="内容"
                                value={item.description}
                                onChange={(e) => handleCustomFieldChange(index, 'description', e.target.value)}
                            />
                            <button type="button" onClick={() => handleRemoveCustomField(index)} style={{ marginLeft: '8px' }}>
                                削除
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={handleAddCustomField}>
                        + 項目を追加
                    </button>
                </fieldset>
                <br />

                {/* 人間関係 (Relationships) */}
                <fieldset>
                    <legend>人間関係・関係性 (Relationships)</legend>
                    {relationships.map((item, index) => (
                        <div key={index} style={{ marginBottom: '10px' }}>
                            <input
                                type="text"
                                placeholder="相手のキャラクター名"
                                value={item.chara}
                                onChange={(e) => handleRelationshipChange(index, 'chara', e.target.value)}
                            />
                            {' : '}
                            <input
                                type="text"
                                placeholder="関係性の説明"
                                value={item.description}
                                onChange={(e) => handleRelationshipChange(index, 'description', e.target.value)}
                            />
                            <button type="button" onClick={() => handleRemoveRelationship(index)} style={{ marginLeft: '8px' }}>
                                削除
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={handleAddRelationship}>
                        + 関係性を追加
                    </button>
                </fieldset>
                <br />

                {/* 登場作品の選択セクション */}
                <fieldset>
                    <legend>登場作品 (Works)</legend>
                    {allWorks.map(work => (
                        <label key={work.id} style={{ display: 'block', marginBottom: '5px' }}>
                            <input
                                type="checkbox"
                                checked={selectedWorkIds.includes(work.id)}
                                onChange={() => handleWorkChange(work.id)}
                            />
                            {work.title}
                        </label>
                    ))}
                </fieldset>
                <br />

                <input type="submit" value="Submit" />
            </form>

            <button type="button" onClick={BackToCharasPage}>
                キャラ一覧へ戻る
            </button>
        </main>
    );
};


export default function CreageWorkPage() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <CreateCharaForm />
        </Suspense>
    );
}