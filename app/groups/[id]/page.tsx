// このコードは「グループ詳細ページ」です。
// グループ情報・メンバー一覧・支払い一覧を Supabase から取得して表示し、
// メンバーごとの支払い合計・1人あたりの公平額・各メンバーの差額（プラス／マイナス）を計算します。
// さらに、「誰が誰にいくら払えばよいか」の精算案も表示します。

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

type Group = {
  id: string;
  name: string;
};

type Member = {
  id: string;
  name: string;
  group_id: string;
  person_id: string | null;
};

type Payment = {
  id: string;
  group_id: string;
  member_id: string | null;
  to_member_id: string | null;
  person_id: string | null;
  to_person_id: string | null;
  amount: number;
  memo: string | null;
  type: 'expense' | 'settlement';
};

type MemberTotal = {
  id: string;
  name: string;
  totalPaid: number;
};

type MemberBalance = {
  id: string;
  name: string;
  totalPaid: number;
  balance: number; // +は多く払っている、-は少なく払っている
};

type Settlement = {
  from: string; // 払う側
  to: string;   // 受け取る側
  amount: number;
};

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  // URL からグループIDを安全に取り出す
  const groupId =
    typeof params.id === 'string'
      ? params.id
      : Array.isArray(params.id)
      ? params.id[0]
      : '';

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!groupId) return;

    async function fetchData() {
      setError(null);
      setLoading(true);

      // ① グループ情報
      const { data: groupData, error: groupError } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single();

      if (groupError || !groupData) {
        console.error(groupError);
        setError('グループ情報の取得に失敗しました');
        setLoading(false);
        return;
      }

      // ② メンバー一覧
      const { data: memberData, error: memberError } = await supabase
        .from('members')
        .select('*')
        .eq('group_id', groupId);

      if (memberError) {
        console.error(memberError);
        setError('メンバー情報の取得に失敗しました');
        setLoading(false);
        return;
      }

      // ③ 支払い一覧
      const { data: paymentData, error: paymentError } = await supabase
        .from('payments')
        .select('*')
        .eq('group_id', groupId);

      if (paymentError) {
        console.error(paymentError);
        setError('支払い情報の取得に失敗しました');
        setLoading(false);
        return;
      }

          // members と payments を使って、支払いに person_id を補完する
      const safeMembers = memberData ?? [];
      const safePayments = paymentData ?? [];

      const paymentsWithPerson: Payment[] = safePayments.map((p) => {
        const m = safeMembers.find((mem) => mem.id === p.member_id);

        return {
          ...p,
          // DB にすでに person_id が入っていればそれを優先、なければ members から引く
          person_id: p.person_id ?? m?.person_id ?? null,
          // to_person_id は今回はそのまま（清算が登録されたときに使う）
          to_person_id: p.to_person_id ?? null,
        };
      });

      setGroup(groupData);
      setMembers(safeMembers);
      setPayments(paymentsWithPerson);
      setLoading(false);
  
    }

    fetchData();
  }, [groupId]);

  if (!groupId) {
    return <p>グループIDを読み込み中です...</p>;
  }

  if (loading) {
    return <p>読み込み中です...</p>;
  }

  if (error) {
    return <p style={{ color: 'red' }}>{error}</p>;
  }

  if (!group) {
    return <p>グループが見つかりませんでした。</p>;
  }

  // 支払いレコードからメンバー名を取得
