import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import WorkspacePage from './pages/WorkspacePage';
import PageView from './pages/PageView';
import SearchPage from './pages/SearchPage';
import Navbar from './components/Navbar';

let socket: Socket | null = null;

export default function App() {
  const navigate = useNavigate();

  useEffect(() => {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
    const token = localStorage.getItem('kh_token') || '';
    socket = io(`${wsUrl}/ws`, {
      transports: ['websocket'],
      auth: { token },
    });

    socket.on('connect', () => {});
    socket.on('disconnect', () => {});

    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, []);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/w/:slug" element={<WorkspacePage socket={socket} />} />
        <Route path="/w/:slug/p/:pageSlug" element={<PageView socket={socket} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}
