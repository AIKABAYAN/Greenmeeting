import { motion } from 'framer-motion';
import { Leaf, ShieldCheck, Zap, ArrowRight, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.8 }} 
        animate={{ opacity: 1, scale: 1 }} 
        transition={{ duration: 0.8 }}
        style={{ marginBottom: '40px' }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', background: 'rgba(16, 185, 129, 0.1)', padding: '8px 20px', borderRadius: '30px', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--primary)', fontWeight: '600', marginBottom: '20px' }}>
          <Leaf size={18} /> GO PAPERLESS WITH ECOPASS
        </div>
        <h1 style={{ fontSize: '4rem', lineHeight: '1.1', maxWidth: '800px', margin: '0 auto 20px auto' }}>
          The Ultimate <span className="text-gradient">Green Meeting</span> SaaS Platform
        </h1>
        <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>
          Eliminate physical lanyards and paper vouchers. Manage your events with sleek digital passes and real-time scanning.
        </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: 0.4, duration: 0.5 }}
        style={{ display: 'flex', gap: '20px' }}
      >
        <Link to="/admin" className="btn" style={{ padding: '16px 32px', fontSize: '1.1rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
          Go to Platform Controller <ArrowRight size={20} />
        </Link>
        <button className="btn btn-secondary" style={{ padding: '16px 32px', fontSize: '1.1rem' }}>
          View Demo Event
        </button>
      </motion.div>

      <div className="dashboard-grid" style={{ marginTop: '80px', width: '100%' }}>
        <motion.div whileHover={{ y: -10 }} className="glass-card">
          <Zap className="text-gradient" size={32} style={{ marginBottom: '15px' }} />
          <h3>Instant QR Issuance</h3>
          <p style={{ color: 'var(--text-muted)' }}>Automatically generate secure, encrypted QR codes for all imported attendees instantly.</p>
        </motion.div>
        <motion.div whileHover={{ y: -10 }} className="glass-card">
          <ShieldCheck className="text-gradient" size={32} style={{ marginBottom: '15px' }} />
          <h3>Anti-Fraud Scanning</h3>
          <p style={{ color: 'var(--text-muted)' }}>Staff use the scanner app to validate check-ins and prevent double-redemption of vouchers.</p>
        </motion.div>
        <motion.div whileHover={{ y: -10 }} className="glass-card">
          <BarChart3 className="text-gradient" size={32} style={{ marginBottom: '15px' }} />
          <h3>Real-time Analytics</h3>
          <p style={{ color: 'var(--text-muted)' }}>Track attendance and voucher usage as they happen at your event venue.</p>
        </motion.div>
      </div>
    </div>
  );
}
