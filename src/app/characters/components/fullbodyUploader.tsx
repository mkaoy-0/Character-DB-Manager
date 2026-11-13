'use client';

import React, { useRef } from 'react';
import { useImageUpload } from '@/hooks/useImageUpload';

interface FullbodyUploaderProps {
    imageUrl?: string | null;
    readonly?: boolean;
    onImageChange?: (url: string | null) => void;
    className?: string;
}

export default function FullbodyUploader({ 
    imageUrl, 
    readonly = false, 
    onImageChange,
    className = "w-full h-full rounded-xl border border-gray-200 shadow-sm bg-slate-50"
}: FullbodyUploaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    // カスタムフックを呼び出す（アップロード成功時のコールバックを渡す）
    const { uploading, isDragging, handleUpload, dragHandlers } = useImageUpload((newUrl) => {
        if (onImageChange) onImageChange(newUrl); // 差し替え
    });

    if (readonly) {
        const fullbodyImg = imageUrl ? imageUrl : '/no-image.png';

        return (
            <div className={`relative overflow-hidden flex items-center justify-center ${className}`}>
                <img src={fullbodyImg} alt="立ち絵" className="w-full h-full object-contain" />
            </div>
        );
    }

    return (
        // dragHandlers をここにスプレッドするだけで、このエリア内へのD&Dが有効になる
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
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files?.[0])}
                accept="image/*"
                className="hidden"
            />

            {imageUrl ? (
                <div className="w-full h-full relative rounded-xl overflow-hidden border border-gray-200 shadow-sm bg-slate-50 group flex flex-col">
                    <div className="relative flex-1 overflow-hidden flex items-center justify-center">
                        <img src={imageUrl} alt="立ち絵" className="w-full h-full object-contain" />

                        {onImageChange && (
                            <button
                                type="button"
                                onClick={() => onImageChange(null)}
                                className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-80 hover:opacity-100 transition-opacity shadow z-10"
                                title="削除"
                            >
                                ✕
                            </button>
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
                    <span className="text-[10px] font-medium mt-1">{uploading ? '送信中...' : '立ち絵を追加'}</span>
                </div>
            )}
        </div>
    );
}