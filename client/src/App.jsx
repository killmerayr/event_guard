import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navigation from './components/Navigation';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import EventForm from './pages/EventForm';
import IncidentForm from './pages/IncidentForm';
import Incidents from './pages/Incidents';
import Map from './pages/Map';
import AdminUsers from './pages/AdminUsers';
import DataManagement from './pages/DataManagement';
import './styles/index.css';

function App() {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Navigation />
          <Toast />
          <Routes>
            {/* Публичные роуты */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Защищенные роуты для всех авторизованных (minLevel = 1 по дефолту) */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/create"
              element={
                <ProtectedRoute>
                  <EventForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/edit"
              element={
                <ProtectedRoute>
                  <EventForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/incidents/new"
              element={
                <ProtectedRoute>
                  <IncidentForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/incidents"
              element={
                <ProtectedRoute>
                  <Incidents />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/map"
              element={
                <ProtectedRoute>
                  <Map />
                </ProtectedRoute>
              }
            />

            {/* ИСПРАВЛЕНО: Путь совпадает с кнопкой (/admin-panel) и защищен строго для уровня 3 (Admin) */}
            <Route
              path="/admin-panel"
              element={
                <ProtectedRoute minLevel={3}>
                  <AdminUsers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/management"
              element={
                <ProtectedRoute minLevel={2}>
                  <DataManagement />
                </ProtectedRoute>
              }
            />

            {/* Редиректы для обработки пустых или несуществующих путей */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;