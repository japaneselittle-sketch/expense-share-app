'use client';

import { useState, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function NewMemberPage() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = useParams();
  const router = useRouter();

  // URL の /groups/[id]/members/new の [id] 部分を取る
  const groupId = params.id as string;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // ★ members テーブルには name と group_id だけを保存する
    const { error } = await supabase.from('members').insert({
      name,
      group_id: groupId,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    // 追加に成功したらグループ詳細ページへ戻る
    router.push(`/groups/${groupId}`);
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>メンバーを追加</h1>

      <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
        <div style={{ marginBottom: 12 }}>
          <label>
            メンバー名：
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                marginLeft: 8,
                padding: 6,
                borderRadius: 4,
                border: '1px solid #ccc',
                minWidth: 200,
              }}
              required
            />
          </label>
        </div>

        {error && (
          <p style={{ color: 'red', marginBottom: 12 }}>
            エラー：{error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '8px 16px',
            background: '#4a90e2',
            color: 'white',
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          {loading ? '保存中…' : '保存する'}
        </button>
      </form>
    </div>
  );
}
