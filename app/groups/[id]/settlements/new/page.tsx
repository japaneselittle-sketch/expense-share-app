// このコードは「清算追加ページ」です。
// 誰（from_member）が誰（to_member）にいくら返したかを
// type = 'settlement' として Supabase に登録します。
// さらに、members に紐づいている person_id / to_person_id も一緒に保存します。

'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

type Member = {
  id: string;
  name: string;
  group_id: string;
  person_id: string | null; // このメンバーが紐づく「人」
};

export default function NewSettlementPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  // URL の /groups/[id] から groupId を取得
  const groupId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : '';

  const [members, setMembers] = useState<Member[]>([]);
  const [fromMember, setFromMember] = useState<string>('');
  const [toMember, setToMember] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // メンバーを取得
  useEffect(() => {
    if (!groupId) return;

    async function fetchMembers() {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('group_id', groupId);

      if (error) {
        console.error(error);
        setError('メンバー一覧の取得に失敗しました。');
        setLoading(false);
        return;
      }

      const safeMembers = (data ?? []) as Member[];
      setMembers(safeMembers);

      if (safeMembers.length >= 2) {
        setFromMember(safeMembers[0].id);
        setToMember(safeMembers[1].id);
      }

      setLoading(false);
    }

    fetchMembers();
  }, [groupId]);

  // 清算登録の処理
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!groupId) {
      setError('groupId の取得に失敗しました');
      return;
    }

    if (!fromMember || !toMember) {
      setError('支払う側と受け取る側を選択してください');
      return;
    }

    if (fromMember === toMember) {
      setError('同じメンバーを支払い側と受け取り側に選ぶことはできません');
      return;
    }

    const amountNumber = Number(amount);
    if (!amountNumber || amountNumber <= 0) {
      setError('正しい金額を入力してください');
      return;
    }

    const from = members.find((m) => m.id === fromMember);
    const to = members.find((m) => m.id === toMember);

    if (!from || !to) {
      setError('選択されたメンバーが見つかりません');
      return;
    }

    setError(null);
    setSubmitting(true);

    const { error: insertError } = await supabase.from('payments').insert({
      group_id: groupId,
      member_id: from.id,           // 支払ったメンバー
      to_member_id: to.id,          // 受け取るメンバー
      person_id: from.person_id,    // 支払った「人」
      to_person_id: to.person_id,   // 受け取る「人」
      amount: amountNumber,
      type: 'settlement',           // ここで清算を区別！
      memo: null,
    });

        if (insertError) {
      console.error(insertError);
      // Supabase から返ってきたエラー内容を表示する
      setError(`Supabaseエラー: ${insertError.message ?? '不明なエラーです'}`);
      setSubmitting(false);
      return;
    }


    router.push(`/groups/${groupId}`);
  }

  if (loading) {
    return <p>メンバーを読み込み中...</p>;
  }

  if (members.length < 2) {
    return (
      <main className="p-4">
        <h1 className="text-xl font-bold">清算を追加</h1>
        <p>清算には最低2人のメンバーが必要です。</p>
      </main>
    );
  }

  return (
    <main className="p-4 space-y-6">
      <h1 className="text-xl font-bold">清算を追加</h1>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        {/* 支払う側 */}
        <div className="flex flex-col space-y-1">
          <label className="font-semibold">支払う側（from）</label>
          <select
            value={fromMember}
            onChange={(e) => setFromMember(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* 受け取る側 */}
        <div className="flex flex-col space-y-1">
          <label className="font-semibold">受け取る側（to）</label>
          <select
            value={toMember}
            onChange={(e) => setToMember(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {members
              .filter((m) => m.id !== fromMember)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </div>

        {/* 金額 */}
        <div className="flex flex-col space-y-1">
          <label className="font-semibold">金額（円）</label>
          <input
            type="number"
            min={1}
            placeholder="例：1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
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
            {submitting ? '登録中...' : '登録する'}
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
