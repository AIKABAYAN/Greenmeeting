import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { CheckCircle, AlertCircle } from 'lucide-react';

const API_URL = ''; // Use relative path for Vite proxy

export default function Pass() {
  const { qr_hash } = useParams();
  const [user, setUser] = useState<any>(null);
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API_URL}/users/qr/${qr_hash}`);
        if (!res.ok) {
          setError('Digital Pass not found or invalid.');
          return;
        }
        const data = await res.json();
        setUser(data);
        
        // Fetch event vouchers
        const vRes = await fetch(`${API_URL}/events/${data.event_id}/vouchers`);
        if (vRes.ok) {
          const vData = await vRes.json();
          // Filter: only show if eligible_tiers is empty or user.tier_id is in the list
          const eligible = vData.filter((v: any) => 
            !v.eligible_tiers || v.eligible_tiers.length === 0 || v.eligible_tiers.includes(data.tier_id)
          );
          setVouchers(eligible);
        }
      } catch (err) {
        setError('Failed to load pass.');
      }
    };
    fetchUser();
  }, [qr_hash]);

  if (error) {
    return (
      <div style={{ textAlign: 'center', marginTop: '50px' }}>
        <AlertCircle size={48} color="#ef4444" />
        <h2 style={{ color: '#fca5a5' }}>{error}</h2>
      </div>
    );
  }

  if (!user) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>Loading Pass...</div>;
  }

  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}
      style={{ maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}
    >
      <h2 className="text-gradient">Halo, {user.nickname}!</h2>
      <p style={{ color: 'var(--text-muted)' }}>Welcome to Green Innovation Summit 2026</p>

      <div className="glass-card" style={{ marginTop: '30px' }}>
        <h3>Your Digital Pass</h3>
        <p style={{ fontSize: '0.85rem' }}>Show this QR code to the staff at the entrance.</p>
        
        <div className="qr-container">
          <QRCodeSVG value={qr_hash || ''} size={200} />
        </div>

        {user.is_present ? (
          <div style={{ color: '#34d399', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={20} /> Checked-in Successfully
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)' }}>Status: Not checked in yet</div>
        )}
      </div>

      <div style={{ marginTop: '30px', textAlign: 'left' }}>
        <h4 style={{ marginBottom: '10px' }}>Your Available Vouchers</h4>
        {vouchers.length === 0 ? <p style={{color: 'var(--text-muted)', fontSize: '0.85rem'}}>No vouchers available for your tier.</p> : vouchers.map(v => (
          <div key={v.id} className="voucher-card">
            <div className="voucher-details">
              <h4>{v.name}</h4>
              <p>Show QR to staff to redeem</p>
            </div>
            <div>{v.quota > 0 ? '🎫' : '❌'}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
