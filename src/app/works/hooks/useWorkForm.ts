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
    });

    // 配列
    const [default_custom_keys, setDefault_custom_keys] = useState<string>('');
    const splitArray = default_custom_keys.split('、');
    const trimArray = splitArray.map(k => k.trim()); // 前後の余計なスペース削除
    const custom_keysArray = trimArray.filter(k => k !== ''); // 空じゃなければ配列に入れる
    
    const [image_urls, setImage_urls] = useState<string>('');
    const imageArray = image_urls.split(',').map(k => k.trim()).filter(k => k !== '');

    /// JSONB (glossary) 
    // 送信直前にオブジェクト形式に組み立てる
    //const glossaryObj = glossaryTerm ? { [glossaryTerm]: glossaryDesc } : {};
    // リストみたいにして複数管理できるように
    const [glossaryList, setGlossaryList] = useState<GlossaryItem[]>([
        { term: '', description: '' }
    ]);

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
    const handleChangeCustomKeys = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDefault_custom_keys(e.target.value);
    };

    // =============================
    // JSONB (glossary) 
    // 新たな用語が追加されたとき（追加ボタンが押されたとき）
    const handleAddGlossaryRow = () => {
        setGlossaryList([
            ...glossaryList,
            { term: '', description: ''} // 新しい空っぽの行を1個追加
        ]);
    }
    // 行の文字が書き換わったときの処理
    const handleGlossaryChange = (index: number, field: 'term' | 'description', value: string) => {
        const updatedList = [...glossaryList]; // 今のリストをコピー
        updatedList[index][field] = value; // 指定された行の指定されたフィールドを更新
        setGlossaryList(updatedList); // 更新されたリストをセット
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

    // =============================
    // Submitした（編集完了ボタンが押された）ときの処理
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, charasInWork: any[], setIsLoading: Function) => {
        e.preventDefault(); // フォームのデフォルトの送信動作（リロード）をキャンセルする

        if (!workId) return;
        const updateData = {
            ...formData,
            default_custom_keys: custom_keysArray,
            image_urls: imageArray,
            glossary: glossaryObj,
        };
        try {
            setIsLoading(true);
            await workService.updateWork(workId, updateData);
        } catch (error) {
            alert("作品情報の保存エラー");
        } finally {
            setIsLoading(false);
        }

        // ------------
        // 紐づいているキャラのカスタム項目も更新（追加のみ）
        if (charasInWork && charasInWork.length > 0) {
            // 新しいデフォルト項目が足りてなければ追加
            for (const chara of charasInWork) {
                const currentFields: Record<string, string> = chara.custom_fields || {};
                try {
                    await workService.updateCharaCustomFieldByWorkPage(chara.id, currentFields, custom_keysArray);
                } catch (error) {
                    alert("キャラのカスタム項目更新エラー")
                }
            }
        }
        
        console.log("作品情報の保存と、紐づくキャラのカスタム項目更新（追加のみ）完了！");
    };

    return {
        formData,
        setFormData,
        default_custom_keys,
        setDefault_custom_keys,
        setImage_urls,
        glossaryList,
        setGlossaryList,
        custom_keysArray,
        handleChange,
        handleChangeCustomKeys,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleSubmit,
    };
}