// memberId が null の場合もあるので、それも受け取れるようにする
const getMemberName = (memberId: string | null) => {
  if (!memberId) {
    return '不明なメンバー';
  }

  const m = members.find((mem) => mem.id === memberId);
  return m ? m.name : '不明なメンバー';
};


  // メンバーごとの支払い合計を計算
  const memberTotals: MemberTotal[] = members.map((member) => {
    const totalPaid = payments
      .filter((p) => p.member_id === member.id)
      .reduce((sum, p) => sum + (p.amount ?? 0), 0);

    return {
      id: member.id,
      name: member.name,
      totalPaid,
    };
  });

  // グループ全体の支払い合計
  const totalAmount = payments.reduce(
    (sum, p) => sum + (p.amount ?? 0),
    0
  );

  // 1人あたりの公平額（均等割）
  const fairAmount =
    members.length > 0 ? Math.ceil(totalAmount / members.length) : 0;

  // 各メンバーの差額（+ は多く払っている、- は少なく払っている）
  const memberBalances: MemberBalance[] = memberTotals.map((m) => ({
    id: m.id,
    name: m.name,
    totalPaid: m.totalPaid,
    balance: m.totalPaid - fairAmount,
  }));

  // 精算案を計算する（誰が誰にいくら払えばよいか）
  const settlements: Settlement[] = (() => {
    // プラスの人（受け取る側）とマイナスの人（払う側）を分ける
    const creditors = memberBalances
      .filter((m) => m.balance > 0)
      .map((m) => ({ ...m })); // コピーして使う

    const debtors = memberBalances
      .filter((m) => m.balance < 0)
      .map((m) => ({ ...m })); // コピーして使う

    const result: Settlement[] = [];

    let i = 0; // debtors のインデックス
    let j = 0; // creditors のインデックス

    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];

      const debtorOwes = -debtor.balance; // マイナスなので反転
      const creditorIsOwed = creditor.balance;

      const amount = Math.min(debtorOwes, creditorIsOwed);

      if (amount > 0) {
        result.push({
          from: debtor.name,
          to: creditor.name,
          amount,
        });

        // 残りのバランスを更新
        debtor.balance += amount;   // debtor.balance はマイナスなので、0 に近づく
        creditor.balance -= amount; // creditor.balance はプラスなので、0 に近づく
      }

      // 借り側の精算が終わったら次の人へ
      if (debtor.balance === 0) {
        i++;
      }
      // 貸し側の精算が終わったら次の人へ
      if (creditor.balance === 0) {
        j++;
      }
    }

    return result;
  })();

  return (
    <main className="p-4 space-y-6">
      {/* グループ名 */}
      <section>
        <h1 className="text-2xl font-bold">{group.name}</h1>
      </section>

      {/* メンバー一覧 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">メンバー</h2>
          <button
            type="button"
            onClick={() => router.push(`/groups/${groupId}/members/new`)}
            className="border rounded px-3 py-2 text-sm"
          >
            メンバーを追加する
          </button>
        </div>

        {members.length === 0 ? (
          <p>まだメンバーが登録されていません。</p>
        ) : (
          <ul className="list-disc list-inside space-y-1">
            {members.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        )}
      </section>

      {/* 支払い一覧 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">支払い一覧</h2>
          <button
            type="button"
            onClick={() => router.push(`/groups/${groupId}/payments/new`)}
            className="border rounded px-3 py-2 text-sm"
          >
            支払いを追加する
          </button>
        </div>

        {payments.length === 0 ? (
          <p>まだ支払いが登録されていません。</p>
        ) : (
          <ul className="space-y-2">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="border rounded px-3 py-2 flex flex-col gap-1"
              >
                <div className="flex justify-between">
                  <span>{getMemberName(payment.member_id)} が支払い</span>
                  <span>{payment.amount.toLocaleString()} 円</span>
                </div>
                {payment.memo && (
                  <div className="text-sm text-gray-600">
                    メモ：{payment.memo}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {/* 清算を追加する */}
<section className="space-y-3">
  <button
    type="button"
    onClick={() => router.push(`/groups/${groupId}/settlements/new`)}
    className="border rounded px-3 py-2 text-sm"
  >
    清算を追加する
  </button>
</section>


      {/* メンバーごとの支払い合計 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">メンバーごとの支払い合計</h2>

        <p className="text-sm text-gray-700">
          このグループの支払い合計：{totalAmount.toLocaleString()} 円
        </p>

        {members.length === 0 ? (
          <p>メンバーがいないため、合計を計算できません。</p>
        ) : (
          <ul className="space-y-1">
            {memberTotals.map((m) => (
              <li key={m.id} className="flex justify-between">
                <span>{m.name}</span>
                <span>{m.totalPaid.toLocaleString()} 円</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 公平額（均等割） */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">1人あたりの公平額</h2>

        {members.length === 0 ? (
          <p>メンバーがいないため計算できません。</p>
        ) : (
          <p className="text-xl font-bold">
            {fairAmount.toLocaleString()} 円
          </p>
        )}
      </section>

      {/* メンバーごとの差額（プラス／マイナス） */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">精算額（プラス／マイナス）</h2>

        {memberBalances.length === 0 ? (
          <p>精算データがありません。</p>
        ) : (
          <ul className="space-y-1">
            {memberBalances.map((m) => (
              <li key={m.id} className="flex justify-between">
                <span>{m.name}</span>
                <span
                  className={
                    m.balance > 0
                      ? 'text-green-600'
                      : m.balance < 0
                      ? 'text-red-600'
                      : ''
                  }
                >
                  {m.balance > 0 ? '+' : ''}
                  {m.balance.toLocaleString()} 円
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 精算案（誰が誰にいくら払うか） */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">精算案（誰が誰にいくら払うか）</h2>

        {settlements.length === 0 ? (
          <p>すでに公平な状態です。追加の精算は不要です。</p>
        ) : (
          <ul className="space-y-1">
            {settlements.map((s, index) => (
              <li key={index} className="flex justify-between">
                <span>
                  {s.from} → {s.to}
                </span>
                <span>{s.amount.toLocaleString()} 円</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
