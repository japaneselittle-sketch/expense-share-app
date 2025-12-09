'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function NewGroupPage() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // 仮の device_id（あとで本物に変える）
    const deviceId = 'test-device';

    const { error } = await supabase.from('groups').insert({
      name,
      device_id: deviceId,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    // 成功したらトップ（グループ一覧）へ戻る
    router.push('/');
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>グループを作成</h1>

      <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
        <div style={{ marginBottom: 12 }}>
          <label>
            グループ名：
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

        {error && <p style={{ color: 'red' }}>エラー：{error}</p>}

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
          {loading ? '作成中…' : '作成する'}
        </button>
      </form>
    </div>
  );
}
