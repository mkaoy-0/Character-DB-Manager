// src/app/services/workService.ts
// supabaseとの通信
// 作品関連で呼び出す処理

import { supabase } from "@/lib/supabase";
import {
    invalidateCharactersCache,
    invalidateWorkCharactersCache,
    invalidateWorksCache,
} from "@/app/hooks/dataCache";
import { WorkWritePayload } from "../types/dataTypes";

// ========================
// 取得処理
// ========================
// 指定IDの作品情報を取得
export async function fetchWorkDataById(workId: string) {
    const { data, error } = await supabase
        .from('works')
        .select('*')
        .eq('id', workId)
        .single();
    if (error) {
        console.error("作品取得エラー:", error.message);
        throw error;
    }
    return data;
}

// 指定IDの作品に紐づいているキャラを全取得
export async function fetchCharasByWork(workId: string) {
    const { data, error } = await supabase
        .from('works')
        .select(`
            *,
            character_works (
                characters(id, name, kana, custom_fields, image_urls)
            )
        `)
        .eq('id', workId)
        .single();
    if (error) {
        console.error("作品に紐づいているキャラ取得エラー:", error.message);
        throw error;
    }
    return data;
}

// 全キャラ取得（紐づけ時の検索候補表示用）
export async function fetchAllCharaOfIdName() {
    const { data, error } = await supabase
        .from('characters')
        .select('id, name, kana, image_urls');
    if (error) {
        console.error("全キャラ取得エラー:", error.message);
        throw error;
    }
    return data;
}

// ---------------
// 全取得
export async function fetchAllWorks() {
    const { data, error } = await supabase
        .from('works')
        .select('*');
    if (error) {
        console.error("全作品取得エラー:", error.message);
        throw error;
    }
    return data;
}

// -------------------
// 削除
export async function deleteWork(workId: string) {
    const { error } = await supabase
        .from('works')
        .delete()
        .eq('id', workId);

    if (error) {
        console.error("作品削除エラー:", error.message);
        throw error;
    }

    invalidateWorksCache();
    invalidateWorkCharactersCache();
    invalidateCharactersCache();
}

// ========================
// 更新処理
// ========================
// 指定IDの作品データを更新
export async function updateWork(workId: string, updateData: WorkWritePayload) {
    const { data, error } = await supabase
        .from('works')
        .update(updateData)
        .eq('id', workId);

    if (error) {
        console.error("保存エラー:", error.message);
        throw error;
    }

    invalidateWorksCache();
    return data;
}

// ==============================
// キャラ追加の際、同じ名前のキャラが存在するか確認
export async function checkExistingCharaByName(newCharaName: string) {
    const { data: existingChara, error } = await supabase
        .from('characters')
        .select('id, custom_fields')
        .eq('name', newCharaName.trim())
        .maybeSingle();
    if (error) {
        console.error("同じキャラがDBに存在するかチェックエラー:", error.message);
        return { success: false, error: error.message };
    }
    return { success: true, existingChara };
}

// 作品側の操作によるキャラ追加（作成時点でカスタム項目キーを '' 初期化して登録）
export async function createNewCharaFromWorkPage(
    newCharaName: string,
    custom_keysArray: string[],
) {
    const initialCustomFields: Record<string, string> = {};
    custom_keysArray.forEach(key => {
        const trimmed = key.trim();
        if (trimmed) {
            initialCustomFields[trimmed] = '';
        }
    });

    const rawData = {
        name: newCharaName.trim(),
        custom_fields: initialCustomFields,
    };
    const { data, error } = await supabase
        .from('characters')
        .insert(rawData)
        .select('id')
        .single();
    if (error) {
        console.error("キャラ新規作成エラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    return data;
}

// 作品側の操作の際、キャラのカスタム項目を補完する
// 削除は行わない。既存キーの値も上書きしない。keysToAdd に含まれる未存在キーのみ '' で追加。
export async function updateCharaCustomFieldByWorkPage(
    charaId: string,
    customFields: Record<string, string>,
    keysToAdd: string[]
) {
    if (!Array.isArray(keysToAdd) || keysToAdd.length === 0) {
        return;
    }

    let hasChanges = false;
    const updatedFields: Record<string, string> = { ...(customFields ?? {}) };

    for (const rawKey of keysToAdd) {
        const key = typeof rawKey === "string" ? rawKey.trim() : "";
        if (!key) continue;
        if (!(key in updatedFields)) {
            updatedFields[key] = '';
            hasChanges = true;
        }
    }

    if (hasChanges) {
        const { error } = await supabase
            .from('characters')
            .update({ custom_fields: updatedFields })
            .eq('id', charaId);
        if (error) {
            console.error("キャラカスタム項目更新エラー:", error.message);
            throw error;
        }
        invalidateCharactersCache();
    }
}

// ==========================
// 中間テーブルに紐づけ
export async function insertChara_WorkByworkId(workId: string, charaId: string) {
    const { data, error } = await supabase
        .from('character_works')
        .upsert({
            work_id: workId,
            character_id: charaId,
        }, { onConflict: 'character_id, work_id' });
    if (error) {
        console.log("紐づけエラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
    return data;
}

// 中間テーブル削除
export async function deleteChara_WorksByWorkId(workId: string) {
    const { error } = await supabase
        .from('character_works')
        .delete()
        .eq('work_id', workId);
    if (error) {
        console.error("作品紐づけ削除エラー:", error.message);
        throw error;
    }

    invalidateCharactersCache();
    invalidateWorkCharactersCache();
}

// ========================
// 新規作成処理
// ========================
export async function createWork(createData: WorkWritePayload): Promise<string> {
    const { data, error } = await supabase
        .from('works')
        .insert(createData)
        .select('id')
        .single();

    if (error) {
        console.error("新規作成エラー:", error.message);
        throw error;
    }

    if (!data?.id) {
        throw new Error("作成された作品のIDを取得できませんでした");
    }

    invalidateWorksCache();
    return String(data.id);
}
