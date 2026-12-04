// src/app/components/imageGallery.tsx

'use client';

import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useImageUpload, useImageCropper } from '@/app/hooks/useImageUpload';
import ImageCropModal, { CropStyleConfig } from '@/app/components/ImageCropModal';
import ConfirmModal from '@/app/components/ConfirmModal';

interface ImageGalleryProps {
    mode?: 'main' | 'sub';
    initialUrls?: string[];
    readonly?: boolean;
    onImagesChange?: (urls: string[]) => void;
    itemClassName?: string;
    cropStyle?: CropStyleConfig;
}

export default function ImageGallery({
    mode = 'sub',
    initialUrls = [],
    readonly = false,
    onImagesChange,
    itemClassName = "w-32 h-32 rounded-xl border border-gray-200 shadow-sm bg-white overflow-hidden",
    cropStyle,
}: ImageGalleryProps) {
    const safeInitialUrls = Array.isArray(initialUrls) ? initialUrls : [];
    const [image_urls, setImage_urls] = React.useState<string[]>(safeInitialUrls);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 削除確認モーダル用のステート
    const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

    // トリミング対象のインデックス
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    // 画像拡大プレビュー用のステート（表示用モードでのみ使用）
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    // SSR対策用のマウント状態
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    // プレビュー表示中の背景スクロール禁止制御
    useEffect(() => {
        if (previewUrl) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [previewUrl]);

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

    // トリミング用フック（確定時に該当インデックスのURLを差し替え）
    const {
        cropTargetSrc,
        isCropping,
        openCropper,
        closeCropper,
        confirmCrop,
    } = useImageCropper((newUrl) => {
        if (editingIndex === null) return;
        const updatedUrls = [...image_urls];
        updatedUrls[editingIndex] = newUrl;
        setImage_urls(updatedUrls);
        if (onImagesChange) onImagesChange(updatedUrls);
        setEditingIndex(null);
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
    // 表示専用モード（readonly === true）
    // ==========================================
    if (readonly) {
        let content;
        if (mode === 'main') {
            const hasRealMain = image_urls.length > 0;
            const mainImage = hasRealMain ? image_urls[0] : '/no-image.png';
            content = (
                <div
                    className={`relative flex items-center justify-center cursor-pointer ${itemClassName}`}
                    onClick={() => setPreviewUrl(mainImage)}
                >
                    <img src={mainImage} alt="メイン画像" className="w-full h-full object-contain" />
                </div>
            );
        } else {
            const subImages = image_urls.slice(1);
            content = (
                <div className="flex flex-wrap gap-4 items-center">
                    {subImages.map((url, i) => (
                        <div
                            key={i + 1}
                            className={`relative flex items-center justify-center cursor-pointer ${itemClassName}`}
                            onClick={() => setPreviewUrl(url)}
                        >
                            <img src={url} alt={`サブ画像 ${i + 1}`} className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
            );
        }

        return (
            <>
                {content}
                {renderPreviewModal()}
            </>
        );
    }

    // ==========================================
    // 編集モード（readonly === false）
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
                            className={`relative rounded-xl overflow-hidden border shadow-sm group shrink-0 bg-white flex flex-col ${itemClassName} ${isMain ? 'border-indigo-500 ring-2 ring-indigo-500/20 ring-offset-1' : 'border-gray-200'
                                }`}
                        >
                            <div className="relative flex-1 overflow-hidden">
                                <img src={url} alt={isMain ? 'メイン画像' : `サブ画像 ${index}`} className="w-full h-full object-cover" />

                                {/* メインバッジ */}
                                {isMain && (
                                    <span className="absolute top-1 left-1 bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none">
                                        メイン
                                    </span>
                                )}

                                {/* トリミングボタン（×の隣）＆ 削除ボタン */}
                                {onImagesChange && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingIndex(index);
                                                openCropper(url);
                                            }}
                                            className="absolute top-1 right-7 bg-slate-800/85 hover:bg-indigo-600 text-white rounded-full px-1.5 h-5 flex items-center justify-center text-[9px] font-medium opacity-85 hover:opacity-100 transition-colors shadow cursor-pointer"
                                            title="トリミング"
                                        >
                                            切抜
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteIndex(index)}
                                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-80 hover:opacity-100 transition-opacity shadow cursor-pointer"
                                            title="削除"
                                        >
                                            ✕
                                        </button>
                                    </>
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

            {/* トリミングモーダル */}
            <ImageCropModal
                isOpen={Boolean(cropTargetSrc)}
                imageSrc={cropTargetSrc}
                isSubmitting={isCropping}
                onConfirm={confirmCrop}
                onCancel={() => {
                    closeCropper();
                    setEditingIndex(null);
                }}
                cropStyle={cropStyle}
            />

            {/* 削除確認モーダル */}
            <ConfirmModal
                isOpen={deleteIndex !== null}
                title="画像の削除"
                message="この画像を削除しますか？"
                onConfirm={() => {
                    if (deleteIndex !== null) {
                        handleRemoveImage(deleteIndex);
                    }
                    setDeleteIndex(null);
                }}
                onCancel={() => setDeleteIndex(null)}
            />
        </div>
    );

    function renderPreviewModal() {
        if (!previewUrl || !mounted) return null;

        return createPortal(
            <div
                className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
                onClick={() => setPreviewUrl(null)}
            >
                <div className="relative max-w-5xl max-h-[90vh] w-full flex items-center justify-center p-2">
                    <img
                        src={previewUrl}
                        alt="拡大プレビュー"
                        className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl bg-black/20"
                    />
                    <button
                        type="button"
                        onClick={() => setPreviewUrl(null)}
                        className="absolute top-4 right-4 bg-black/70 hover:bg-black text-white rounded-full w-9 h-9 flex items-center justify-center text-sm font-bold shadow-lg transition-colors"
                        title="閉じる"
                    >
                        ✕
                    </button>
                </div>
            </div>,
            document.body
        );
    }
}