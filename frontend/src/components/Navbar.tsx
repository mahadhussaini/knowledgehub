import { Link, useNavigate } from 'react-router-dom';
import NotificationsBell from './NotificationsBell';

export default function Navbar() {
  const navigate = useNavigate();
  const token = typeof window !== 'undefined' ? localStorage.getItem('kh_token') : '';

  const logout = () => {
    localStorage.removeItem('kh_token');
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', borderBottom: '1px solid #eee' }}>
      <Link to="/">Knowledge Hub</Link>
      <Link to="/search" style={{ marginLeft: 'auto' }}>Search</Link>
      <NotificationsBell />
      {token ? (
        <button onClick={logout}>Logout</button>
      ) : (
        <Link to="/login">Login</Link>
      )}
    </div>
  );
}
