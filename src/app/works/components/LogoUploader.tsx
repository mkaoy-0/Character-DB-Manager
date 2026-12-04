// src/app/works/components/LogoUploader.tsx

'use client';

import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useImageUpload, useImageCropper } from '@/app/hooks/useImageUpload';
import ImageCropModal, { CropStyleConfig } from '@/app/components/ImageCropModal';
import ConfirmModal from '@/app/components/ConfirmModal';

interface LogoUploaderProps {
    imageUrl?: string | null;
    readonly?: boolean;
    cropStyle?: CropStyleConfig;
    onImageChange?: (url: string | null) => void;
    className?: string;
}

export default function LogoUploader({
    imageUrl,
    readonly = false,
    cropStyle,
    onImageChange,
    className = "w-full h-full rounded-xl border border-gray-200 shadow-sm bg-slate-50"
}: LogoUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 削除確認用
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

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

    // ドラッグ＆ドロップ ＆ アップロード
    const { uploading, isDragging, handleUpload, dragHandlers } = useImageUpload((newUrl) => {
        if (onImageChange) onImageChange(newUrl);
    });

    // トリミング用フック
    const {
        cropTargetSrc,
        isCropping,
        openCropper,
        closeCropper,
        confirmCrop,
    } = useImageCropper((newUrl) => {
        if (onImageChange) onImageChange(newUrl);
    });

    if (readonly) {
        const logoImg = imageUrl ? imageUrl : '/no-image.png';

        return (
            <>
                <div
                    className={`relative overflow-hidden flex items-center justify-center cursor-pointer ${className}`}
                    onClick={() => setPreviewUrl(logoImg)}
                >
                    <img src={logoImg} alt="ロゴ" className="w-full h-full object-contain" />
                </div>
                {renderPreviewModal()}
            </>
        );
    }

    return (
        <div className={`relative flex flex-col ${className}`} {...(!readonly ? dragHandlers : {})}>
            {/* ドラッグ中のオーバーレイ */}
            {isDragging && (
                <div className="absolute inset-0 bg-indigo-600/25 backdrop-blur-sm border-4 border-dashed border-indigo-600 z-50 flex items-center justify-center pointer-events-none rounded-xl">
                    <p className="text-sm font-bold text-indigo-900 bg-white px-4 py-2 rounded-full shadow-lg">
                        ここにドロップ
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

            {imageUrl ? (
                <div className="w-full h-full relative rounded-xl overflow-hidden border border-gray-200 shadow-sm bg-slate-50 group flex flex-col">
                    <div className="relative flex-1 overflow-hidden flex items-center justify-center">
                        <img src={imageUrl} alt="ロゴ" className="w-full h-full object-contain" />

                        {onImageChange && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openCropper(imageUrl)}
                                    className="absolute top-1 right-7 bg-slate-800/85 hover:bg-indigo-600 text-white rounded-full px-1.5 h-5 flex items-center justify-center text-[9px] font-medium opacity-85 hover:opacity-100 transition-colors shadow z-10 cursor-pointer"
                                    title="トリミング"
                                >
                                    切抜
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsDeleteModalOpen(true)}
                                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-80 hover:opacity-100 transition-opacity shadow z-10 cursor-pointer"
                                    title="削除"
                                >
                                    ✕
                                </button>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-white hover:bg-indigo-50 hover:text-indigo-600 text-gray-700 text-[10px] font-medium py-1.5 text-center border-t border-gray-200 transition-colors shrink-0 z-10"
                    >
                        {uploading ? '変更中...' : '画像を差し替え'}
                    </button>
                </div>
            ) : (
                <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-full border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer bg-gray-50 hover:border-indigo-500 transition-colors text-gray-400 hover:text-indigo-500"
                >
                    <span className="text-2xl">+</span>
                    <span className="text-[10px] font-medium mt-1">{uploading ? '送信中...' : 'ロゴを追加'}</span>
                </div>
            )}

            {/* トリミングモーダル */}
            <ImageCropModal
                isOpen={Boolean(cropTargetSrc)}
                imageSrc={cropTargetSrc}
                isSubmitting={isCropping}
                onConfirm={confirmCrop}
                onCancel={closeCropper}
                cropStyle={cropStyle}
            />

            {/* 削除確認モーダル */}
            <ConfirmModal
                isOpen={isDeleteModalOpen}
                title="画像の削除"
                message="ロゴを削除しますか？"
                onConfirm={() => {
                    if (onImageChange) {
                        onImageChange(null);
                    }
                    setIsDeleteModalOpen(false);
                }}
                onCancel={() => setIsDeleteModalOpen(false)}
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