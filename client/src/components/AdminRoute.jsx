import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-spinner">Checking permissions...</div>;
  
  const isAdmin = user && user.access_level_id === 1; // 1 - это Админ
  return isAdmin ? <Outlet /> : <Navigate to="/dashboard" replace />;
}