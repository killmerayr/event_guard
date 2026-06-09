import { useEffect, useState } from 'react';
import { usersAPI } from '../services/api'; 
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user: currentUser } = useAuth();
  const { error: showError, success: showSuccess } = useToast();

  // Иерархия уровней доступа (Полностью совпадает с логикой бэкенда)
  const roles = [
    { id: 1, name: 'Security Guard' },
    { id: 2, name: 'Manager' },
    { id: 3, name: 'Admin' }
  ];

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersAPI.getAll();
      setUsers(response.data?.data || response.data || []);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to load users');
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { 
    fetchUsers(); 
  }, []);

  const handleRoleChange = async (userId, newRoleId) => {
    try {
      await usersAPI.updateRole(userId, Number(newRoleId));
      showSuccess('User role updated');
      setUsers(prev => prev.map(u => u.account_id === userId ? { ...u, access_level_id: Number(newRoleId) } : u));
    } catch (err) { 
      showError(err.response?.data?.message || 'Failed to update role'); 
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await usersAPI.delete(userId);
      showSuccess('User deleted');
      setUsers(prev => prev.filter(u => u.account_id !== userId));
    } catch (err) { 
      showError(err.response?.data?.message || 'Failed to delete user'); 
    }
  };

  // Проверка: является ли текущий аккаунт в таблице авторизованным админом
  const isSelf = (userId) => {
    return userId === currentUser?.id || userId === currentUser?.account_id;
  };

  if (loading) return <div style={{ padding: '20px', textAlign: 'center' }}>Loading...</div>;

  return (
    <div style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
      <h2>User Management (Admin Panel)</h2>
      <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #eee', background: '#f9f9f9' }}>
              <th style={{ padding: '12px' }}>Name</th>
              <th style={{ padding: '12px' }}>Login</th>
              <th style={{ padding: '12px' }}>Role</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.account_id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: isSelf(u.account_id) ? '600' : 'normal' }}>
                  {`${u.surname} ${u.name}`} {isSelf(u.account_id) && <span style={{ color: '#888', fontSize: '0.85em' }}>(You)</span>}
                </td>
                <td style={{ padding: '12px' }}>{u.login}</td>
                <td style={{ padding: '12px' }}>
                  <select 
                    value={u.access_level_id} 
                    onChange={(e) => handleRoleChange(u.account_id, e.target.value)} 
                    disabled={isSelf(u.account_id)}
                    style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #ccc', cursor: isSelf(u.account_id) ? 'not-allowed' : 'pointer' }}
                  >
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </td>
                <td style={{ padding: '12px', textAlign: 'center' }}>
                  <button 
                    onClick={() => handleDelete(u.account_id)} 
                    disabled={isSelf(u.account_id)} 
                    style={{ 
                      background: isSelf(u.account_id) ? '#ccc' : '#dc3545', 
                      color: '#fff', 
                      border: 'none', 
                      padding: '6px 12px', 
                      borderRadius: '4px', 
                      cursor: isSelf(u.account_id) ? 'not-allowed' : 'pointer' 
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#888' }}>No users found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}