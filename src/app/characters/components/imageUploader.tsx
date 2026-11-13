'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

interface ImageGalleryProps {
    mode: 'main' | 'sub';
    initialUrls?: string[];
    readonly?: boolean; // true にすると「見る専用（表示ページ用）」になる
    onImagesChange?: (urls: string[]) => void; // readonlyのときは不要なのでオプショナルに
}

export default function ImageGallery({ mode, initialUrls = [], readonly = false, onImagesChange }: ImageGalleryProps) {
    const safeInitialUrls = Array.isArray(initialUrls) ? initialUrls : [];
    const [image_urls, setImage_urls] = useState<string[]>(safeInitialUrls);
    const [uploading, setUploading] = useState<boolean>(false);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (Array.isArray(initialUrls)) {
            setImage_urls(initialUrls);
        }
    }, [initialUrls]);

    // --- アップロード処理（編集時のみ） ---
    const handleFileUpload = async (file: File) => {
        if (readonly || !onImagesChange) return;
        
        if (!file.type.startsWith('image/')) {
            alert('画像ファイルを選択してください');
            return;
        }

        try {
            setUploading(true);
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;

            const { error: storageError } = await supabase.storage
                .from('images')
                .upload(fileName, file);

            if (storageError) throw storageError;

            const { data: publicUrlData } = supabase.storage
                .from('images')
                .getPublicUrl(fileName);

            const newUrl = publicUrlData.publicUrl;
            const updatedUrls = [...image_urls, newUrl];

            setImage_urls(updatedUrls);
            onImagesChange(updatedUrls);
        } catch (error: any) {
            console.error('アップロードエラー:', error.message);
            alert('画像のアップロードに失敗しました');
        } finally {
            setUploading(false);
        }
    };

    // --- 削除処理（編集時のみ） ---
    const handleRemoveImage = (indexToRemove: number) => {
        if (readonly || !onImagesChange) return;
        const updatedUrls = image_urls.filter((_, index) => index !== indexToRemove);
        setImage_urls(updatedUrls);
        onImagesChange(updatedUrls);
    };

    // --- メインに設定（編集時のみ） ---
    const handleSetMain = (subIndex: number) => {
        if (readonly || !onImagesChange) return;
        const targetIndex = subIndex + 1;
        const updated = [...image_urls];

        const temp = updated[0];
        updated[0] = updated[targetIndex];
        updated[targetIndex] = temp;

        setImage_urls(updated);
        onImagesChange(updated);
    };

    // ドラッグ＆ドロップ（編集モードのサブ画像側でのみ有効）
    useEffect(() => {
        if (readonly || mode !== 'sub') return;

        const handleDragOver = (e: DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
        };

        const handleDragLeave = (e: DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.clientX === 0 && e.clientY === 0) {
                setIsDragging(false);
            }
        };

        const handleDrop = (e: DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
            if (e.dataTransfer && e.dataTransfer.files.length > 0) {
                handleFileUpload(e.dataTransfer.files[0]);
            }
        };

        window.addEventListener('dragover', handleDragOver);
        window.addEventListener('dragleave', handleDragLeave);
        window.addEventListener('drop', handleDrop);
        return () => {
            window.removeEventListener('dragover', handleDragOver);
            window.removeEventListener('dragleave', handleDragLeave);
            window.removeEventListener('drop', handleDrop);
        };
    }, [image_urls, mode, readonly]);

    // ==========================================
    // メイン画像モード
    // ==========================================
    if (mode === 'main') {
        const hasRealMain = image_urls.length > 0;
        const mainImage = hasRealMain ? image_urls[0] : '/no-image.png';

        return (
            <div>
                <div className="relative w-40 h-40 rounded-2xl overflow-hidden bg-slate-100 flex items-center justify-center group">
                    <img src={mainImage} alt="メイン画像" className="w-full h-full object-cover" />

                    {/* 編集モードかつ、本物のメイン画像があるときだけ削除ボタンを表示 */}
                    {!readonly && hasRealMain && onImagesChange && (
                        <button
                            type="button"
                            onClick={() => handleRemoveImage(0)}
                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center text-xs shadow hover:bg-red-700 transition-colors"
                            title="メイン画像を削除"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // ==========================================
    // サブ画像モード
    // ==========================================
    const subImages = image_urls.slice(1);

    return (
        <div>
            {/* ドラッグ＆ドロップ用オーバーレイ（編集時のみ） */}
            {!readonly && isDragging && (
                <div className="fixed inset-0 bg-indigo-600/25 backdrop-blur-sm border-4 border-dashed border-indigo-600 z-50 flex items-center justify-center pointer-events-none">
                    <p className="text-xl font-bold text-indigo-900 bg-white px-6 py-3 rounded-full shadow-lg">
                        ここに画像をドロップ！
                    </p>
                </div>
            )}

            <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                accept="image/*"
                className="hidden"
            />

            <div className="flex flex-wrap gap-4 items-center">
                {subImages.map((url, subIndex) => (
                    <div key={subIndex + 1} className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 shadow-sm group shrink-0 bg-white flex flex-col">
                        <div className="relative flex-1 overflow-hidden">
                            <img src={url} alt={`サブ画像 ${subIndex + 1}`} className="w-full h-full object-cover" />
                            
                            {/* 削除ボタン（編集時のみ） */}
                            {!readonly && onImagesChange && (
                                <button
                                    type="button"
                                    onClick={() => handleRemoveImage(subIndex + 1)}
                                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-80 hover:opacity-100 transition-opacity"
                                    title="削除"
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* メインに設定ボタン（編集時のみ） */}
                        {!readonly && onImagesChange && (
                            <button
                                type="button"
                                onClick={() => handleSetMain(subIndex)}
                                className="bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600 text-gray-700 text-[10px] font-medium py-1 text-center border-t border-gray-100 transition-colors"
                            >
                                メインに設定
                            </button>
                        )}
                    </div>
                ))}

                {/* 画像追加ボタン（編集時のみ表示） */}
                {!readonly && (
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer bg-gray-50 hover:border-indigo-500 transition-colors text-gray-400 hover:text-indigo-500 shrink-0"
                    >
                        <span className="text-2xl">+</span>
                        <span className="text-[10px] font-medium">{uploading ? '送信中...' : '画像追加'}</span>
                    </div>
                )}
            </div>
            {!readonly && <p className="text-xs text-gray-400 mt-2">画面のどこにでもドラッグ＆ドロップして画像を追加できます</p>}
        </div>
    );
}