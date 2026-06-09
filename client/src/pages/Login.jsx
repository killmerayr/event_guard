import { useState, useEffect } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../styles/auth.css';

export default function Login() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Переключатели экранов верификации
  const [isVerifying, setIsVerifying] = useState(false); // Активация почты (403)
  const [is2FA, setIs2FA] = useState(false);             // Двухфакторка при входе (200 + requires2FA)
  
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingAccountId, setPendingAccountId] = useState(null);
  const [pendingEmail, setPendingEmail] = useState('');

  // Таймер для повторной отправки кода (в секундах)
  const [countdown, setCountdown] = useState(0);

  // Предполагаем, что ты добавил resendVerificationCode в AuthContext
  const { login: loginUser, verifyEmail, verifyLogin, resendVerificationCode, isAuthenticated } = useAuth();
  const { error: showError, success: showSuccess } = useToast();
  const navigate = useNavigate();

  // Логика работы таймера обратного отсчета
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const resetCodeInput = () => {
    setVerificationCode('');
  };

  // Запуск таймера при отправке/переотправке кода
  const startCountdown = () => {
    setCountdown(60);
  };

  // 1. Стандартный сабмит логина и пароля
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await loginUser(login, password);
      
      if (res && res.requires2FA) {
        setPendingAccountId(res.data.account_id);
        resetCodeInput();
        setIs2FA(true); 
        startCountdown(); // Запускаем таймер для 2FA
        showSuccess('Verification code sent to your email.');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      if (err && err.status === 403 && err.data) {
        setPendingAccountId(err.data.account_id);
        setPendingEmail(err.data.email || 'your email');
        resetCodeInput();
        setIsVerifying(true);
        startCountdown(); // Запускаем таймер для подтверждения регистрации
        showSuccess('Please verify your email to complete registration.');
      } else {
        showError(err.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Сабмит кода для 2FA
  const handle2FASubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await verifyLogin(pendingAccountId, verificationCode.trim());
      showSuccess('Welcome back! Login successful.');
      navigate('/dashboard');
    } catch (err) {
      showError(err.message || 'Invalid or expired 2FA code');
    } finally {
      setLoading(false);
    }
  };

  // 3. Сабмит кода активации аккаунта (регистрация)
  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await verifyEmail(pendingAccountId, verificationCode.trim());
      showSuccess('Email verified successfully! Logging you in...');
      
      setIsVerifying(false);
      const res = await loginUser(login, password);
      if (res && res.requires2FA) {
        setPendingAccountId(res.data.account_id);
        resetCodeInput();
        setIs2FA(true);
        startCountdown();
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      showError(err.message || 'Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
  };

  // Хэндлер повторной отправки кода (работает для обоих экранов)
  const handleResendCode = async () => {
    if (countdown > 0 || loading) return;
    setLoading(true);
    
    try {
      // Если у тебя на бэке один эндпоинт для ресенда — вызываем его. 
      // Если нет, для 2FA можно просто повторно вызвать loginUser(login, password)
      if (is2FA) {
        await loginUser(login, password);
      } else {
        await resendVerificationCode(pendingAccountId);
      }
      
      startCountdown();
      showSuccess('A new verification code has been sent to your email.');
      resetCodeInput();
    } catch (err) {
      showError(err.message || 'Failed to resend verification code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        
        {/* РЕЖИМ А: ДОВЕРИФИКАЦИЯ РЕГИСТРАЦИИ */}
        {isVerifying && (
          <>
            <h1>Confirm Your Email</h1>
            <p style={{ color: '#666', marginBottom: '20px', textAlign: 'center', fontSize: '14px' }}>
              Your account is not verified yet. Enter the 6-digit code sent to <strong>{pendingEmail}</strong>.
            </p>
            
            <form onSubmit={handleVerifySubmit}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label htmlFor="verificationCode">Activation Code</label>
                <input
                  id="verificationCode"
                  type="text"
                  maxLength="6"
                  pattern="\d{6}"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  required
                  style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '4px' }}
                  disabled={loading}
                />
              </div>

              <button type="submit" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>

            {/* Визуальный блок повторной отправки кода */}
            <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '14px' }}>
              {countdown > 0 ? (
                <span style={{ color: '#888' }}>Resend code in <strong>{countdown}s</strong></span>
              ) : (
                <span 
                  style={{ color: '#007bff', cursor: 'pointer', fontWeight: '500' }} 
                  onClick={handleResendCode}
                >
                  Resend Code
                </span>
              )}
            </div>

            <p className="auth-footer" style={{ marginTop: '20px' }}>
              <span style={{ color: '#007bff', cursor: 'pointer' }} onClick={() => setIsVerifying(false)}>
                Back to Login Form
              </span>
            </p>
          </>
        )}

        {/* РЕЖИМ Б: ДВУХФАКТОРНАЯ АУТЕНТИФИКАЦИЯ (2FA) */}
        {is2FA && (
          <>
            <h1>Security Verification</h1>
            <p style={{ color: '#666', marginBottom: '20px', textAlign: 'center', fontSize: '14px' }}>
              Enter the 6-digit confirmation code sent to your registered email address.
            </p>
            
            <form onSubmit={handle2FASubmit}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label htmlFor="2faCode">Secure 2FA Code</label>
                <input
                  id="2faCode"
                  type="text"
                  maxLength="6"
                  pattern="\d{6}"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  required
                  style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '4px', borderColor: '#28a745' }}
                  disabled={loading}
                />
              </div>

              <button type="submit" style={{ backgroundColor: '#28a745' }} disabled={loading}>
                {loading ? 'Checking...' : 'Confirm & Login'}
              </button>
            </form>

            {/* Визуальный блок повторной отправки кода для 2FA */}
            <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '14px' }}>
              {countdown > 0 ? (
                <span style={{ color: '#888' }}>Resend code in <strong>{countdown}s</strong></span>
              ) : (
                <span 
                  style={{ color: '#28a745', cursor: 'pointer', fontWeight: '500' }} 
                  onClick={handleResendCode}
                >
                  Resend Code
                </span>
              )}
            </div>

            <p className="auth-footer" style={{ marginTop: '20px' }}>
              <span style={{ color: '#007bff', cursor: 'pointer' }} onClick={() => setIs2FA(false)}>
                Back to Login Form
              </span>
            </p>
          </>
        )}

        {/* РЕЖИМ В: СТАНДАРТНЫЙ ВХОД */}
        {!isVerifying && !is2FA && (
          <>
            <h1>Login</h1>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="login">Login</label>
                <input
                  id="login"
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Enter your login"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                />
              </div>

              <button type="submit" disabled={loading}>
                {loading ? 'Processing...' : 'Next'}
              </button>
            </form>

            <p className="auth-footer">
              Don't have an account? <Link to="/register">Register here</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}