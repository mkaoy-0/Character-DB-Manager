'use client';

import React, { useRef } from 'react';
import { useImageUpload } from '@/hooks/useImageUpload';

interface ImageGalleryProps {
    mode?: 'main' | 'sub';
    initialUrls?: string[];
    readonly?: boolean;
    onImagesChange?: (urls: string[]) => void;
    itemClassName?: string; // 親側で各画像の大きさを指定（例: "w-28 h-28" や "w-32 h-32" など）
}

export default function ImageGallery({
    mode = 'sub',
    initialUrls = [],
    readonly = false,
    onImagesChange,
    itemClassName = "w-32 h-32 rounded-xl border border-gray-200 shadow-sm bg-white overflow-hidden" 
}: ImageGalleryProps) {
    const safeInitialUrls = Array.isArray(initialUrls) ? initialUrls : [];
    const [image_urls, setImage_urls] = React.useState<string[]>(safeInitialUrls);
    const fileInputRef = useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (Array.isArray(initialUrls)) {
            setImage_urls(initialUrls);
        }
    }, [initialUrls]);

    // アップロード＆ドラッグ＆ドロップ用カスタムフック
    const { uploading, isDragging, handleUpload, dragHandlers } = useImageUpload((newUrl) => {
        const updatedUrls = [...image_urls, newUrl];
        setImage_urls(updatedUrls);
        if (onImagesChange) onImagesChange(updatedUrls);
    });

    const handleRemoveImage = (indexToRemove: number) => {
        if (readonly || !onImagesChange) return;
        const updatedUrls = image_urls.filter((_, index) => index !== indexToRemove);
        setImage_urls(updatedUrls);
        onImagesChange(updatedUrls);
    };

    const handleSetMain = (targetIndex: number) => {
        if (readonly || !onImagesChange || targetIndex === 0) return;
        const updated = [...image_urls];
        const [target] = updated.splice(targetIndex, 1);
        updated.unshift(target);

        setImage_urls(updated);
        onImagesChange(updated);
    };

    // ==========================================
    // 1表示専用モード（readonly === true）
    // ==========================================
    if (readonly) {
        if (mode === 'main') {
            const hasRealMain = image_urls.length > 0;
            const mainImage = hasRealMain ? image_urls[0] : '/no-image.png';
            return (
                // 表示モードのメイン画像だけは「見切れないように最大化 (object-contain)」
                <div className={`relative flex items-center justify-center ${itemClassName}`}>
                    <img src={mainImage} alt="メイン画像" className="w-full h-full object-contain" />
                </div>
            );
        } else {
            const subImages = image_urls.slice(1);
            return (
                <div className="flex flex-wrap gap-4 items-center">
                    {subImages.map((url, i) => (
                        <div key={i + 1} className={`relative flex items-center justify-center ${itemClassName}`}>
                            {/* 表示モードのサブ画像は object-cover */}
                            <img src={url} alt={`サブ画像 ${i + 1}`} className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
            );
        }
    }

    // ==========================================
    // 2. 編集モード（readonly === false：メインとサブを統合）
    // ==========================================
    return (
        <div
            {...dragHandlers}
            className="relative"
        >
            {/* ドラッグ＆ドロップ用オーバーレイ */}
            {isDragging && (
                <div className="absolute inset-0 bg-indigo-600/25 backdrop-blur-sm border-4 border-dashed border-indigo-600 z-50 flex items-center justify-center pointer-events-none rounded-2xl">
                    <p className="text-xl font-bold text-indigo-900 bg-white px-6 py-3 rounded-full shadow-lg">
                        ここに画像をドロップ！
                    </p>
                </div>
            )}

            <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                accept="image/*"
                className="hidden"
            />

            <div className="flex flex-wrap gap-4 items-center">
                {image_urls.map((url, index) => {
                    const isMain = index === 0;
                    return (
                        <div
                            key={index}
                            // 親から渡された（またはデフォルトの）サイズをここに適用
                            className={`relative rounded-xl overflow-hidden border shadow-sm group shrink-0 bg-white flex flex-col ${itemClassName} ${isMain ? 'border-indigo-500 ring-2 ring-indigo-500/20 ring-offset-1' : 'border-gray-200'
                                }`}
                        >
                            <div className="relative flex-1 overflow-hidden">
                                {/* 編集モード時はメインも含めてすべて object-cover（見切れても最大化） */}
                                <img src={url} alt={isMain ? 'メイン画像' : `サブ画像 ${index}`} className="w-full h-full object-cover" />

                                {/* メインバッジ */}
                                {isMain && (
                                    <span className="absolute top-1 left-1 bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                                        メイン
                                    </span>
                                )}

                                {/* 削除ボタン */}
                                {onImagesChange && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveImage(index)}
                                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-80 hover:opacity-100 transition-opacity shadow"
                                        title="削除"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>

                            {/* サブ画像の場合のみ「メインに設定」ボタンを表示 */}
                            {!isMain && onImagesChange && (
                                <button
                                    type="button"
                                    onClick={() => handleSetMain(index)}
                                    className="bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600 text-gray-700 text-[10px] font-medium py-1 text-center border-t border-gray-100 transition-colors"
                                >
                                    メインに設定
                                </button>
                            )}
                        </div>
                    );
                })}

                {/* 画像追加ボタン */}
                <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer bg-gray-50 hover:border-indigo-500 transition-colors text-gray-400 hover:text-indigo-500 shrink-0 ${itemClassName}`}
                >
                    <span className="text-2xl">+</span>
                    <span className="text-[10px] font-medium">{uploading ? '送信中...' : '画像追加'}</span>
                </div>
            </div>

            <p className="text-xs text-gray-400 mt-2">
                エリア内にドラッグ＆ドロップして画像を追加できます。先頭の画像がメインになります。
            </p>
        </div>
    );
}