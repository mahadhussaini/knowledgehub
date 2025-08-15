import { useEffect, useMemo, useState } from 'react';
import api from '../lib/api';

type CommentItem = {
  id: string;
  content: string;
  excerpt?: string;
  type: 'COMMENT' | 'ANNOTATION' | 'SUGGESTION';
  status: 'ACTIVE' | 'RESOLVED' | 'DELETED';
  author?: { id: string; displayName?: string };
  parentId?: string | null;
  likeCount: number;
  replyCount: number;
  createdAt: string;
};

export default function CommentsPanel({ pageId, socket }: { pageId: string; socket?: any }) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [content, setContent] = useState('');
  const [type, setType] = useState<'COMMENT' | 'ANNOTATION' | 'SUGGESTION'>('COMMENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/comments/page/${pageId}`);
      setComments(res.data || []);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to load comments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!pageId) return;
    load();
  }, [pageId]);

  useEffect(() => {
    if (!socket || !pageId) return;
    const onNew = (evt: any) => {
      if (evt?.pageId === pageId) load();
    };
    socket.on('comment:new', onNew);
    return () => {
      socket.off('comment:new', onNew);
    };
  }, [socket, pageId]);

  const submit = async () => {
    if (!content.trim()) return;
    try {
      await api.post('/api/comments', { pageId, content, type });
      setContent('');
      await load();
      socket?.emit('comment:new', { pageId, commentId: 'new' });
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to add comment');
    }
  };

  const submitReply = async () => {
    if (!replyTo || !replyContent.trim()) return;
    try {
      await api.post('/api/comments', { pageId, content: replyContent, type: 'COMMENT', parentId: replyTo });
      setReplyContent('');
      setReplyTo(null);
      await load();
      socket?.emit('comment:new', { pageId, commentId: 'new' });
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to add reply');
    }
  };

  return (
    <div className="mt-8 pt-6 border-t border-gray-200">
      <h4>Comments</h4>

      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <select value={type} onChange={e => setType(e.target.value as any)}>
          <option value="COMMENT">Comment</option>
          <option value="ANNOTATION">Annotation</option>
          <option value="SUGGESTION">Suggestion</option>
        </select>
        <input
          style={{ flex: 1 }}
          placeholder="Add a comment..."
          value={content}
          onChange={e => setContent(e.target.value)}
        />
        <button onClick={submit} disabled={loading}>Post</button>
      </div>

      {error && <div style={{ color: 'red', marginBottom: 8 }}>{error}</div>}

      {loading ? (
        <div>Loading...</div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {comments.map(c => (
            <li key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #f2f2f2' }}>
              <div style={{ fontSize: 12, opacity: 0.7 }}>
                {c.type} • {new Date(c.createdAt).toLocaleString()}
              </div>
              <div style={{ margin: '4px 0' }}>{c.content}</div>
              <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                <button onClick={() => setReplyTo(c.id)}>Reply</button>
              </div>
              {replyTo === c.id && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input
                    style={{ flex: 1 }}
                    placeholder="Write a reply..."
                    value={replyContent}
                    onChange={e => setReplyContent(e.target.value)}
                  />
                  <button onClick={submitReply}>Send</button>
                  <button onClick={() => { setReplyTo(null); setReplyContent(''); }}>Cancel</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
