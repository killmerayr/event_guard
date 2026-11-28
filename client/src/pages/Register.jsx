import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../styles/auth.css';

export default function Register() {
  const [formData, setFormData] = useState({
    surname: '',
    name: '',
    login: '',
    password: '',
    confirmPassword: '',
    email: ''
  });
  
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [registeredAccountId, setRegisteredAccountId] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { register: registerUser, verifyEmail, isAuthenticated } = useAuth();
  const { error: showError, success: showSuccess } = useToast();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // 1. Отправка формы регистрации
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      showError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const registerData = { ...formData };
      delete registerData.confirmPassword;

      // Права доступа здесь больше не передаются! Бэкенд выставит их сам строго по имени роли.
      const response = await registerUser(registerData);
      
      if (response && response.data && response.data.account_id) {
        setRegisteredAccountId(response.data.account_id);
      } else {
        throw new Error('Server did not return account identification');
      }

      showSuccess('Registration code sent to your email!');
      setIsVerifying(true);
    } catch (err) {
      showError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // 2. Отправка 6-значного кода подтверждения
  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await verifyEmail(registeredAccountId, verificationCode.trim());
      showSuccess('Email verified successfully! You can now log in.');
      navigate('/login');
    } catch (err) {
      showError(err.message || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card register-card">
        
        {/* РЕЖИМ 1: ВВОД КОДА ИЗ ПИСЬМА */}
        {isVerifying ? (
          <>
            <h1>Confirm Your Email</h1>
            <p style={{ color: '#666', marginBottom: '20px', textAlign: 'center', fontSize: '14px' }}>
              We have sent a 6-digit confirmation code to <strong>{formData.email}</strong>.
            </p>
            
            <form onSubmit={handleVerifySubmit}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label htmlFor="verificationCode">Verification Code</label>
                <input
                  id="verificationCode"
                  name="verificationCode"
                  type="text"
                  maxLength="6"
                  pattern="\d{6}"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  required
                  style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '4px' }}
                  disabled={loading}
                />
              </div>

              <button type="submit" className="auth-button" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>

            <p className="auth-footer">
              Didn't get the code? <span style={{ color: '#007bff', cursor: 'pointer' }} onClick={() => setIsVerifying(false)}>Back to registration</span>
            </p>
          </>
        ) : (
          
          /* РЕЖИМ 2: СТАНДАРТНАЯ ФОРМА РЕГИСТРАЦИИ */
          <>
            <h1>Register</h1>
            
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="surname">Surname *</label>
                  <input
                    id="surname"
                    name="surname"
                    type="text"
                    value={formData.surname}
                    onChange={handleChange}
                    placeholder="Surname"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="name">Name *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Name"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="login">Login *</label>
                  <input
                    id="login"
                    name="login"
                    type="text"
                    value={formData.login}
                    onChange={handleChange}
                    placeholder="Choose a login"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email *</label>
                  <input
                    id="email"
                    name="email"
                    type="text"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="password">Password *</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 8 characters"
                    required
                    minLength="8"
                    disabled={loading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password *</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm password"
                    required
                    minLength="8"
                    disabled={loading}
                  />
                </div>
              </div>

              <button type="submit" className="auth-button" disabled={loading}>
                {loading ? 'Registering...' : 'Register'}
              </button>
            </form>

            <p className="auth-footer">
              Already have an account? <Link to="/login">Login here</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}