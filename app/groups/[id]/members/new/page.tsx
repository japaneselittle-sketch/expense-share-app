// このコードは「メンバー追加ページ」です。
// URL の /groups/[id]/members/new からグループIDを取得し、
// 入力フォームで受け取ったメンバー名を Supabase の members テーブルに登録します。

'use client';

import { useState, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function NewMemberPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  // URL からグループIDを安全に取り出す
  const groupId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : '';

  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // フォーム送信時の処理
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // グループIDが取れていない場合はエラー
    if (!groupId) {
      setError('グループIDの取得に失敗しました。もう一度ページを開き直してください。');
      return;
    }

    // メンバー名が未入力の場合は弾く
    if (!name.trim()) {
      setError('メンバー名を入力してください。');
      return;
    }

    setError(null);
    setSubmitting(true);

    // Supabase に members レコードを追加
    const { error: insertError } = await supabase.from('members').insert({
      name: name.trim(),
      group_id: groupId,
    });

    if (insertError) {
      console.error(insertError);
      setError('メンバーの追加に失敗しました。時間をおいて再度お試しください。');
      setSubmitting(false);
      return;
    }

    // 追加に成功したらグループ詳細ページに戻る
    router.push(`/groups/${groupId}`);
  };

  // グループIDがまだ取れていないときの表示
  if (!groupId) {
    return <p>グループIDを読み込み中です...</p>;
  }

  return (
    <main className="p-4 space-y-4">
      <h1 className="text-xl font-bold">メンバーを追加</h1>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        <div className="flex flex-col space-y-1">
          <label htmlFor="name" className="font-semibold">
            メンバー名
          </label>
          <input
            id="name"
            type="text"
            placeholder="例）田中 太郎"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border rounded px-3 py-2"
          />
        </div>

        {error && <p style={{ color: 'red' }}>{error}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="border rounded px-4 py-2"
          >
            {submitting ? '追加中...' : '追加する'}
          </button>

          <button
            type="button"
            onClick={() => router.push(`/groups/${groupId}`)}
            className="border rounded px-4 py-2"
          >
            キャンセル
          </button>
        </div>
      </form>
    </main>
  );
}
