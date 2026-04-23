import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Phone, Key, ArrowRight } from 'lucide-react';

const API_URL = ''; // Use relative path for Vite proxy

export default function AttendeeLogin() {
  const [formData, setFormData] = useState({ phone_number: '', pin: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/attendee/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('attendee_user', JSON.stringify(data));
        navigate('/member/dashboard');
      } else {
        setError(data.detail || 'Login failed. Check your data and PIN.');
      }
    } catch (err) {
      setError('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '20px' }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card" style={{ width: '100%', maxWidth: '400px', borderRadius: '24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '15px', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px auto', boxShadow: '0 8px 16px rgba(16, 185, 129, 0.3)' }}>
            <User color="white" size={30} />
          </div>
          <h2 className="text-gradient">Welcome To EcoPass</h2>
          <p style={{ color: 'var(--text-muted)' }}>Enter your details to access your pass</p>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>{error}</div>}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={16} /> Phone Number
            </label>
            <input 
              type="text" 
              placeholder="e.g. 08123456789" 
              value={formData.phone_number}
              onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
              required 
            />
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Key size={16} /> 4-Digit PIN
            </label>
            <input 
              type="password" 
              placeholder="••••" 
              maxLength={4}
              value={formData.pin}
              onChange={(e) => setFormData({...formData, pin: e.target.value})}
              required 
            />
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '5px' }}>PIN is provided by the event organizer via email.</p>
          </div>

          <button type="submit" className="btn" disabled={loading} style={{ marginTop: '10px', height: '55px', fontSize: '1.1rem' }}>
            {loading ? 'Verifying...' : (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                Access My Pass <ArrowRight size={20} />
              </span>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
