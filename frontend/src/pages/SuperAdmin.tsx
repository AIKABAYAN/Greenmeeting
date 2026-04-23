import { useState, useEffect } from 'react';
import { Building2, Activity, ShieldAlert, ExternalLink, PlusCircle, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = ''; // Use relative path for Vite proxy

export default function SuperAdmin() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [newCompany, setNewCompany] = useState({ company_name: '', subdomain: '' });
  const [newAdmin, setNewAdmin] = useState({ email: '', password: '', full_name: '', company_id: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCompanies = async () => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }
    try {
      const res = await fetch(`${API_URL}/companies`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) { navigate('/login'); return; }
      const data = await res.json();
      if (Array.isArray(data)) {
        setCompanies(data);
      }
    } catch(err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleCreateCompany = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/companies`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newCompany)
      });
      const data = await res.json();
      if (res.ok) {
        setCompanies([...companies, data]);
        setMessage(`Tenant "${data.company_name}" created successfully!`);
        setNewCompany({ company_name: '', subdomain: '' });
      } else {
        setMessage(`Error: ${data.detail}`);
      }
    } catch(err) {
      setMessage('Network error');
    }
  };

  const handleCreateAdmin = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newAdmin)
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Admin user ${data.email} created successfully!`);
        setNewAdmin({ email: '', password: '', full_name: '', company_id: '' });
      } else {
        setMessage(`Error: ${data.detail}`);
      }
    } catch(err) {
      setMessage('Network error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
      <header style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '10px' }}>SaaS Multi-Tenant Controller</h1>
          <p style={{ color: 'var(--text-muted)' }}>Master management for GreenMeeting platform tenants.</p>
        </div>
        <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} className="btn btn-secondary">
          <LogOut size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}}/> Logout
        </button>
      </header>

      {message && (
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="alert alert-success">
          {message}
        </motion.div>
      )}

      <div className="dashboard-grid">
        <section className="glass-card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PlusCircle className="text-gradient" size={24} /> Register New Tenant
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
            Create a new isolated environment for your client.
          </p>
          
          <form onSubmit={handleCreateCompany} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div className="input-group">
              <label className="input-label">Company Name</label>
              <input 
                type="text" 
                placeholder="e.g. PT Tri Baraka Jaya" 
                value={newCompany.company_name}
                onChange={(e) => setNewCompany({...newCompany, company_name: e.target.value})}
                required 
              />
            </div>
            <div className="input-group">
              <label className="input-label">Desired Subdomain</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  placeholder="pitibaraka" 
                  value={newCompany.subdomain}
                  onChange={(e) => setNewCompany({...newCompany, subdomain: e.target.value})}
                  required 
                  style={{ paddingRight: '140px' }}
                />
                <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  .greenmeeting.id
                </span>
              </div>
            </div>
            <button type="submit" className="btn" style={{ marginTop: '10px' }}>Onboard Company</button>
          </form>
        </section>

        <section className="glass-card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Activity className="text-gradient" size={24} /> Active SaaS Tenants
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
            Currently managing {companies.length} independent organizations.
          </p>

          {loading ? <p>Loading tenants...</p> : companies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', border: '1px dashed var(--border)', borderRadius: '12px' }}>
              <Building2 size={40} style={{ color: 'var(--border)', marginBottom: '10px' }} />
              <p style={{ color: 'var(--text-muted)' }}>No tenants onboarded yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {companies.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                  <div>
                    <h4 style={{ margin: 0 }}>{c.company_name}</h4>
                    <code style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{c.subdomain}.greenmeeting.id</code>
                  </div>
                  <Link to={`/tenant/${c.id}`} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}>
                    Manage <ExternalLink size={14} />
                  </Link>
                </div>
              ))}
            </div>
          )}
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '20px', padding: '10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
            <ShieldAlert size={16} color="var(--primary)" />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Logical data isolation is strictly enforced.</span>
          </div>
        </section>
      </div>

      <section className="glass-card" style={{ marginTop: '30px' }}>
        <h3><ShieldAlert size={20} className="text-gradient" /> Create Tenant Admin</h3>
        <form onSubmit={handleCreateAdmin} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '20px' }}>
          <div className="input-group">
            <label className="input-label">Select Company</label>
            <select value={newAdmin.company_id} onChange={(e) => setNewAdmin({...newAdmin, company_id: e.target.value})} required>
              <option value="">-- Select Company --</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Admin Name</label>
            <input type="text" placeholder="Full Name" value={newAdmin.full_name} onChange={(e) => setNewAdmin({...newAdmin, full_name: e.target.value})} required />
          </div>
          <div className="input-group">
            <label className="input-label">Email</label>
            <input type="email" placeholder="admin@email.com" value={newAdmin.email} onChange={(e) => setNewAdmin({...newAdmin, email: e.target.value})} required />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input type="password" placeholder="Password" value={newAdmin.password} onChange={(e) => setNewAdmin({...newAdmin, password: e.target.value})} required />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '20px' }}>
            <button type="submit" className="btn" style={{ width: '100%' }}>Create Admin credentials</button>
          </div>
        </form>
      </section>
    </motion.div>
  );
}
