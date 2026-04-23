import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Users, Ticket, Calendar, Upload, LayoutPanelLeft, LogOut, Award, Clock, FileText, Download, MapPin, Activity, ShieldCheck, Plus, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

const API_URL = ''; // Use relative path for Vite proxy

export default function Admin() {
  const { company_id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('event');
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [tiers, setTiers] = useState<any[]>([]);
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [staffs, setStaffs] = useState<any[]>([]);

  const [newVoucher, setNewVoucher] = useState({ name: '', quota: 50, eligible_tiers: [] as string[] });
  const [newCerfiticate, setNewCertificate] = useState({ title: '', template_url: '' });
  const [newSession, setNewSession] = useState({ title: '', start_time: '', location: '' });
  const [newResource, setNewResource] = useState({ title: '', file_url: '' });
  const [currentEvent, setCurrentEvent] = useState<any>(null);
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [broadcastIndex, setBroadcastIndex] = useState(-1);

  useEffect(() => {
    if (!company_id) return;
    
    const fetchInitialData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const cRes = await fetch(`${API_URL}/companies/${company_id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (cRes.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        if (cRes.ok) {
          const cData = await cRes.json();
          setCompany(cData);
        }

        const eRes = await fetch(`${API_URL}/companies/${company_id}/events`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (eRes.ok) {
          const eData = await eRes.json();
          setEvents(eData);
        }
      } catch (err) {
        console.error("Failed to load admin data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [company_id, navigate]);

  const fetchTiersAndVouchers = async (evtId: string) => {
    try {
      const tRes = await fetch(`${API_URL}/events/${evtId}/tiers`);
      setTiers(await tRes.json());
      const vRes = await fetch(`${API_URL}/events/${evtId}/vouchers`);
      setVouchers(await vRes.json());
      const cRes = await fetch(`${API_URL}/events/${evtId}/certificates`);
      setCertificates(await cRes.json());
      const sRes = await fetch(`${API_URL}/events/${evtId}/sessions`);
      setSessions(await sRes.json());
      const rRes = await fetch(`${API_URL}/events/${evtId}/resources`);
      setResources(await rRes.json());
      fetchStaffs(evtId);
    } catch (err) { console.error(err); }
  }

  const fetchStaffs = async (eventId: string) => {
    if (!eventId) return;
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/staff`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStaffs(data);
      } else {
        console.error("Failed to fetch staff, status:", res.status);
      }
    } catch (err) { console.error("Fetch staff error:", err); }
  };

  useEffect(() => {
    if (currentEvent) {
      fetchUsers();
      fetchTiersAndVouchers(currentEvent.id);
    }
  }, [currentEvent]);

  const fetchUsers = async () => {
    if (!currentEvent) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/events/${currentEvent.id}/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setUsers(data);
    } catch(err) { console.error(err); }
  }

  const handleCreateNewEvent = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const title = e.target.eventTitle.value;
    const slug = e.target.eventSlug.value;
    try {
      const res = await fetch(`${API_URL}/companies/${company_id}/events`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`},
        body: JSON.stringify({ title, event_slug: slug })
      });
      if (res.ok) {
        const newEvt = await res.json();
        
        await fetch(`${API_URL}/events/${newEvt.id}/tiers`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`},
          body: JSON.stringify({ tier_name: 'Regular' })
        });
        
        setEvents([...events, newEvt]);
        e.target.reset();
        setMessage('Event created successfully!');
      }
    } catch(err) { console.error(err); }
  }

  const handleFileUpload = async (e: any) => {
    e.preventDefault();
    if (!currentEvent) return;
    const file = e.target.csvFile.files[0];
    if(!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setMessage('Uploading...');
    try {
      const res = await fetch(`${API_URL}/companies/${company_id}/events/${currentEvent.id}/users/bulk`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      setMessage(`Imported: ${data.imported}. Errors: ${data.errors?.length || 0}`);
      fetchUsers();
    } catch(err) {
      setMessage('Failed to upload CSV');
    }
  }

  const handleCreateVoucher = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/events/${currentEvent.id}/vouchers`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newVoucher)
      });
      if (res.ok) {
        setMessage('Voucher created successfully!');
        setNewVoucher({ name: '', quota: 50, eligible_tiers: [] });
        fetchTiersAndVouchers(currentEvent.id);
      }
    } catch(err) { console.error(err); }
  }

  const handleCreateCertificate = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/events/${currentEvent.id}/certificates`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newCerfiticate)
      });
      if (res.ok) {
        setMessage('Certificate created successfully!');
        setNewCertificate({ title: '', template_url: '' });
        fetchTiersAndVouchers(currentEvent.id);
      }
    } catch(err) { console.error(err); }
  }

  const handleCreateSession = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/events/${currentEvent.id}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newSession)
      });
      if (res.ok) {
        setNewSession({ title: '', start_time: '', location: '' });
        fetchTiersAndVouchers(currentEvent.id);
      }
    } catch(err) { console.error(err); }
  }

  const handleCreateResource = async (e: any) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/events/${currentEvent.id}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newResource)
      });
      if (res.ok) {
        setNewResource({ title: '', file_url: '' });
        fetchTiersAndVouchers(currentEvent.id);
      }
    } catch(err) { console.error(err); }
  }

  const handleUpdateEvent = async (e: any) => {
     e.preventDefault();
     const token = localStorage.getItem('token');
     try {
       const res = await fetch(`${API_URL}/events/${currentEvent.id}`, {
         method: 'PUT',
         headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
         body: JSON.stringify(currentEvent)
       });
       if (res.ok) setMessage('Event Updated!');
     } catch(err) { console.error(err); }
  }

  if (!company_id) {
    return (
      <div className="glass-card" style={{textAlign: 'center'}}>
        <h3>No Company Selected</h3>
        <p>Please select a tenant from the SaaS Controller first.</p>
        <Link to="/admin" className="btn" style={{textDecoration: 'none'}}>Go to SaaS Controller</Link>
      </div>
    );
  }

  if (loading) return <div>Loading Tenant Dashboard...</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px'}}>
        <h1 className="text-gradient" style={{margin: 0}}>{company?.company_name} Dashboard</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} className="btn btn-secondary" style={{ padding: '4px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <LogOut size={14} /> Logout
          </button>
          <div style={{background: 'rgba(52, 211, 153, 0.1)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', color: 'var(--primary)', border: '1px solid var(--primary)' }}>
            Tenant ID: {company_id.slice(0,8)}...
          </div>
        </div>
      </div>
      <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>
        Managing Paperless Events for <strong>{company?.subdomain}.greenmeeting.id</strong>
      </p>

      {message && <div className="alert alert-success">{message}</div>}

      {!currentEvent ? (
        <div>
          <div className="glass-card" style={{ marginBottom: '30px' }}>
            <h3>Your Events</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', marginTop: '20px' }}>
              {events.map((evt, idx) => (
                <div key={idx} className="glass-card" style={{ border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column' }} onClick={() => setCurrentEvent(evt)} onMouseOver={(e) => e.currentTarget.style.borderColor='var(--primary)'} onMouseOut={(e) => e.currentTarget.style.borderColor='var(--border)'}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '1.2rem'}}>{evt.title}</h4>
                  <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', flex: 1}}><MapPin size={12} style={{marginRight: '4px'}}/> {evt.location || 'Location not set'}</p>
                  <button className="btn" style={{ width: '100%', marginTop: '15px' }}>Manage Event</button>
                </div>
              ))}
              {events.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No events found. Start by creating one!</p>}
            </div>
          </div>

          <div className="glass-card">
            <h3>Create New Event</h3>
            <form onSubmit={handleCreateNewEvent} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '15px', alignItems: 'end', marginTop: '15px' }}>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label">Event Title</label>
                <input type="text" name="eventTitle" placeholder="e.g. Annual Summit 2026" required />
              </div>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label">Event Slug (URL identifier)</label>
                <input type="text" name="eventSlug" placeholder="e.g. summit-2026" required />
              </div>
              <button type="submit" className="btn">Create Event</button>
            </form>
          </div>
        </div>
      ) : (
        <div>
          <button className="btn btn-secondary" onClick={() => {setCurrentEvent(null); setMessage('');}} style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '5px' }}>
            ← Back to Events List
          </button>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{margin: 0}}>{currentEvent.title}</h2>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', opacity: 0.5 }}>ID: {currentEvent.id}</span>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', overflowX: 'auto', paddingBottom: '5px' }}>
            <button className={`btn ${activeTab === 'event' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('event')} style={{ whiteSpace: 'nowrap' }}>
              <Calendar size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Event Details
            </button>
            <button className={`btn ${activeTab === 'users' ? '' : 'btn-secondary'}`} onClick={() => { setActiveTab('users'); fetchUsers(); }} style={{ whiteSpace: 'nowrap' }}>
              <Users size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Attendees
            </button>
            <button className={`btn ${activeTab === 'vouchers' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('vouchers')} style={{ whiteSpace: 'nowrap' }}>
              <Ticket size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Vouchers
            </button>
            <button className={`btn ${activeTab === 'rundown' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('rundown')} style={{ whiteSpace: 'nowrap' }}>
              <Clock size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Rundown
            </button>
            <button className={`btn ${activeTab === 'materials' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('materials')} style={{ whiteSpace: 'nowrap' }}>
              <FileText size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Materials
            </button>
            <button className={`btn ${activeTab === 'certs' ? '' : 'btn-secondary'}`} onClick={() => setActiveTab('certs')} style={{ whiteSpace: 'nowrap' }}>
              <Award size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Certificates
            </button>
            <button className={`btn ${activeTab === 'staff' ? '' : 'btn-secondary'}`} onClick={() => { setActiveTab('staff'); fetchStaffs(currentEvent.id); }} style={{ whiteSpace: 'nowrap' }}>
              <ShieldCheck size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}} /> Staff
            </button>
          </div>

      {activeTab === 'event' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
             <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '20px' }}>
                <div style={{ background: 'rgba(52, 211, 153, 0.1)', padding: '12px', borderRadius: '12px' }}>
                   <Users color="var(--primary)" size={24} />
                </div>
                <div>
                   <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Attendees</div>
                   <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{users.length}</div>
                </div>
             </div>
             <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '20px' }}>
                <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '12px', borderRadius: '12px' }}>
                   <Activity color="#3b82f6" size={24} />
                </div>
                <div>
                   <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Check-in Rate</div>
                   <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {users.length > 0 ? Math.round((users.filter(u => u.is_present).length / users.length) * 100) : 0}%
                   </div>
                </div>
             </div>
             <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '20px' }}>
                <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: '12px', borderRadius: '12px' }}>
                   <Ticket color="#f59e0b" size={24} />
                </div>
                <div>
                   <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Vouchers Used</div>
                   <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>-</div>
                </div>
             </div>
          </div>

          <div className="glass-card">
          <div style={{display: 'flex', justifyContent: 'space-between'}}>
            <h3>Event Configuration</h3>
            <button className="btn btn-secondary" style={{padding: '4px 8px', fontSize: '0.8rem'}}><LayoutPanelLeft size={14}/> Change Event</button>
          </div>
          
          <form onSubmit={handleUpdateEvent} style={{display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '10px'}}>
             <div className="input-group">
                <label className="input-label">Event Title</label>
                <input type="text" value={currentEvent.title} onChange={(e) => setCurrentEvent({...currentEvent, title: e.target.value})} required />
             </div>
             <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
               <div className="input-group">
                  <label className="input-label">Location Name</label>
                  <input type="text" placeholder="e.g. Grand Ballroom" value={currentEvent.location || ''} onChange={(e) => setCurrentEvent({...currentEvent, location: e.target.value})} />
               </div>
               <div className="input-group">
                  <label className="input-label">Google Maps URL</label>
                  <input type="text" placeholder="https://goo.gl/maps/..." value={currentEvent.location_url || ''} onChange={(e) => setCurrentEvent({...currentEvent, location_url: e.target.value})} />
               </div>
             </div>
             <button type="submit" className="btn" style={{alignSelf: 'flex-start'}}>Update Event Details</button>
          </form>

          <hr style={{ borderColor: 'var(--border)', margin: '30px 0' }} />
          
          <h4>Import Attendees (CSV)</h4>
          <p className="input-label">Mandatory Headers: <code>full_name, nickname, email, tier_name, phone</code></p>
          <form onSubmit={handleFileUpload} style={{display: 'flex', gap: '10px', marginTop: '10px'}}>
            <input type="file" name="csvFile" accept=".csv" required />
            <button type="submit" className="btn">
              <Upload size={16} style={{marginRight: '8px', verticalAlign: 'text-bottom'}}/> Upload
            </button>
          </form>
          <div style={{marginTop: '15px'}}>
            <a href="/sample_attendees_v3.csv" download style={{fontSize: '0.85rem', color: 'var(--text-muted)'}}>Download Dummy Data Template (Networking Ready)</a>
          </div>

          <hr style={{ borderColor: 'var(--border)', margin: '30px 0' }} />
          
          <h4>Manual Registration (Single)</h4>
          <form style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px'}}>
             <input type="text" placeholder="Full Name" />
             <input type="email" placeholder="Email Address" />
             <input type="text" placeholder="Phone Number" />
             <input type="text" placeholder="Jabatan/Position" />
             <input type="text" placeholder="Industri/Perusahaan" />
             <select>
               <option>Select Tier</option>
               {tiers.map(t => <option key={t.id}>{t.tier_name}</option>)}
             </select>
             <button type="button" className="btn" style={{ gridColumn: 'span 2' }} onClick={() => setMessage('Manual Registration Mocked')}>Register Attendee</button>
          </form>
        </div>
      </div>
      )}

    {activeTab === 'users' && (
      <div className="glass-card">
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
          <h3 style={{margin: 0}}>Registered Attendees</h3>
          <button className="btn" style={{ background: '#25D366', border: 'none' }} onClick={() => setBroadcastIndex(0)}>
            🚀 Broadcast All PINs
          </button>
        </div>

        {broadcastIndex >= 0 && broadcastIndex < users.length && (
          <div className="alert alert-success" style={{ marginBottom: '20px', border: '1px solid #25D366', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(37, 211, 102, 0.1)' }}>
            <span>Broadcasting PIN to: <strong>{users[broadcastIndex].full_name}</strong> ({broadcastIndex + 1}/{users.length})</span>
            <div style={{ display: 'flex', gap: '10px' }}>
                <a 
                  href={`https://wa.me/${users[broadcastIndex].phone_number?.replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${users[broadcastIndex].full_name}, berikut adalah PIN Anda untuk masuk ke aplikasi EcoPass: ${users[broadcastIndex].pin}\n\nSilakan login di: http://192.168.100.151:8888/member`)}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="btn"
                  style={{ padding: '4px 12px', background: '#25D366', border: 'none', fontSize: '0.8rem', textDecoration: 'none' }}
                  onClick={() => setBroadcastIndex(broadcastIndex + 1)}
                >
                  Open WA & Next
                </a>
              <button className="btn btn-secondary" onClick={() => setBroadcastIndex(-1)} style={{ padding: '4px 12px', fontSize: '0.8rem' }}>Cancel</button>
            </div>
          </div>
        )}

        {users.length === 0 ? <p>No attendees yet. Upload a CSV to get started.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '12px' }}>Name</th>
                  <th style={{ padding: '12px' }}>Email</th>
                  <th style={{ padding: '12px' }}>Tier</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Actions</th>
                </tr>
              </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px' }}>{u.full_name} <span style={{color: 'var(--text-muted)', fontSize: '0.8rem'}}>({u.nickname})</span></td>
                      <td style={{ padding: '12px' }}>{u.email}</td>
                      <td style={{ padding: '12px' }}><span style={{background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px'}}>{tiers.find(t=>t.id===u.tier_id)?.tier_name || 'N/A'}</span></td>
                      <td style={{ padding: '12px' }}>{u.is_present ? '✅ Present' : '⏳ Invited'}</td>
                      <td style={{ padding: '12px', display: 'flex', gap: '10px' }}>
                        <a href={`/pass/${u.qr_hash}`} target="_blank" rel="noreferrer" style={{color: 'var(--primary)', fontSize: '0.85rem', textDecoration: 'none'}}>View Pass ↗</a>
                        <a 
                          href={`https://wa.me/${u.phone_number?.replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${u.full_name}, berikut adalah PIN Anda untuk masuk ke aplikasi EcoPass: ${u.pin}\n\nSilakan login di: http://192.168.100.151:8888/member`)}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          style={{color: '#25D366', fontSize: '0.85rem', textDecoration: 'none'}}
                        >
                          Send PIN (WA)
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'vouchers' && (
        <div className="glass-card">
          <h3>Event Rewards & Vouchers</h3>
          <p>Configure items that can be redeemed by attendees.</p>
          
          <form onSubmit={handleCreateVoucher} style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', marginBottom: '30px', border: '1px solid var(--border)' }}>
            <h4 style={{marginTop: 0}}>+ Create New Voucher</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div className="input-group">
                <label className="input-label">Voucher Name</label>
                <input type="text" placeholder="e.g. Free Coffee" value={newVoucher.name} onChange={(e) => setNewVoucher({...newVoucher, name: e.target.value})} required />
              </div>
              <div className="input-group">
                <label className="input-label">Initial Quota</label>
                <input type="number" value={newVoucher.quota} onChange={(e) => setNewVoucher({...newVoucher, quota: parseInt(e.target.value)})} required />
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Eligible Tiers (Hold Ctrl to select multiple)</label>
              <select multiple style={{ height: '80px' }} value={newVoucher.eligible_tiers} onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setNewVoucher({...newVoucher, eligible_tiers: values});
              }}>
                {tiers.map(t => <option key={t.id} value={t.id}>{t.tier_name}</option>)}
              </select>
            </div>
            <button type="submit" className="btn">Create Voucher</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {vouchers.length === 0 ? <p style={{color: 'var(--text-muted)'}}>No vouchers created yet.</p> : vouchers.map(v => (
              <div key={v.id} className="voucher-card" style={{ position: 'relative' }}>
                <div className="voucher-details">
                  <h4>{v.name}</h4>
                  <p>Quota: {v.quota} | Tiers: {v.eligible_tiers?.length || 0} allowed</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{color: 'var(--primary)', fontWeight: 'bold'}}>{v.quota > 0 ? 'ACTIVE' : 'SOLD OUT'}</div>
                  <button 
                    className="btn btn-secondary" 
                    style={{ padding: '6px', color: '#ef4444' }}
                    onClick={() => {
                      if (confirm(`Are you sure you want to delete voucher "${v.name}"?`)) {
                        fetch(`${API_URL}/vouchers/${v.id}`, {
                          method: 'DELETE',
                          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                        }).then(res => {
                          if (res.ok) fetchTiersAndVouchers(currentEvent.id);
                        });
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'rundown' && (
        <div className="glass-card">
          <h3>Event Rundown</h3>
          <form onSubmit={handleCreateSession} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '10px', marginBottom: '30px' }}>
            <input type="time" value={newSession.start_time} onChange={(e) => setNewSession({...newSession, start_time: e.target.value})} required />
            <input type="text" placeholder="Session Title" value={newSession.title} onChange={(e) => setNewSession({...newSession, title: e.target.value})} required />
            <input type="text" placeholder="Location" value={newSession.location} onChange={(e) => setNewSession({...newSession, location: e.target.value})} />
            <button type="submit" className="btn">Add Session</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {sessions.map(s => (
              <div key={s.id} className="glass-card" style={{ display: 'flex', gap: '20px', padding: '15px' }}>
                <div style={{ fontWeight: 'bold', color: 'var(--primary)', minWidth: '60px' }}>{s.start_time}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'bold' }}>{s.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.location}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className="glass-card">
          <h3>Event Materials</h3>
          <form onSubmit={handleCreateResource} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '10px', marginBottom: '30px' }}>
            <input type="text" placeholder="Material Title" value={newResource.title} onChange={(e) => setNewResource({...newResource, title: e.target.value})} required />
            <input type="text" placeholder="File URL (PDF/Slide)" value={newResource.file_url} onChange={(e) => setNewResource({...newResource, file_url: e.target.value})} required />
            <button type="submit" className="btn">Add Link</button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px' }}>
            {resources.map(r => (
              <div key={r.id} className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                <Download size={32} color="var(--primary)" style={{ marginBottom: '10px' }} />
                <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{r.title}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {activeTab === 'certs' && (
        <div className="glass-card">
          <h3>Digital Certificates</h3>
          <p>Issue high-fidelity digital certificates to all attendees.</p>

          <form onSubmit={handleCreateCertificate} style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', marginBottom: '30px', border: '1px solid var(--border)' }}>
            <h4 style={{marginTop: 0}}>+ Issue New Certificate Template</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div className="input-group">
                <label className="input-label">Certificate Title</label>
                <input type="text" placeholder="e.g. Certificate of Attendance" value={newCerfiticate.title} onChange={(e) => setNewCertificate({...newCerfiticate, title: e.target.value})} required />
              </div>
              <div className="input-group">
                <label className="input-label">Template URL (Background Image)</label>
                <input type="text" placeholder="https://..." value={newCerfiticate.template_url} onChange={(e) => setNewCertificate({...newCerfiticate, template_url: e.target.value})} />
              </div>
            </div>
            <button type="submit" className="btn">Add Certificate</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {certificates.length === 0 ? <p style={{color: 'var(--text-muted)'}}>No certificates issued yet.</p> : certificates.map(c => (
              <div key={c.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{margin: 0}}>{c.title}</h4>
                  <p style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Issued on: {new Date(c.issued_date).toLocaleDateString()}</p>
                </div>
                <Award size={24} color="var(--primary)" />
              </div>
            ))}
          </div>
        </div>
      )}
      {activeTab === 'staff' && (
        <div className="staff-management-section">
          <div className="glass-card" style={{ marginBottom: '30px', padding: '25px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '25px' }}>
              <div className="icon-circle"><Plus size={24} color="var(--primary)" /></div>
              <div>
                <h3 style={{ margin: 0 }}>Register Staff Operator</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Create operational accounts for on-site gatekeepers</p>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '15px', alignItems: 'end' }}>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label">Full Name</label>
                <input type="text" id="staffName" placeholder="e.g. Budi Operator" className="input-field" />
              </div>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label">Phone Number</label>
                <input type="tel" id="staffPhone" placeholder="08..." className="input-field" />
              </div>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label">Login PIN</label>
                <input type="text" id="staffPIN" placeholder="1111" defaultValue="1111" className="input-field" />
              </div>
              <button className="btn" onClick={() => {
                const nameEl = document.getElementById('staffName') as HTMLInputElement;
                const phoneEl = document.getElementById('staffPhone') as HTMLInputElement;
                const pinEl = document.getElementById('staffPIN') as HTMLInputElement;
                
                const name = nameEl.value;
                const phone = phoneEl.value;
                const pin = pinEl.value;
                
                if (name && phone && pin) {
                  const targetUrl = `${API_URL}/events/${currentEvent.id}/staff`;
                  console.log("DEBUG: Posting to URL:", targetUrl);
                  console.log("DEBUG: Current Event Data:", currentEvent);
                  
                  fetch(targetUrl, {
                    method: 'POST',
                    headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({ full_name: name, phone_number: phone, pin })
                  }).then(async res => {
                    if (res.ok) {
                      fetchStaffs(currentEvent.id);
                      nameEl.value = '';
                      phoneEl.value = '';
                      setMessage('Staff registered successfully!');
                    } else {
                      const errData = await res.json();
                      alert("Gagal menambah staff: " + (errData.detail || "Error unknown"));
                    }
                  }).catch(() => alert("Koneksi error ke server"));
                } else {
                  alert("Harap isi Nama dan No HP!");
                }
              }}>Add Staff</button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
            {staffs.map(s => {
              const waMsg = encodeURIComponent(`Halo ${s.full_name}, akses Scanner Anda:\nNo HP: ${s.phone_number}\nPIN: ${s.pin}\nLink: ${window.location.origin}/staff/login`);
              return (
                <motion.div 
                  key={s.id} 
                  whileHover={{ y: -5 }}
                  className="glass-card" 
                  style={{ padding: '20px', position: 'relative', border: '1px solid var(--border)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
                    <div style={{ 
                      width: '45px', height: '45px', borderRadius: '12px', 
                      background: 'linear-gradient(135deg, var(--primary), #10b981)', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' 
                    }}>
                      <ShieldCheck size={24} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{s.full_name}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{s.phone_number}</div>
                    </div>
                  </div>
                  
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 15px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Login PIN</span>
                    <code style={{ fontSize: '1rem', color: 'var(--primary)', fontWeight: 'bold' }}>{s.pin}</code>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button 
                      onClick={() => window.open(`https://wa.me/${s.phone_number.replace(/^0/, '62')}?text=${waMsg}`, '_blank')}
                      className="btn btn-secondary" 
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#25D366' }}
                    >
                      WhatsApp
                    </button>
                    <button 
                      onClick={() => {
                        if (confirm(`Remove staff ${s.full_name}?`)) {
                          fetch(`${API_URL}/staff-api/${s.id}`, {
                            method: 'DELETE',
                            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                          }).then(res => {
                            if (res.ok) fetchStaffs(currentEvent.id);
                          });
                        }
                      }}
                      className="btn btn-secondary" 
                      style={{ width: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div style={{ 
                    position: 'absolute', top: '15px', right: '15px', 
                    width: '8px', height: '8px', borderRadius: '50%', background: '#10b981',
                    boxShadow: '0 0 10px #10b981'
                  }}></div>
                </motion.div>
              );
            })}
            {staffs.length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
                <ShieldCheck size={48} style={{ opacity: 0.2, marginBottom: '15px' }} />
                <p>No staff members assigned to this event yet.</p>
              </div>
            )}
          </div>
        </div>
      )}
        </div>
      )}
    </motion.div>
  );
}
