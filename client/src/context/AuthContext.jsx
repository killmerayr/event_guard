import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUserProfile = useCallback(async () => {
    try {
      const response = await authAPI.getProfile();
      setUser(response.data.data);
      setError(null);
    } catch (err) {
      setUser(null);
      setError(err.response?.data?.message || 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Auth cookies are httpOnly and are unavailable through document.cookie.
    void Promise.resolve().then(fetchUserProfile);
  }, [fetchUserProfile]);

  const register = async (data) => {
    try {
      const response = await authAPI.register(data);
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('Registration failed');
    }
  };

  // ИСПРАВЛЕНО: Теперь передаем данные единым объектом с правильным ключом account_id
  const verifyEmail = async (accountId, code) => {
    try {
      const response = await authAPI.verifyEmail({ account_id: accountId, code });
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('Verification failed');
    }
  };

  const login = async (username, password) => {
    try {
      const response = await authAPI.login({ login: username, password });
      
      if (response.data && response.data.requires2FA) {
        return response.data;
      }

      await fetchUserProfile();
      return response.data;
    } catch (err) {
      if (err.response && err.response.status === 403) {
        throw err.response.data; 
      }
      throw err.response?.data || new Error('Login failed');
    }
  };

  const verifyLogin = async (accountId, code) => {
    try {
      const response = await authAPI.verifyLogin({ account_id: accountId, code });
      await fetchUserProfile();
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('2FA verification failed');
    }
  };

  // ИСПРАВЛЕНО: Перенесено внутрь AuthProvider, чтобы метод был доступен через контекст
  const resendVerificationCode = async (accountId) => {
    try {
      const response = await authAPI.resendCode({ account_id: accountId });
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('Failed to resend code');
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (data) => {
    try {
      const response = await authAPI.updateProfile(data);
      await fetchUserProfile();
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('Failed to update profile');
    }
  };

  const changePassword = async (currentPassword, newPassword, confirmPassword) => {
    try {
      const response = await authAPI.changePassword({
        currentPassword,
        newPassword,
        confirmPassword
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || new Error('Failed to change password');
    }
  };

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    register,
    verifyEmail,
    login,
    verifyLogin,
    resendVerificationCode, // ИСПРАВЛЕНО: Добавлено в контекст
    logout,
    updateProfile,
    changePassword
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};