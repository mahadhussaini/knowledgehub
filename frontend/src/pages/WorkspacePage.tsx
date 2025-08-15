import { useParams, Link } from 'react-router-dom';
import { useQuery, gql } from '@apollo/client';

const WORKSPACE_BY_SLUG = gql`
  query WorkspaceBySlug($slug: String!) {
    workspaceBySlug(slug: $slug) { id name slug description pages { id title slug } }
  }
`;

export default function WorkspacePage({ socket }: { socket: any }) {
  const { slug } = useParams();
  const { data } = useQuery(WORKSPACE_BY_SLUG, { variables: { slug } });
  const ws = data?.workspaceBySlug;

  return (
    <div style={{ padding: 24 }}>
      <h2>{ws?.name}</h2>
      <ul>
        {(ws?.pages || []).map((p: any) => (
          <li key={p.id}>
            <Link to={`/w/${ws.slug}/p/${p.slug}`}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
