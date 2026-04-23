import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Scan, Users, Ticket, Phone, Briefcase, Building, LogOut, CheckCircle, Award, ExternalLink, Clock, FileText, Bell, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';

const API_URL = ''; // Use relative path for Vite proxy

export default function AttendeeDashboard() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'qr'|'scan'|'networking'|'vouchers'|'certs'|'rundown'|'materials'>('qr');
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [currentEvent, setCurrentEvent] = useState<any>(null);
  const [nextSession, setNextSession] = useState<any>(null);
  const [timeToNext, setTimeToNext] = useState<number | null>(null);
  const [scanResult, setScanResult] = useState<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [redemptions, setRedemptions] = useState<any[]>([]);
  const [selectedVoucherForQR, setSelectedVoucherForQR] = useState<any>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('attendee_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      fetchVouchers(parsed.event_id, parsed.tier_id);
      fetchRedemptions(parsed.id);
      fetchCertificates(parsed.event_id);
      fetchSessions(parsed.event_id);
      fetchResources(parsed.event_id);
      fetchEventDetail(parsed.event_id);
      
      const savedConnections = localStorage.getItem(`connections_${parsed.id}`);
      if (savedConnections) setConnections(JSON.parse(savedConnections));
    }
  }, []);

  const fetchVouchers = async (eventId: string, tierId: string) => {
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/vouchers`);
      const data = await res.json();
      const eligible = data.filter((v: any) => 
        !v.eligible_tiers || v.eligible_tiers.length === 0 || v.eligible_tiers.includes(tierId)
      );
      setVouchers(eligible);
    } catch (err) { console.error(err); }
  };

  const fetchRedemptions = async (userId: string) => {
    try {
      const res = await fetch(`${API_URL}/users/${userId}/redemptions`);
      const data = await res.json();
      setRedemptions(data);
    } catch (err) { console.error(err); }
  };

  const fetchCertificates = async (eventId: string) => {
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/certificates`);
      setCertificates(await res.json());
    } catch (err) { console.error(err); }
  }

  const fetchSessions = async (eventId: string) => {
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/sessions`);
      const data = await res.json();
      setSessions(data);
    } catch (err) { console.error(err); }
  }

  const fetchResources = async (eventId: string) => {
    try {
      const res = await fetch(`${API_URL}/events/${eventId}/resources`);
      setResources(await res.json());
    } catch (err) { console.error(err); }
  }

  const fetchEventDetail = async (eventId: string) => {
    try {
      const res = await fetch(`${API_URL}/events/${eventId}`);
      setCurrentEvent(await res.json());
    } catch (err) { console.error(err); }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      if (sessions.length === 0) return;
      
      const now = new Date();
      const currentHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      const upcoming = sessions.find(s => s.start_time > currentHHmm);
      if (upcoming) {
        setNextSession(upcoming);
        // Calc diff in minutes
        const [h, m] = upcoming.start_time.split(':').map(Number);
        const sessionDate = new Date();
        sessionDate.setHours(h, m, 0);
        const diff = Math.floor((sessionDate.getTime() - now.getTime()) / 60000);
        setTimeToNext(diff);
      } else {
        setNextSession(null);
        setTimeToNext(null);
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [sessions]);

  const startScanner = () => {
    setIsScanning(true);
    setScanResult(null);
    setTimeout(() => {
      scannerRef.current = new Html5QrcodeScanner("net-reader", { fps: 10, qrbox: 250 }, false);
      scannerRef.current.render(onScanSuccess, () => {});
    }, 100);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(e => console.error(e));
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const onScanSuccess = async (decodedText: string) => {
    stopScanner();
    try {
      const res = await fetch(`${API_URL}/users/qr/${decodedText}`);
      if (res.ok) {
        const contact = await res.json();
        setScanResult(contact);
        
        // Persist Connection
        const newConnections = [...connections.filter(c => c.id !== contact.id), contact];
        setConnections(newConnections);
        localStorage.setItem(`connections_${user.id}`, JSON.stringify(newConnections));
      } else {
        alert("Invalid QR Code for networking.");
      }
    } catch (err) { alert("Networking error."); }
  };

  if (!user) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '50px' }}>
        <h2 className="text-gradient">EcoPass Mobile</h2>
        <p>Please login to access your pass.</p>
        <button className="btn" onClick={() => window.location.href='/member'} style={{marginTop: '20px'}}>Go to Login</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto', background: 'var(--bg)', minHeight: '100vh', paddingBottom: '100px' }}>
      <header style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0 }}>Halo, <span className="text-gradient">{user.nickname || user.full_name}</span>!</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Event Digital Pass</p>
        </div>
        <button onClick={() => { localStorage.removeItem('attendee_user'); window.location.href='/'; }} style={{ background: 'none', border: 'none', color: '#ef4444' }}>
          <LogOut size={20} />
        </button>
      </header>

      <div style={{ padding: '0 20px' }}>
        <AnimatePresence mode="wait">
          {timeToNext !== null && timeToNext <= 10 && timeToNext > 0 && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="alert alert-success" style={{ marginBottom: '20px', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', border: 'none', display: 'flex', gap: '15px', alignItems: 'center' }}>
               <Bell className="animate-pulse" />
               <div style={{ color: 'white' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Upcoming Session!</div>
                  <div style={{ fontSize: '0.8rem' }}>"{nextSession.title}" starts in {timeToNext} mins at {nextSession.location}</div>
               </div>
            </motion.div>
          )}

          {activeTab === 'qr' && (
            <motion.div key="qr" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} style={{ textAlign: 'center' }}>
              <div className="glass-card" style={{ padding: '30px', borderRadius: '24px' }}>
                <QRCodeSVG value={user.qr_hash} size={220} includeMargin={true} level="H" />
                <div style={{ marginTop: '20px' }}>
                  <h2 style={{ marginBottom: '5px' }}>{user.full_name}</h2>
                  <p style={{ color: 'var(--primary)', fontWeight: 'bold', textTransform: 'uppercase', margin: 0 }}>{user.id.slice(0, 8)}</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '20px', textAlign: 'left' }}>
                  <div className="glass-card" style={{ padding: '10px', background: 'rgba(255,255,255,0.02)' }}>
                    <Briefcase size={14} color="var(--primary)" />
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Jabatan</div>
                    <div style={{ fontSize: '0.85rem' }}>{user.jabatan || '-'}</div>
                  </div>
                  <div className="glass-card" style={{ padding: '10px', background: 'rgba(255,255,255,0.02)' }}>
                    <Building size={14} color="var(--primary)" />
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Industri</div>
                    <div style={{ fontSize: '0.85rem' }}>{user.industry || '-'}</div>
                  </div>
                </div>

                {nextSession && (
                  <div className="glass-card" style={{ padding: '15px', marginTop: '15px', background: 'rgba(52, 211, 153, 0.05)', border: '1px solid var(--primary)', textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 'bold' }}>VENUE & LOCATION</div>
                      <MapPin size={14} color="var(--primary)" />
                    </div>
                    <div style={{ fontWeight: 'bold', marginTop: '5px' }}>{currentEvent?.location || 'Main Hall'}</div>
                    {currentEvent?.location_url && (
                      <a href={currentEvent.location_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none', display: 'block', marginTop: '5px' }}>View on Google Maps ↗</a>
                    )}
                  </div>
                )}
                
                <a 
                   href={`https://wa.me/${user.phone_number.replace(/^0/, '62')}?text=${encodeURIComponent(`Halo, saya ${user.full_name}, ${user.jabatan} di bidang ${user.industry}. Senang berkenalan!`)}`}
                   target="_blank"
                   style={{ display: 'block', marginTop: '20px', color: 'var(--primary)', fontSize: '0.85rem', textDecoration: 'none' }}
                >
                   Test My WhatsApp Link ↗
                </a>
              </div>
            </motion.div>
          )}

          {activeTab === 'scan' && (
            <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <h3>Exchange Business Card</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>Scan someone else's QR to see their business info.</p>
                
                {!isScanning && !scanResult && (
                    <button className="btn" onClick={startScanner} style={{ padding: '20px', borderRadius: '50%', width: '100px', height: '100px' }}>
                        <Scan size={40} />
                    </button>
                )}

                {isScanning && (
                    <div>
                        <div id="net-reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }}></div>
                        <button className="btn btn-secondary" onClick={stopScanner} style={{ marginTop: '10px' }}>Cancel</button>
                    </div>
                )}

                {scanResult && (
                    <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="glass-card" style={{ background: 'var(--primary)', color: 'white', textAlign: 'left', marginTop: '20px' }}>
                        <CheckCircle style={{ marginBottom: '10px' }} />
                        <h4 style={{ margin: 0 }}>Connection Added!</h4>
                        <div style={{ marginTop: '15px' }}>
                            <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{scanResult.full_name}</div>
                            <div>{scanResult.jabatan} @ {scanResult.industry}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '10px', fontSize: '0.8rem' }}>
                                <Phone size={14} /> {scanResult.phone_number}
                            </div>
                        </div>
                        
                        <a 
                            href={`https://wa.me/${scanResult.phone_number.replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${scanResult.full_name}, saya baru saja scan kartu nama digital Anda di event ini. Senang berkenalan dengan Anda!`)}`}
                            target="_blank"
                            className="btn"
                            style={{ width: '100%', marginTop: '20px', background: 'white', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', textDecoration: 'none' }}
                        >
                            <Phone size={18} /> Chat via WhatsApp
                        </a>

                        <button className="btn btn-secondary" onClick={() => setScanResult(null)} style={{width: '100%', marginTop: '10px', background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white'}}>Scan Another</button>
                    </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'networking' && (
            <motion.div key="networking" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h3 style={{ marginBottom: '20px' }}>Shared Contacts</h3>
              {connections.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)' }}>
                  <Users size={48} style={{ marginBottom: '15px', opacity: 0.3 }} />
                  <p>You haven't scanned any contacts yet. Start connecting!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {connections.map(c => (
                    <div key={c.id} className="glass-card" style={{ padding: '15px', background: 'rgba(255,255,255,0.03)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{c.full_name}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{c.jabatan} @ {c.industry}</div>
                        </div>
                        <a 
                          href={`https://wa.me/${c.phone_number.replace(/^0/, '62')}?text=${encodeURIComponent(`Halo ${c.full_name}, senang bertemu Anda di event kemarin!`)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#25D366' }}
                        >
                          <Phone size={20} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'vouchers' && (
             <motion.div key="vouchers" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h3 style={{ marginBottom: '20px' }}>Available Deals</h3>
                
                {selectedVoucherForQR ? (
                  <div className="glass-card" style={{ textAlign: 'center', padding: '30px' }}>
                    <h4>{selectedVoucherForQR.name}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Show this QR to staff</p>
                    <div style={{ background: 'white', padding: '15px', borderRadius: '15px', display: 'inline-block', marginTop: '10px' }}>
                      <QRCodeSVG 
                        value={`${user.id}|${selectedVoucherForQR.id}|${currentEvent?.title || 'Event'}|${new Date().toISOString()}`} 
                        size={200} 
                        level="H" 
                      />
                    </div>
                    <button className="btn btn-secondary" onClick={() => setSelectedVoucherForQR(null)} style={{ marginTop: '20px', width: '100%' }}>Back to Vouchers</button>
                  </div>
                ) : vouchers.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No vouchers available yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {vouchers.map(v => {
                      const isRedeemed = redemptions.some(r => r.voucher_id === v.id);
                      return (
                        <button 
                          key={v.id} 
                          className="voucher-card" 
                          onClick={() => !isRedeemed && setSelectedVoucherForQR(v)}
                          style={{ 
                            margin: 0, 
                            textAlign: 'left', 
                            width: '100%', 
                            border: 'none', 
                            cursor: isRedeemed ? 'default' : 'pointer',
                            opacity: isRedeemed ? 0.6 : 1,
                            filter: isRedeemed ? 'grayscale(1)' : 'none',
                            background: isRedeemed ? 'rgba(255,255,255,0.05)' : 'var(--glass-bg)',
                            position: 'relative'
                          }}
                        >
                          <div className="voucher-details">
                            <h4 style={{ margin: '0 0 5px 0' }}>{v.name}</h4>
                            <p style={{ fontSize: '0.8rem', margin: 0 }}>
                              {isRedeemed ? 'Redeemed ✓' : `Quota: ${v.quota} Left`}
                            </p>
                          </div>
                          <div style={{ fontSize: '1.5rem' }}>{isRedeemed ? '✅' : '🎫'}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
             </motion.div>
          )}

          {activeTab === 'rundown' && (
            <motion.div key="rundown" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h3 style={{ marginBottom: '20px' }}>Event Rundown</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {sessions.length === 0 ? <p style={{textAlign: 'center', opacity: 0.5}}>No schedule available.</p> : sessions.map(s => (
                  <div key={s.id} className="glass-card" style={{ display: 'flex', gap: '15px', padding: '15px', borderLeft: s.id === nextSession?.id ? '4px solid var(--primary)' : '1px solid var(--border)' }}>
                     <div style={{ minWidth: '60px', fontWeight: 'bold', color: 'var(--primary)' }}>{s.start_time}</div>
                     <div>
                        <div style={{ fontWeight: 'bold' }}>{s.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.location}</div>
                     </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'materials' && (
            <motion.div key="materials" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h3 style={{ marginBottom: '20px' }}>Resources</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                {resources.length === 0 ? <p style={{textAlign: 'center', opacity: 0.5, gridColumn: 'span 2'}}>No materials uploaded.</p> : resources.map(r => (
                  <a key={r.id} href={r.file_url} target="_blank" rel="noreferrer" className="glass-card" style={{ padding: '20px', textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
                     <FileText size={32} color="var(--primary)" style={{ marginBottom: '10px' }} />
                     <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{r.title}</div>
                  </a>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'certs' && (
             <motion.div key="certs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h3 style={{ marginBottom: '20px' }}>E-Certificates</h3>
                {!user.is_present ? (
                  <div className="glass-card" style={{ textAlign: 'center', padding: '30px' }}>
                    <Award size={48} style={{ opacity: 0.2, marginBottom: '15px' }} />
                    <p>You must check-in to the event first to receive your certificates.</p>
                  </div>
                ) : certificates.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>No certificates available for this event.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {certificates.map(c => (
                      <div key={c.id} className="glass-card" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', right: '-10px', top: '-10px', opacity: 0.05 }}>
                           <Award size={100} />
                        </div>
                        <h4 style={{ margin: '0 0 5px 0' }}>{c.title}</h4>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Verified Digital Credential</p>
                        <button className="btn btn-secondary" style={{ marginTop: '15px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={() => alert('Certificate View Generating...')}>
                           View Certificate <ExternalLink size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
             </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modern Bottom Navigation */}
      <nav style={{ position: 'fixed', bottom: '20px', left: '10px', right: '10px', background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(15px)', border: '1px solid var(--border)', borderRadius: '24px', display: 'flex', justifyContent: 'space-between', padding: '12px 5px', zIndex: 1000 }}>
        <button onClick={() => setActiveTab('qr')} style={{ background: 'none', border: 'none', color: activeTab === 'qr' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <QrCode size={18} /> <span style={{ fontSize: '0.55rem' }}>Pass</span>
        </button>
        <button onClick={() => { setActiveTab('scan'); setScanResult(null); }} style={{ background: 'none', border: 'none', color: activeTab === 'scan' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <Scan size={18} /> <span style={{ fontSize: '0.55rem' }}>Scan</span>
        </button>
        <button onClick={() => setActiveTab('rundown')} style={{ background: 'none', border: 'none', color: activeTab === 'rundown' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <Clock size={18} /> <span style={{ fontSize: '0.55rem' }}>Agenda</span>
        </button>
        <button onClick={() => setActiveTab('networking')} style={{ background: 'none', border: 'none', color: activeTab === 'networking' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <Users size={18} /> <span style={{ fontSize: '0.55rem' }}>Contacts</span>
        </button>
        <button onClick={() => setActiveTab('vouchers')} style={{ background: 'none', border: 'none', color: activeTab === 'vouchers' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <Ticket size={18} /> <span style={{ fontSize: '0.55rem' }}>Deals</span>
        </button>
        <button onClick={() => setActiveTab('materials')} style={{ background: 'none', border: 'none', color: activeTab === 'materials' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <FileText size={18} /> <span style={{ fontSize: '0.55rem' }}>Files</span>
        </button>
        <button onClick={() => setActiveTab('certs')} style={{ background: 'none', border: 'none', color: activeTab === 'certs' ? 'var(--primary)' : 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1 }}>
          <Award size={18} /> <span style={{ fontSize: '0.55rem' }}>Certs</span>
        </button>
      </nav>
    </div>
  );
}
