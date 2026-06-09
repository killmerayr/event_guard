import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, minLevel = 1 }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  // 1. Если не залогинен — отправляем на вход
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 2. Если залогинен, но уровень прав меньше требуемого — отправляем на главную
  if (user && user.access_level_id < minLevel) {
    return <Navigate to="/dashboard" replace />;
  }

  // 3. Если всё ок — рендерим защищенную страницу
  return children;
}