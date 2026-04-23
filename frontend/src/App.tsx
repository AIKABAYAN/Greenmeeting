import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Admin from './pages/Admin';
import Pass from './pages/Pass';
import Scanner from './pages/Scanner';
import SuperAdmin from './pages/SuperAdmin';
import Landing from './pages/Landing';
import Login from './pages/Login';
import AttendeeLogin from './pages/AttendeeLogin';
import AttendeeDashboard from './pages/AttendeeDashboard';
import StaffLogin from './pages/StaffLogin';

function Navigation() {
  const location = useLocation();
  const isPassRoute = location.pathname.startsWith('/pass');
  const isStaffRoute = location.pathname.startsWith('/staff');
  const isMemberRoute = location.pathname.startsWith('/member');
  const isLoginRoute = location.pathname.includes('/login');

  if (isPassRoute || isStaffRoute || isMemberRoute || isLoginRoute) return null;

  return (
    <nav className="navbar">
      <div className="logo">
        <h2 className="text-gradient" style={{ margin: 0 }}>EcoPass</h2>
      </div>
      <div className="nav-links">
        <Link to="/" className={location.pathname === '/' ? 'active' : ''}>Home</Link>
        <Link to="/admin" className={location.pathname === '/admin' ? 'active' : ''}>SaaS Controller</Link>
        <Link to="/tenant" className={location.pathname.startsWith('/tenant') ? 'active' : ''}>Tenant Admin</Link>
        <Link to="/login" className={location.pathname === '/login' ? 'active' : ''}>Login</Link>
        <Link to="/staff" className={location.pathname === '/staff' ? 'active' : ''}>Scanner App</Link>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div className="app-container" style={{ padding: 0, maxWidth: '100%' }}>
        <Navigation />
        <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/admin" element={<SuperAdmin />} />
            <Route path="/tenant/:company_id" element={<Admin />} />
            <Route path="/tenant" element={<Admin />} />
            <Route path="/login" element={<Login />} />
             <Route path="/member" element={<AttendeeLogin />} />
            <Route path="/member/dashboard" element={<AttendeeDashboard />} />
            <Route path="/staff" element={<Scanner />} />
            <Route path="/staff/login" element={<StaffLogin />} />
            <Route path="/pass/:qr_hash" element={<Pass />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
