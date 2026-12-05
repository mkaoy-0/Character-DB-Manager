// src/components/HomeAuthButton.tsx
'use client';

import { useAuthActionModal } from '@/hooks/useAuthActionModal';

export default function HomeAuthButton() {
  const { authItem, logoutConfirmModal } = useAuthActionModal();

  const buttonLabel =
    authItem?.id === 'login' ? '管理者用 ログイン' : authItem?.label;

  return (
    <>
      {authItem && (
        <button
          type="button"
          onClick={authItem.onClick}
          disabled={authItem.disabled}
          title={authItem.title}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition disabled:opacity-50 ${
            authItem.variant === 'danger'
              ? 'text-red-600 hover:bg-red-50'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {authItem.icon}
          <span>{buttonLabel}</span>
        </button>
      )}
      {logoutConfirmModal}
    </>
  );
}