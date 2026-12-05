// src/hooks/useAuthActionModal.tsx

'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import ConfirmModal from '@/app/components/ConfirmModal';
import {
    FLOATING_ACTION_ICONS,
    type FloatingActionItem,
} from '@/app/components/FloatingActionBar';

const loginIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4"
        aria-hidden="true"
    >
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
        <polyline points="10 17 15 12 10 7" />
        <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
);

const logoutIcon = (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4"
        aria-hidden="true"
    >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
);

export function useAuthActionModal() {
    const router = useRouter();
    const { isLoggedIn, isLoading } = useAuth();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const [isSigningOut, setIsSigningOut] = useState(false);

    const handleLogout = useCallback(async () => {
        if (isSigningOut) return;
        setIsSigningOut(true);
        try {
            await supabase.auth.signOut();
            setIsLogoutModalOpen(false);
            router.refresh();
        } finally {
            setIsSigningOut(false);
        }
    }, [isSigningOut, router]);

    const authItem: FloatingActionItem | null = useMemo(() => {
        if (isLoading) return null;

        if (isLoggedIn) {
            return {
                id: 'logout',
                label: isSigningOut ? 'ログアウト中...' : 'ログアウト',
                title: 'ログアウトする',
                variant: 'danger',
                disabled: isSigningOut,
                icon: logoutIcon,
                onClick: () => setIsLogoutModalOpen(true),
            };
        }

        return {
            id: 'login',
            label: 'ログイン',
            title: 'ログインページへ移動',
            variant: 'default',
            icon: loginIcon,
            onClick: () => router.push('/login'),
        };
    }, [isLoading, isLoggedIn, isSigningOut, router]);

    const handleCloseModal = useCallback(() => {
        if (!isSigningOut) {
            setIsLogoutModalOpen(false);
        }
    }, [isSigningOut]);

    const logoutConfirmModal = (
        <ConfirmModal
            isOpen={isLogoutModalOpen}
            title="ログアウトの確認"
            message="ログアウトしますか？"
            confirmText={isSigningOut ? 'ログアウト中...' : 'ログアウトする'}
            cancelText="キャンセル"
            onConfirm={handleLogout}
            onCancel={handleCloseModal}
            onClose={handleCloseModal}
        />
    );

    return {
        authItem,
        logoutConfirmModal,
    };
}