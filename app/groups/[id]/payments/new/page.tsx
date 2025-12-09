// このコードは「支払い追加ページ」です。
// /groups/[id]/payments/new からグループIDを取得し、
// 選択したメンバーと金額・メモを payments テーブルに登録します。

'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

type Member = {
  id: string;
  name: string;
  group_id: string;
};

export default function NewPaymentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  // URL からグループIDを安全に取り出す
  const groupId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : '';

  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [amount, setAmount] = useState<string>(''); // 入力は文字列
  const [memo, setMemo] = useState<string>('');     // payments.memo に入れる
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // メンバー一覧を取得
  useEffect(() => {
    if (!groupId) return;

    const fetchMembers = async () => {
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

      setMembers(data ?? []);
      if (data && data.length > 0) {
        setSelectedMemberId(data[0].id);
      }

      setLoading(false);
    };

    fetchMembers();
  }, [groupId]);

  // フォーム送信
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!groupId) {
      setError('グループIDの取得に失敗しました。ページを開き直してください。');
      return;
    }

    if (!selectedMemberId) {
      setError('支払ったメンバーを選択してください。');
      return;
    }

    const trimmedAmount = amount.trim();
    if (!trimmedAmount) {
      setError('金額を入力してください。');
      return;
    }

    const amountNumber = Number(trimmedAmount);
    if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
      setError('金額は 1 以上の数字で入力してください。');
      return;
    }

    setError(null);
    setSubmitting(true);

    const { error: insertError } = await supabase.from('payments').insert({
      group_id: groupId,
      member_id: selectedMemberId,
      amount: amountNumber,
      memo: memo.trim() || null, // ← カラム名 memo に合わせる
    });

    if (insertError) {
      console.error(insertError);
      setError('支払いの登録に失敗しました。時間をおいて再度お試しください。');
      setSubmitting(false);
      return;
    }

    // 成功したらグループ詳細へ戻る
    router.push(`/groups/${groupId}`);
  };

  if (!groupId) {
    return <p>グループIDを読み込み中です...</p>;
  }

  if (loading) {
    return <p>メンバー情報を読み込み中です...</p>;
  }

  if (members.length === 0) {
    return (
      <main className="p-4 space-y-4">
        <h1 className="text-xl font-bold">支払いを追加</h1>
        <p>このグループにはまだメンバーが登録されていません。</p>
        <button
          type="button"
          onClick={() => router.push(`/groups/${groupId}`)}
          className="border rounded px-4 py-2"
        >
          グループ詳細に戻る
        </button>
      </main>
    );
  }

  return (
    <main className="p-4 space-y-4">
      <h1 className="text-xl font-bold">支払いを追加</h1>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        {/* 誰が払ったか */}
        <div className="flex flex-col space-y-1">
          <label htmlFor="member" className="font-semibold">
            支払ったメンバー
          </label>
          <select
            id="member"
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* 金額 */}
        <div className="flex flex-col space-y-1">
          <label htmlFor="amount" className="font-semibold">
            金額（円）
          </label>
          <input
            id="amount"
            type="number"
            min={1}
            step={1}
            placeholder="例）3000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="border rounded px-3 py-2"
          />
        </div>

        {/* メモ */}
        <div className="flex flex-col space-y-1">
          <label htmlFor="memo" className="font-semibold">
            メモ（任意）
          </label>
          <input
            id="memo"
            type="text"
            placeholder="例）飲み会、タクシー代など"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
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
