import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { motion } from 'framer-motion';
import { QrCode, Ticket, CheckCircle, AlertCircle, RefreshCw, LogOut, User } from 'lucide-react';

const API_URL = ''; // Use relative path for Vite proxy

export default function Scanner() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'attendance'|'vouchers'|'preps'>('attendance');
  const [isPresentFilter, setIsPresentFilter] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [currentEventId, setCurrentEventId] = useState<string>('');
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState('');
  const [message, setMessage] = useState('');
  const [scanningMode] = useState<'checkin'|'redeem'>('checkin');
  const [staff, setStaff] = useState<any>(null);
  const [presentUsers, setPresentUsers] = useState<any[]>([]);
  const [notPresentUsers, setNotPresentUsers] = useState<any[]>([]);
  const [stats, setStats] = useState({ hadir: 0, total: 0, sisa: 0 });
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);

  useEffect(() => {
    const session = localStorage.getItem('staff_session');
    if (!session) {
      navigate('/staff/login');
    } else {
      const staffData = JSON.parse(session);
      setStaff(staffData);
      fetchEventUsers(staffData.event_id);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('staff_session');
    navigate('/staff/login');
  };

  const playSound = async (type: 'success' | 'error') => {
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioCtx.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime); // Low buzz
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    }
  };

  const fetchEventUsers = async (evtId: string) => {
    try {
      // 1. Fetch Stats & All (for summary only)
      const resStats = await fetch(`${API_URL}/events/${evtId}/users`);
      if (resStats.ok) {
        const data = await resStats.json();
        setAllUsers(data);
        const hadir = data.filter((u: any) => u.is_present).length;
        setStats({ hadir, total: data.length, sisa: data.length - hadir });
      }

      // 2. Fetch Present (Top 20)
      const resPresent = await fetch(`${API_URL}/events/${evtId}/users/present`);
      if (resPresent.ok) {
        setPresentUsers(await resPresent.json());
      }

      // 3. Fetch Not Present (First Page)
      const resNotPresent = await fetch(`${API_URL}/events/${evtId}/users/not-present?skip=0&limit=20`);
      if (resNotPresent.ok) {
        const data = await resNotPresent.json();
        setNotPresentUsers(data.users);
      }
      
      setCurrentEventId(evtId);
    } catch (err) { console.error(err); }
  };


  const fetchVouchers = async () => {
    if (!currentEventId) return;
    try {
      const res = await fetch(`${API_URL}/events/${currentEventId}/vouchers`);
      if (res.ok) setVouchers(await res.json());
    } catch (err) { console.error(err); }
  };

  const startScanner = () => {
    setIsScanning(true);
    setScanResult(null);
    setMessage('');
    setTimeout(() => {
      scannerRef.current = new Html5QrcodeScanner(
        "reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );
      scannerRef.current.render(onScanSuccess, onScanFailure);
    }, 100);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(error => console.error(error));
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const onScanSuccess = async (decodedText: string) => {
    if (activeTab === 'vouchers') {
      stopScanner();
      // Format: userId|voucherId|eventName|timestamp
      const parts = decodedText.split('|');
      if (parts.length < 2) {
        setMessage('Error: Invalid QR Code');
        playSound('error');
        return;
      }
      const [uId, vId] = parts;
      
      // Verify if scanned voucher matches selected voucher (optional but good)
      if (vId !== selectedVoucher) {
        setMessage('Error: Voucher Mismatch');
        playSound('error');
        return;
      }

      try {
        const res = await fetch(`${API_URL}/scanner/redeem`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ user_id: uId, voucher_id: vId })
        });
        const data = await res.json();
        if (res.ok) {
          // Fetch user name for the thanks message
          let userName = 'Peserta';
          try {
            const uRes = await fetch(`${API_URL}/users/${uId}`);
            if (uRes.ok) {
              const uData = await uRes.json();
              userName = uData.full_name;
            }
          } catch (e) {}
          
          const vName = vouchers.find(v => v.id === vId)?.name || 'Voucher';
          setMessage(`${vName} redeemed! Terimakasih!`);
          playSound('success');
          setScanResult({ type: 'success_redeem', userName });
        } else {
          setMessage(`Error: ${data.detail}`);
          playSound('error');
        }
      } catch (err) { setMessage('Network error'); playSound('error'); }
      return;
    }

    if (scanningMode === 'checkin') {
      try {
        const res = await fetch(`${API_URL}/scanner/checkin`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ qr_hash: decodedText })
        });
        const data = await res.json();
        if (res.ok) {
          setMessage(`Check-in Berhasil: ${data.user}`);
          playSound('success');
          fetchEventUsers(currentEventId);
          setTimeout(() => setMessage(''), 3000);
        } else {
          setMessage(`Error: ${data.detail}`);
          playSound('error');
          setTimeout(() => setMessage(''), 3000);
        }
      } catch (err) { setMessage('Network error'); playSound('error'); }
    }
  };

  const onScanFailure = () => { /* ignore */ };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="scanner-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="icon-circle" style={{ width: '32px', height: '32px' }}><User size={16} color="var(--primary)" /></div>
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>{staff?.full_name}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Staff Operator</div>
          </div>
        </div>
        <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
          <LogOut size={14} style={{ marginRight: '5px' }} /> Exit
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 className="text-gradient" style={{ margin: 0, fontSize: '1.2rem' }}>Scanner Operations</h1>
        <button onClick={() => fetchEventUsers(currentEventId)} className="btn btn-secondary" style={{ padding: '8px' }}><RefreshCw size={16} /></button>
      </div>
      
      {allUsers.length > 0 && (
        <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr', gap: '15px', marginBottom: '20px' }}>
          <div className="glass-card" style={{ padding: '15px', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Hadir</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>{stats.hadir}</div>
            </div>
            <div style={{ width: '1px', height: '30px', background: 'var(--border)' }}></div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Peserta</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats.total}</div>
            </div>
            <div style={{ width: '1px', height: '30px', background: 'var(--border)' }}></div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sisa</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ef4444' }}>{stats.sisa}</div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '5px', marginBottom: '20px', overflowX: 'auto', paddingBottom: '10px' }}>
        <button className={`btn ${activeTab === 'attendance' ? '' : 'btn-secondary'}`} onClick={() => { setActiveTab('attendance'); stopScanner(); setScanResult(null); setMessage(''); }} style={{ flex: 1, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
          Attendance
        </button>
        <button className={`btn ${activeTab === 'vouchers' ? '' : 'btn-secondary'}`} onClick={() => { setActiveTab('vouchers'); stopScanner(); setScanResult(null); setMessage(''); fetchVouchers(); }} style={{ flex: 1, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
          Vouchers
        </button>
        <button className={`btn ${activeTab === 'preps' ? '' : 'btn-secondary'}`} onClick={() => { setActiveTab('preps'); stopScanner(); setScanResult(null); setMessage(''); }} style={{ flex: 1, whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
          Preparation
        </button>
      </div>

      {activeTab === 'attendance' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card" style={{ textAlign: 'center' }}>
            <h3>Check-In Mode</h3>
            {!isScanning ? (
              <button className="btn" onClick={startScanner} style={{ padding: '30px', borderRadius: '50%', width: '120px', height: '120px', margin: '20px 0' }}>
                <QrCode size={48} />
              </button>
            ) : (
              <div>
                <div id="reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', background: 'white' }}></div>
                <button className="btn btn-secondary" onClick={stopScanner} style={{ marginTop: '10px' }}>Cancel</button>
              </div>
            )}
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <button className={`btn ${isPresentFilter ? '' : 'btn-secondary'}`} style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => setIsPresentFilter(true)}>Hadir</button>
              <button className={`btn ${!isPresentFilter ? '' : 'btn-secondary'}`} style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => setIsPresentFilter(false)}>Blm Hadir</button>
            </div>
            {/* List logic remains same but filtered */}
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {(isPresentFilter ? presentUsers : notPresentUsers).map((u, i) => (
                <div key={i} style={{ padding: '10px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{u.full_name}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{u.industry}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'vouchers' && (
        <div className="glass-card">
          {!isScanning && !scanResult ? (
            <>
              <h3>Select Voucher to Scan</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '20px' }}>
                {vouchers.map(v => (
                  <button 
                    key={v.id} 
                    className="btn btn-secondary" 
                    onClick={() => { setSelectedVoucher(v.id); startScanner(); }}
                    style={{ padding: '20px 10px', height: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}
                  >
                    <Ticket size={24} />
                    <span style={{ fontSize: '0.8rem' }}>{v.name}</span>
                  </button>
                ))}
                {vouchers.length === 0 && <p style={{ gridColumn: 'span 2', opacity: 0.5 }}>Loading vouchers...</p>}
              </div>
            </>
          ) : isScanning ? (
            <div>
              <h3>Scanning for: {vouchers.find(v => v.id === selectedVoucher)?.name}</h3>
              <div id="reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', background: 'white', margin: '20px 0' }}></div>
              <button className="btn btn-secondary" onClick={stopScanner}>Cancel</button>
            </div>
          ) : scanResult ? (
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} style={{ padding: '40px 20px', textAlign: 'center' }}>
               <CheckCircle size={80} color="var(--primary)" style={{ margin: '0 auto 20px' }} />
               <h2 className="text-gradient">Terimakasih {scanResult.userName}!</h2>
               <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Voucher berhasil diproses.</p>
               <button className="btn" onClick={() => setScanResult(null)} style={{ width: '100%' }}>Ketuk untuk Scan Berikutnya</button>
            </motion.div>
          ) : null}
        </div>
      )}

      {activeTab === 'preps' && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          <RefreshCw size={48} className="animate-spin" style={{ opacity: 0.2, margin: '0 auto 20px' }} />
          <h3>Other Preparations</h3>
          <p style={{ color: 'var(--text-muted)' }}>Additional tools and settings will be available here soon.</p>
        </div>
      )}

      {/* Message Overlay for Check-in */}
      {message && activeTab === 'attendance' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5, x: '-50%', y: '-50%' }} 
            animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }} 
            style={{ 
              position: 'fixed', top: '50%', left: '50%',
              zIndex: 9999, minWidth: '320px',
              padding: '30px 20px', borderRadius: '24px',
              background: message.includes('Error') ? '#ef4444' : 'rgba(16, 185, 129, 0.95)',
              color: 'white', fontWeight: 'bold', textAlign: 'center',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              backdropFilter: 'blur(10px)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px'
            }}
          >
            {message.includes('Error') ? <AlertCircle size={60} /> : <CheckCircle size={60} />}
            <div style={{ fontSize: '1.2rem' }}>{message}</div>
          </motion.div>
        )}
    </motion.div>
  );
}
