// src/app/services/characterService.ts
// supabaseとの通信
// キャラ関連で呼び出す処理

import { supabase } from "@/lib/supabase";
import { CharacterWritePayload } from "@/app/types/dataTypes";
import {
    invalidateCharactersCache,
    invalidateWorkCharactersCache,
} from "@/app/hooks/dataCache";

// ========================
// 取得処理
// ========================
// 指定したIDのキャラデータを取得
export async function fetchCharacterById(charaId: string) {
    const { data, error } = await supabase
        .from('characters')
        .select('*')
        .eq('id', charaId)
        .single();

    if (error) {
        console.error("キャラ取得エラー:", error.message);
        return null;
    }
    return data;
}

// 全作品のIDとカスタム項目を取得
export async function fetchAllWorksOfDefaultCustomFields() {
    const { data, error } = await supabase
        .from('works')
        .select('id, title, kana, default_custom_keys');

    if (error) {
        console.error("全作品タイトル・カスタム項目取得エラー:", error.message);
        return null;
    }
    return data;
}

// 全作品のIDとタイトルとかなと略称を取得
export async function fetchAllWorksOfAbbreviation() {
    const { data, error } = await supabase
        .from('works')
        .select('id, title, kana, abbreviation');

    if (error) {
        console.error("全作品タイトル・略称取得エラー:", error.message);
        throw error;
    }
    return data;
}

// 中間テーブル
export async function fetchWorkIdByCharaId(charaId: string) {
    const { data, error } = await supabase
        .from('character_works')
        .select('work_id')
        .eq('character_id', charaId);
    if (error) {
        console.error("紐づいている作品取得エラー:", error.message);
        return null;
    }
    return data;
}

// ----------------------
// 全キャラ取得

// ID、名前、画像URLのみ取得
export async function fetchAllCharaOfIdNameImage() {
    const { data, error } = await supabase
        .from('characters')
        .select('id, name, kana, image_urls');
    if (error) {
        console.error("全キャラ取得エラー:", error.message);
        throw error;
    }
    return data;
}

// 一覧表示用全列取得
export async function fetchAllChara() {
    const { data, error } = await supabase
        .from('characters')
        .select('*');
    if (error) {
        console.error("全キャラ取得エラー:", error.message);
        throw error;
    }
    return data;
}

// 中間テーブル全取得
export async function fetchAllCharaWorks() {
    const { data, error } = await supabase
        .from('character_works')
        .select('*');
    if (error) {
        console.error("中間テーブル取得エラー:", error.message);
        return null;
    }
    return data;
}

// ========================
// 更新処理
// ========================
// 指定IDのキャラデータを更新
export async function updateChara(charaId: string, updateData: CharacterWritePayload) {
    const realAge = updateData.real_age === "" ? updateData.age : updateData.real_age;

    const { data, error } = await supabase
        .from('characters')
        .update({
            ...updateData,
            real_age: realAge,
        })
        .eq('id', charaId);

    if (error) {
        console.error("保存エラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
    return data;
}

// =======================
// 指定IDのキャラとそれに紐づく作品全てのIDを中間テーブルに登録
// =======================
export async function insertChara_WorkByCharaId(charaId: string, workIds: string[]) {
    await deleteChara_WorksByCharaId(charaId);

    if (workIds.length > 0) {
        const relations = workIds.map(w => ({
            character_id: charaId,
            work_id: w
        }));
        const { error: insertError } = await supabase
            .from('character_works')
            .insert(relations);
        if (insertError) {
            console.error("中間テーブル一括登録エラー:", insertError.message);
            throw insertError;
        }
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
}

// ============================
// キャラ削除
export async function deleteChara(charaId: string) {
    const { error } = await supabase
        .from('characters')
        .delete()
        .eq('id', charaId);

    if (error) {
        console.error("キャラ削除エラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
}

// 中間テーブル削除
export async function deleteChara_WorksByCharaId(charaId: string) {
    const { error } = await supabase
        .from('character_works')
        .delete()
        .eq('character_id', charaId);
    if (error) {
        console.error("キャラ紐づけ削除エラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
}

// ========================
// 新規作成処理
// ========================
// 新規キャラ作成
export async function createCharacter(createData: CharacterWritePayload): Promise<string> {
    const { data, error } = await supabase
        .from('characters')
        .insert(createData)
        .select('id')
        .single();

    if (error) {
        console.error("新規作成エラー:", error.message);
        throw error;
    }

    if (!data?.id) {
        throw new Error("作成されたキャラのIDを取得できませんでした");
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
    return String(data.id);
}