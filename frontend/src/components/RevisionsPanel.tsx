import { useEffect, useMemo, useState } from 'react';
import { gql, useLazyQuery, useMutation } from '@apollo/client';

const PAGE_REVISIONS = gql`
  query PageRevisions($pageId: String!) {
    pageRevisions(pageId: $pageId) { id version title excerpt createdAt editorId }
  }
`;

const RESTORE_REVISION = gql`
  mutation RestoreRevision($id: String!) { restoreRevision(id: $id) { id version content lastEditedAt } }
`;

const DIFF_REVISIONS = gql`
  query DiffRevisions($aId: String!, $bId: String!) { diffRevisions(aId: $aId, bId: $bId) }
`;

export default function RevisionsPanel({ pageId, onRestored }: { pageId: string; onRestored?: () => void }) {
  const [selectedA, setSelectedA] = useState<string>('');
  const [selectedB, setSelectedB] = useState<string>('');
  const [diff, setDiff] = useState<{ added: number; removed: number; changed: number } | null>(null);

  const [loadRevs, { data: revsData, loading: revsLoading, refetch }] = useLazyQuery(PAGE_REVISIONS);
  const [restore, { loading: restoring }] = useMutation(RESTORE_REVISION);
  const [diffQuery, { loading: diffing }] = useLazyQuery(DIFF_REVISIONS, {
    onCompleted: (res) => setDiff(res?.diffRevisions || null),
  });

  useEffect(() => {
    if (pageId) loadRevs({ variables: { pageId } });
  }, [pageId]);

  const revisions = useMemo(() => revsData?.pageRevisions || [], [revsData]);

  const doRestore = async (id: string) => {
    await restore({ variables: { id } });
    await refetch?.();
    onRestored?.();
  };

  const runDiff = async () => {
    if (selectedA && selectedB) {
      await diffQuery({ variables: { aId: selectedA, bId: selectedB } });
    }
  };

  return (
    <div style={{ borderTop: '1px solid #eee', marginTop: 24, paddingTop: 16 }}>
      <h4>Revisions</h4>
      {revsLoading ? (
        <div>Loading...</div>
      ) : (
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: 240, overflow: 'auto' }}>
              {revisions.map((r: any) => (
                <li key={r.id} style={{ padding: '8px 0', borderBottom: '1px solid #f2f2f2', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="radio" name="revA" onChange={() => setSelectedA(r.id)} />
                  <input type="radio" name="revB" onChange={() => setSelectedB(r.id)} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>
                      v{r.version} • {new Date(r.createdAt).toLocaleString()}
                    </div>
                    <div style={{ fontSize: 13 }}>{r.title || '(untitled)'} {r.excerpt ? `– ${r.excerpt}` : ''}</div>
                  </div>
                  <button onClick={() => doRestore(r.id)} disabled={restoring}>Restore</button>
                </li>
              ))}
            </ul>
          </div>
          <div style={{ width: 240 }}>
            <div style={{ marginBottom: 8 }}>Diff</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={runDiff} disabled={!selectedA || !selectedB || diffing}>Compare</button>
              <button onClick={() => setDiff(null)}>Clear</button>
            </div>
            {diff && (
              <div style={{ marginTop: 8, fontSize: 14 }}>
                <div>Added: {diff.added}</div>
                <div>Removed: {diff.removed}</div>
                <div>Changed: {diff.changed}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
