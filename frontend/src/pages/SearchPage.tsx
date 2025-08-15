import { useState } from 'react';
import api from '../lib/api';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState<any>(null);

  const search = async () => {
    const res = await api.post('/api/search', { query: q, types: ['pages', 'workspaces', 'comments'] });
    setResult(res.data);
  };

  return (
    <div style={{ padding: 24 }}>
      <h1>Search</h1>
      <div>
        <input placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} />
        <button onClick={search}>Search</button>
      </div>
      {result && (
        <div style={{ marginTop: 16 }}>
          <h3>Pages</h3>
          <ul>{(result.pages || []).map((p: any) => <li key={p.id}>{p.title}</li>)}</ul>
          <h3>Workspaces</h3>
          <ul>{(result.workspaces || []).map((w: any) => <li key={w.id}>{w.name}</li>)}</ul>
          <h3>Comments</h3>
          <ul>{(result.comments || []).map((c: any) => <li key={c.id}>{c.excerpt || c.content?.slice(0, 80)}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
