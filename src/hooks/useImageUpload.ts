import { useState } from 'react';
import { supabase } from '@/lib/supabase';

// Supabaseへのアップロード本体
export async function uploadImageToSupabase(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) {
        throw new Error('画像ファイルを選択してください');
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;

    const { error: storageError } = await supabase.storage
        .from('images')
        .upload(fileName, file);

    if (storageError) throw storageError;

    const { data: publicUrlData } = supabase.storage
        .from('images')
        .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
}

// ドラッグ＆ドロップ ＆ アップロードをまとめたカスタムフック
export function useImageUpload(onSuccess: (url: string) => void) {
    const [uploading, setUploading] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);

    // ファイルを受け取ってアップロードする共通処理
    const handleUpload = async (file: File) => {
        try {
            setUploading(true);
            const url = await uploadImageToSupabase(file);
            onSuccess(url);
        } catch (error: any) {
            alert(error.message || '画像のアップロードに失敗しました');
        } finally {
            setUploading(false);
        }
    };

    // ドラッグ＆ドロップ用のイベントハンドラー（任意の要素の props にそのまま渡せる）
    const dragHandlers = {
        onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
        },
        onDragLeave: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
        },
        onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);

            if (e.dataTransfer && e.dataTransfer.files.length > 0) {
                handleUpload(e.dataTransfer.files[0]);
            }
        },
    };

    return {
        uploading,
        isDragging,
        handleUpload,
        dragHandlers,
    };
}