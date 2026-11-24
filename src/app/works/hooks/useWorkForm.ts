// src/app/works/hooks/useWorkForm.ts

'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";

// 型定義
type GlossaryItem = {
    term: string; // 用語
    description: string; // 説明
};

export function useWorkForm(workId: string | null) {
    // 入力フォームのState
    // 単純なテキスト
    const [formData, setFormData] = useState({
        title: '',
        kana: '',
        release_date: '',
        synopsis: '',
        details: '',
        overview: '',
        logo: '',

        show_details: false,
        show_synopsis: true,
        show_overview: false,
    });

    // 配列
    const [default_custom_keys, setDefault_custom_keys] = useState<string>('');
    const splitArray = default_custom_keys.split('、');
    const trimArray = splitArray.map(k => k.trim()); // 前後の余計なスペース削除
    const custom_keysArray = trimArray.filter(k => k !== ''); // 空じゃなければ配列に入れる

    const [image_urls, setImage_urls] = useState<string[]>([]);

    const [created_at, setCreated_at] = useState<string>();
    const [updated_at, setUpdated_at] = useState<string>();

    /// JSONB (glossary) 
    // 送信直前にオブジェクト形式に組み立てる
    //const glossaryObj = glossaryTerm ? { [glossaryTerm]: glossaryDesc } : {};
    // リストみたいにして複数管理できるように
    const [glossaryList, setGlossaryList] = useState<GlossaryItem[]>([]);

    // =============================
    // 入力フォームの値が変更されるたびに呼び出される処理
    // 通常テキスト
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // 配列
    const handleChangeCustomKeys = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDefault_custom_keys(e.target.value);
    };

    // =============================
    // JSONB (glossary) 
    // 新たな用語が追加されたとき（追加ボタンが押されたとき）
    const handleAddGlossaryRow = () => {
        setGlossaryList((prev) => [
            { term: '', description: '' },
            ...prev,
        ]);
    };
    // 行の文字が書き換わったときの処理
    const handleGlossaryChange = (index: number, field: 'term' | 'description', value: string) => {
        setGlossaryList((prev) =>
            prev.map((item, idx) =>
                idx === index ? { ...item, [field]: value } : item
            )
        );
    };
    
    // 行が削除されたときの処理
    const handleDeleteGlossaryRow = (index: number) => {
        setGlossaryList((prev) => prev.filter((_, idx) => idx !== index));
    };

    // 送信直前に、リストをオブジェクトに変換する処理
    const glossaryObj = glossaryList.reduce(
        (acc, item) => {
            if (item.term) { // 用語名が空でなければ
                acc[item.term] = item.description; // 箱に追加する
            }
            return acc;
        },
        {} as Record<string, string> // 初期値は空の辞書型オブジェクト
    );

    // bool変更時
    const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: checked,
        }));
    };

    // =============================
    // Submitしたときの処理（新規作成 / 更新 共用）
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
        charasInWork: any[],
        setIsLoading: Function
    ): Promise<string | undefined> => {
        e.preventDefault();

        const payload = {
            ...formData,
            default_custom_keys: custom_keysArray,
            image_urls: image_urls,
            glossary: glossaryObj,
        };

        try {
            setIsLoading(true);

            // workId があれば更新、なければ新規作成して ID を取得
            let targetWorkId = workId;
            if (targetWorkId) {
                await workService.updateWork(targetWorkId, payload);
            } else {
                targetWorkId = await workService.createWork(payload);
            }

            if (!targetWorkId) {
                throw new Error("作品IDが確定できませんでした");
            }

            // 新規キャラをDB作成してID確定
            const resolvedCharas = await Promise.all(
                (charasInWork || []).map(async (chara: any) => {
                    if (!chara.id && chara.createPage) {
                        const created = await workService.createNewCharaFromWorkPage(
                            chara.name,
                            custom_keysArray
                        );
                        return {
                            ...chara,
                            id: created.id,
                            custom_fields: chara.custom_fields ?? {},
                        };
                    }
                    return chara;
                })
            );

            // IDを持つキャラのカスタム項目を更新（追加のみ）
            for (const chara of resolvedCharas) {
                if (!chara.id) continue;
                const currentFields: Record<string, string> = chara.custom_fields || {};
                try {
                    await workService.updateCharaCustomFieldByWorkPage(
                        chara.id,
                        currentFields,
                        custom_keysArray
                    );
                } catch (error) {
                    alert("キャラのカスタム項目更新エラー");
                }
            }

            // 中間テーブルを一度全削除してから、IDを持つキャラを再登録
            if (workId) {
                await workService.deleteChara_WorksByWorkId(targetWorkId);
            }
            for (const chara of resolvedCharas) {
                if (!chara.id) continue;
                await workService.insertChara_WorkByworkId(targetWorkId, chara.id);
            }

            console.log("作品情報・キャラ紐づけの一括保存完了！");
            return targetWorkId;
        } catch (error) {
            alert("作品情報の保存エラー");
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        formData,
        setFormData,
        default_custom_keys,
        setDefault_custom_keys,
        image_urls,
        setImage_urls,
        glossaryList,
        setGlossaryList,
        custom_keysArray,
        created_at,
        setCreated_at,
        updated_at,
        setUpdated_at,
        handleChange,
        handleChangeCustomKeys,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleDeleteGlossaryRow,
        handleToggleChange,
        handleSubmit,
    };
}