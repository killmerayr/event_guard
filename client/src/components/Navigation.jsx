import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/navigation.css';

export default function Navigation() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/dashboard" className="nav-logo">
          Event Security System
        </Link>

        <ul className="nav-menu">
          {isAuthenticated ? (
            <>
              <li className="nav-item">
                <Link to="/dashboard" className="nav-link">
                  Dashboard
                </Link>
              </li>
              <li className="nav-item">
                <Link to="/incidents" className="nav-link">
                  Incidents
                </Link>
              </li>
              {user?.access_level_id >= 2 && (
                <li className="nav-item">
                  <Link to="/management" className="nav-link">
                    Data management
                  </Link>
                </li>
              )}
              <li className="nav-item">
                <Link to="/map" className="nav-link">
                  Map
                </Link>
              </li>
              <li className="nav-item">
                <Link to="/profile" className="nav-link">
                  Profile
                </Link>
              </li>
              <li className="nav-item">
                <span className="nav-user" style={{ color: '#fff', marginLeft: '10px' }}>
                  {user?.name} {user?.surname} 
                  <span className="role-badge" style={{ color: '#ccc', fontSize: '12px' }}>
                    {user?.access_level_name ? ` (${user.access_level_name})` : ' (Guard)'}
                  </span>
                </span>
              </li>
              <li className="nav-item">
                <button onClick={handleLogout} className="nav-logout" style={{ marginLeft: '15px' }}>
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/login" className="nav-link">
                  Login
                </Link>
              </li>
              <li className="nav-item">
                <Link to="/register" className="nav-link">
                  Register
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}