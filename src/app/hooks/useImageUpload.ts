// src/app/hooks/useImageUpload.ts

import { useState, useCallback } from 'react';
import type { Area } from 'react-easy-crop';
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

// 公開URL（またはファイルパス）から 'images' バケット内のパスを取り出す
function extractStoragePathFromUrl(urlOrPath: string, bucketName = 'images'): string | null {
    if (!urlOrPath) return null;

    // すでにファイル名／パス形式ならそのまま返す
    if (!urlOrPath.startsWith('http://') && !urlOrPath.startsWith('https://')) {
        return urlOrPath.replace(/^\/+/, '');
    }

    try {
        const parsed = new URL(urlOrPath);
        const marker = `/storage/v1/object/public/${bucketName}/`;
        const idx = parsed.pathname.indexOf(marker);
        if (idx !== -1) {
            return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
        }
        return null;
    } catch {
        return null;
    }
}

// Supabase Storage から画像を削除する本体（単一URL・複数URLどちらにも対応）
export async function deleteImagesFromSupabase(urlsOrPaths: string | string[]): Promise<void> {
    const list = Array.isArray(urlsOrPaths) ? urlsOrPaths : [urlsOrPaths];
    const paths = list
        .map((item) => extractStoragePathFromUrl(item, 'images'))
        .filter((p): p is string => Boolean(p));

    if (paths.length === 0) return;

    const { error } = await supabase.storage
        .from('images')
        .remove(paths);

    if (error) {
        console.error('画像削除エラー:', error.message);
        throw error;
    }
}

// ==========================================
// トリミング共通処理（Canvas切り抜き ＋ Supabaseアップロード）
// ==========================================

function loadImageElement(source: string | File): Promise<{ img: HTMLImageElement; revokeUrl?: string }> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        let revokeUrl: string | undefined;

        if (typeof source === 'string') {
            img.crossOrigin = 'anonymous';
            img.src = source;
        } else {
            revokeUrl = URL.createObjectURL(source);
            img.src = revokeUrl;
        }

        img.onload = () => resolve({ img, revokeUrl });
        img.onerror = (err) => {
            if (revokeUrl) URL.revokeObjectURL(revokeUrl);
            reject(err);
        };
    });
}

export async function cropImageToFile(
    source: string | File,
    croppedAreaPixels: Area,
    mimeType = 'image/png'
): Promise<File> {
    const { img, revokeUrl } = await loadImageElement(source);

    try {
        const canvas = document.createElement('canvas');
        const width = Math.max(1, Math.round(croppedAreaPixels.width));
        const height = Math.max(1, Math.round(croppedAreaPixels.height));
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Canvasコンテキストの取得に失敗しました');
        }

        ctx.drawImage(
            img,
            croppedAreaPixels.x,
            croppedAreaPixels.y,
            croppedAreaPixels.width,
            croppedAreaPixels.height,
            0,
            0,
            width,
            height
        );

        const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png';

        const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((result) => {
                if (result) {
                    resolve(result);
                } else {
                    reject(new Error('切り抜き画像の生成に失敗しました（CORS設定を確認してください）'));
                }
            }, mimeType);
        });

        return new File([blob], `cropped_${Date.now()}.${ext}`, { type: blob.type || mimeType });
    } finally {
        if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    }
}

export async function uploadCroppedImageToSupabase(
    source: string | File,
    croppedAreaPixels: Area
): Promise<string> {
    const file = await cropImageToFile(source, croppedAreaPixels, 'image/png');
    return uploadImageToSupabase(file);
}

// トリミングモーダルの状態と確定処理をまとめるフック
export function useImageCropper(onCroppedUploaded: (newUrl: string) => void) {
    const [cropTargetSrc, setCropTargetSrc] = useState<string | null>(null);
    const [isCropping, setIsCropping] = useState<boolean>(false);

    const openCropper = useCallback((source: string | File) => {
        if (typeof source === 'string') {
            setCropTargetSrc(source);
        } else {
            const objectUrl = URL.createObjectURL(source);
            setCropTargetSrc(objectUrl);
        }
    }, []);

    const closeCropper = useCallback(() => {
        if (cropTargetSrc && cropTargetSrc.startsWith('blob:')) {
            URL.revokeObjectURL(cropTargetSrc);
        }
        setCropTargetSrc(null);
    }, [cropTargetSrc]);

    const confirmCrop = useCallback(
        async (croppedAreaPixels: Area) => {
            if (!cropTargetSrc) return;
            try {
                setIsCropping(true);
                const newUrl = await uploadCroppedImageToSupabase(cropTargetSrc, croppedAreaPixels);
                closeCropper();
                onCroppedUploaded(newUrl);
            } catch (error: any) {
                alert(error.message || 'トリミング画像のアップロードに失敗しました');
            } finally {
                setIsCropping(false);
            }
        },
        [cropTargetSrc, closeCropper, onCroppedUploaded]
    );

    return {
        cropTargetSrc,
        isCropping,
        openCropper,
        closeCropper,
        confirmCrop,
    };
}

// =========================================
// ロード時と保存時のURL差分を抽出(削除対象のURL取得用）)
// =========================================
export function getRemovedImageUrls(
    initialUrls: (string | null | undefined)[],
    currentUrls: (string | null | undefined)[]
): string[] {
    const currentSet = new Set(
        currentUrls.filter((u): u is string => typeof u === 'string' && u.length > 0)
    );

    const removedSet = new Set<string>();
    for (const url of initialUrls) {
        if (typeof url === 'string' && url.length > 0 && !currentSet.has(url)) {
            removedSet.add(url);
        }
    }

    return Array.from(removedSet);
}