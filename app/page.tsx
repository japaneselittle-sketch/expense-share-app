import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

export default async function Page() {
  // グループ一覧を取得
  const { data: groups, error } = await supabase
    .from('groups')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div style={{ padding: 20 }}>
      <h1>グループ一覧</h1>

      {/* グループ追加ボタン */}
      <Link href="/groups/new">
        <button
          style={{
            padding: '10px 16px',
            background: '#4a90e2',
            color: 'white',
            borderRadius: 8,
            border: 'none',
            marginBottom: 20,
            cursor: 'pointer',
          }}
        >
          ＋ グループを追加
        </button>
      </Link>

      {/* エラー表示 */}
      {error && (
        <p style={{ color: 'red' }}>
          エラーが発生しました: {error.message}
        </p>
      )}

      {/* グループ一覧 */}
      {groups && groups.length > 0 ? (
        <ul style={{ paddingLeft: 0, listStyle: 'none' }}>
          {groups.map((g) => (
            <li key={g.id} style={{ marginBottom: 14 }}>
              <Link href={`/groups/${g.id}`}>
                <div
                  style={{
                    padding: 10,
                    border: '1px solid #ccc',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: '#fafafa',
                  }}
                >
                  <strong>{g.name}</strong>
                  <br />
                  <span style={{ fontSize: 12, color: '#666' }}>
                    device_id: {g.device_id}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>まだグループがありません。</p>
      )}
    </div>
  );
}
