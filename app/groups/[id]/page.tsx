// ============================================
// グループ詳細ページ
// URL: /groups/[id]
// 役割:
// ・指定されたグループIDのグループ情報を表示する
// ・そのグループに所属するメンバー一覧を表示する
// ・メンバー追加ページ (/groups/[id]/members/new) へのリンクを表示する
// 備考:
// ・members の絞り込みは group_id だけで行う（device_id では絞らない）
// ============================================

import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

// /groups/[id] にアクセスされたときに実行されるサーバーコンポーネント
export default async function GroupDetailPage({
  params,
}: {
  params: { id: string };
}) {
  // URL の [id] 部分（グループID）を取得
  const groupId = params.id;

  // ① グループ情報を1件取得
  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single();

  // ② このグループに紐づくメンバー一覧を取得（group_id だけで絞る）
  const { data: members, error: membersError } = await supabase
    .from('members')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true });

  // グループが取得できなかった場合の簡易エラー表示
  if (groupError || !group) {
    return (
      <div style={{ padding: 20 }}>
        <h1>グループ詳細</h1>
        <p style={{ color: 'red' }}>
          グループ情報の取得に失敗しました：
          {groupError?.message ?? 'グループが見つかりませんでした'}
        </p>
        <Link href="/">グループ一覧に戻る</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      {/* グループ情報表示 */}
      <h1>グループ詳細</h1>
      <h2>{group.name}</h2>
      <p style={{ fontSize: 12, color: '#666' }}>
        device_id: {group.device_id}
      </p>

      {/* メンバー追加ボタン */}
      <div style={{ margin: '16px 0' }}>
        <Link href={`/groups/${groupId}/members/new`}>
          <button
            style={{
              padding: '8px 16px',
              background: '#4a90e2',
              color: 'white',
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            ＋ メンバーを追加
          </button>
        </Link>
      </div>

      {/* メンバー取得エラー表示 */}
      {membersError && (
        <p style={{ color: 'red' }}>
          メンバー取得中にエラーが発生しました：
          {membersError.message}
        </p>
      )}

      {/* メンバー一覧表示 */}
      <h3>メンバー一覧</h3>
      {members && members.length > 0 ? (
        <ul style={{ paddingLeft: 16 }}>
          {members.map((m) => (
            <li key={m.id}>{m.name}</li>
          ))}
        </ul>
      ) : (
        <p>まだメンバーが登録されていません。</p>
      )}

      {/* 一覧に戻るリンク */}
      <div style={{ marginTop: 24 }}>
        <Link href="/">← グループ一覧に戻る</Link>
      </div>
    </div>
  );
}
