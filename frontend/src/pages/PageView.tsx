import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { gql, useQuery, useMutation } from '@apollo/client';
import api from '../lib/api';
import CommentsPanel from '../components/CommentsPanel';
import RightSidePanel from '../components/RightSidePanel';

const PAGE_BY_SLUG = gql`
  query PageBySlug($slug: String!, $workspaceId: String!) {
    pageBySlug(slug: $slug, workspaceId: $workspaceId) { id title slug content version workspace { id slug } }
  }
`;

const UPDATE_PAGE = gql`
  mutation UpdatePage($id: String!, $input: UpdatePageDto!) { updatePage(id: $id, input: $input) { id version content title } }
`;

export default function PageView({ socket }: { socket: any }) {
  const { slug, pageSlug } = useParams();
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [content, setContent] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Resolve workspace first via REST for simplicity
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/api/workspaces/slug/${slug}`);
        setWorkspaceId(res.data?.id);
      } catch {}
    })();
  }, [slug]);

  const { data, refetch } = useQuery(PAGE_BY_SLUG, {
    variables: { slug: pageSlug, workspaceId },
    skip: !workspaceId,
  });

  const page = data?.pageBySlug;
  useEffect(() => {
    if (page?.content != null) setContent(page.content);
  }, [page?.content]);

  const [mutate] = useMutation(UPDATE_PAGE);

  // Realtime join/leave
  useEffect(() => {
    if (!socket || !page?.id) return;
    socket.emit('joinPage', { pageId: page.id });
    const onPatch = (evt: any) => {
      if (evt?.patch?.content !== undefined) {
        setContent(evt.patch.content);
      }
    };
    socket.on('page:update', onPatch);
    return () => {
      socket.emit('leavePage', { pageId: page.id });
      socket.off('page:update', onPatch);
    };
  }, [socket, page?.id]);

  const save = async () => {
    if (!page?.id) return;
    await mutate({ variables: { id: page.id, input: { content } } });
    // Also broadcast patch
    socket?.emit('page:update', { pageId: page.id, patch: { content } });
    refetch();
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Main Content */}
      <div className="flex-1 overflow-auto pr-80">
        <div className="max-w-4xl mx-auto p-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">{page?.title}</h1>
            
            <div className="space-y-4">
              <textarea
                className="w-full min-h-96 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Start writing your content..."
                value={content}
                onChange={e => {
                  setContent(e.target.value);
                  if (!isTyping) {
                    setIsTyping(true);
                    socket?.emit('typing', { pageId: page?.id, isTyping: true });
                    setTimeout(() => setIsTyping(false), 1000);
                  }
                }}
              />
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={save}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                  >
                    Save Changes
                  </button>
                  {isTyping && (
                    <span className="text-sm text-gray-500">Someone is typing...</span>
                  )}
                </div>
                
                <div className="text-sm text-gray-500">
                  {content.length} characters
                </div>
              </div>
            </div>
          </div>
          
          {page?.id && <CommentsPanel pageId={page.id} socket={socket} />}
        </div>
      </div>
      
      {/* Right Side Panel */}
      {page?.id && <RightSidePanel pageId={page.id} onRestored={() => refetch()} />}
    </div>
  );
}
