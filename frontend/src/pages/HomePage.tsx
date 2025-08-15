import { useQuery, gql } from '@apollo/client';
import { Link } from 'react-router-dom';

const PUBLIC_WORKSPACES = gql`
  query PublicWorkspaces { publicWorkspaces { id name slug description viewCount } }
`;

export default function HomePage() {
  const { data } = useQuery(PUBLIC_WORKSPACES);
  const list = data?.publicWorkspaces || [];
  return (
    <div style={{ padding: 24 }}>
      <h1>Knowledge Hub</h1>
      <p>Public Workspaces</p>
      <ul>
        {list.map((w: any) => (
          <li key={w.id}>
            <Link to={`/w/${w.slug}`}>{w.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
