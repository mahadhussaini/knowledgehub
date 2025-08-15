import { useEffect, useState } from 'react';
import api from '../lib/api';

export default function NotificationsBell() {
  const [count, setCount] = useState(0);

  const load = async () => {
    try {
      const res = await api.get('/api/notifications?unread=true');
      setCount(res.data?.length || 0);
    } catch {}
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <span>🔔</span>
      {count > 0 && <span style={{ marginLeft: 4 }}>({count})</span>}
    </div>
  );
}
