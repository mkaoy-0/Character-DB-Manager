// components/WorkTagPicker.tsx
'use client';

import React, { useState } from 'react';

// 作品データの型定義（idが文字列か数値かに応じて調整してください）
interface Work {
  id: string;
  title: string;
}

interface WorkTagPickerProps {
  allWorks: Work[];
  selectedWorkIds: string[];
  readonly?: boolean;
  handleWorkChange?: (workId: string) => void;
}

export default function workTagPicker({ allWorks, selectedWorkIds, readonly = false, handleWorkChange }: WorkTagPickerProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isFocused, setIsFocused] = useState<boolean>(false);

  // 検索ワードでフィルタリング（すでに選択済みのものは除外）
  const filteredWorks = allWorks.filter(
    (work) =>
      work.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !selectedWorkIds.includes(work.id)
  );

  // タグを追加（親の handleWorkChange を利用）
  const handleSelect = (workId: string) => {
    if (readonly || !handleWorkChange) return;

    handleWorkChange(workId);
    setSearchTerm(''); // 入力欄をクリア
  };

  return (
    <fieldset>
      <legend style={{ fontWeight: 'bold', marginBottom: '8px' }}>登場作品 (Works)</legend>

      {/* 選択済みタグ一覧 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
        {selectedWorkIds.map((id) => {
          const work = allWorks.find((w) => w.id === id);
          if (!work) return null;
          return (
            <span
              key={work.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                backgroundColor: '#e0e0e0',
                padding: '4px 8px',
                borderRadius: '16px',
                fontSize: '14px',
              }}
            >
              {work.title}

              {!readonly && handleWorkChange && (
                <button
                  type="button"
                  onClick={() => handleWorkChange(work.id)} // 既存のトグル関数で外せる
                  style={{
                    marginLeft: '6px',
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    padding: '0 2px',
                  }}
                >
                  ×
                </button>
              )}
            </span>
          );
        })}
      </div>

      {/* 検索入力欄 & ドロップダウン */}
      {!readonly && handleWorkChange && (
        <div style={{ position: 'relative', maxWidth: '350px' }}>
          <input
            type="text"
            placeholder="作品名を検索して追加..."
            value={searchTerm}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            style={{
              width: '100%',
              padding: '8px',
              boxSizing: 'border-box',
              borderRadius: '4px',
              border: '1px solid #ccc',
            }}
          />

          {/* 候補ドロップダウン */}
          {isFocused && searchTerm.trim() !== '' && (
            <ul
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                backgroundColor: '#fff',
                border: '1px solid #ccc',
                borderRadius: '4px',
                maxHeight: '150px',
                overflowY: 'auto',
                margin: '4px 0 0 0',
                padding: 0,
                listStyle: 'none',
                zIndex: 10,
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              }}
            >
              {filteredWorks.length > 0 ? (
                filteredWorks.map((work) => (
                  <li
                    key={work.id}
                    onClick={() => handleSelect(work.id)}
                    style={{
                      padding: '8px 12px',
                      cursor: 'pointer',
                      borderBottom: '1px solid #eee',
                    }}
                    onMouseDown={(e: React.MouseEvent<HTMLLIElement>) => e.preventDefault()} // onBlur対策
                  >
                    {work.title}
                  </li>
                ))
              ) : (
                <li style={{ padding: '8px 12px', color: '#888' }}>該当する作品がありません</li>
              )}
            </ul>
          )}
        </div>
      )}
    </fieldset>
  );
}