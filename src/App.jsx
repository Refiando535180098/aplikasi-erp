import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { ClipboardList, Users, LogOut, ArrowLeft, ShieldAlert } from 'lucide-react';

// Import Semua Komponen Aplikasi
import Login from './components/Login';
import TaskManagement from './components/TaskManagement';
import AdminDashboard from './components/AdminDashboard';
import FormRekrutmen from './components/FormRekrutmen';
import CekStatus from './components/CekStatus';

// ==========================================
// COMPONENT: DASHBOARD UTAMA (MAIN MENU PORTAL)
// Hanya bisa diakses oleh Admin, Direksi, & Divisi HRD
// ==========================================
const MainMenuPortal = ({ handleLogout }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState({ name: 'User', role: '', division: '' });

  useEffect(() => {
    const session = localStorage.getItem('syntegra_user_session');
    if (session) {
      setUser(JSON.parse(session));
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4 md:p-8">
      <div className="max-w-4xl w-full space-y-6">
        
        {/* Header Portal */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">SYNTEGRA ENTERPRISE PORTAL</h1>
            <p className="text-xs md:text-sm text-slate-500 font-medium mt-1">
              Selamat datang, <span className="font-bold text-blue-600">{user.name}</span> ({user.role.toUpperCase()} • Divisi {user.division})
            </p>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2.5 rounded-xl transition-all shadow-sm shrink-0"
          >
            <LogOut size={16} />
            Keluar Sistem
          </button>
        </div>

        {/* Grid Menu Pilihan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* CARD 1: TASK MANAGEMENT
          <div 
            onClick={() => navigate('/task-management')}
            className="bg-white p-8 rounded-3xl border-2 border-transparent hover:border-blue-500 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col items-center text-center group transform hover:-translate-y-1"
          >
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors shadow-sm">
              <ClipboardList size={32} />
            </div>
            <h3 className="font-black text-lg text-slate-800 tracking-tight">Task Management System</h3>
            <p className="text-xs text-slate-400 mt-2 font-medium max-w-sm">
              Pantau kinerja tim, distribusi instruksi harian, delegasi proyek lapangan, dan koordinasi log diskusi real-time.
            </p>
            <span className="text-xs font-bold text-blue-600 mt-6 group-hover:translate-x-1 transition-transform block">Masuk Modul Kerja &rarr;</span>
          </div> */}

          {/* CARD 2: RECRUITMENT ADMIN */}
          <div 
            onClick={() => navigate('/recruitment-admin')}
            className="bg-white p-8 rounded-3xl border-2 border-transparent hover:border-purple-500 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col items-center text-center group transform hover:-translate-y-1"
          >
            <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors shadow-sm">
              <Users size={32} />
            </div>
            <h3 className="font-black text-lg text-slate-800 tracking-tight">Recruitment Dashboard</h3>
            <p className="text-xs text-slate-400 mt-2 font-medium max-w-sm">
              Kelola database berkas pelamar baru, seleksi kuesioner fisik, plotting lokasi penempatan kerja, dan ekspor data excel HRD.
            </p>
            <span className="text-xs font-bold text-purple-600 mt-6 group-hover:translate-x-1 transition-transform block">Masuk Modul HRD &rarr;</span>
          </div>

        </div>

      </div>
    </div>
  );
};

// ==========================================
// LAYOUT WRAPPER FOR BACK-TO-PORTAL BUTTON
// Menyediakan tombol "Kembali ke Portal" khusus bagi yang punya hak akses menu utama
// ==========================================
const SubPageLayout = ({ children }) => {
  const navigate = useNavigate();
  const [showPortalBtn, setShowPortalBtn] = useState(false);

  useEffect(() => {
    const session = localStorage.getItem('syntegra_user_session');
    if (session) {
      const user = JSON.parse(session);
      // Jika dia Admin, Direksi, atau divisi HRD, dia berhak punya tombol kembali ke Portal Utama
      if (user.role === 'admin' || user.role === 'direksi' || user.division?.toLowerCase() === 'hrd') {
        setShowPortalBtn(true);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 relative">
      {showPortalBtn && (
        <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center print:hidden">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-xs font-extrabold text-slate-600 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors border"
          >
            <ArrowLeft size={14} />
            Kembali ke Portal Menu Utama
          </button>
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};

// ==========================================
// CORE COMPONENT: ROUTING & ACCESS CONTROLLER
// ==========================================
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    localStorage.getItem('isAuthenticated') === 'true'
  );

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('syntegra_user_session');
    setIsAuthenticated(false);
  };

  // Logika Filter Root Route `/`
  const RootRedirector = () => {
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    
    const session = localStorage.getItem('syntegra_user_session');
    if (!session) return <Navigate to="/login" replace />;

    const user = JSON.parse(session);
    
    // ATURAN: Jika staff dan BUKAN divisi hrd, bypass menu utama langsung ke task management
    if (user.role === 'staff' && user.division?.toLowerCase() !== 'hrd') {
      return <Navigate to="/task-management" replace />;
    }

    // Jika Admin, Direksi, atau Divisi HRD, tampilkan Menu Utama Portal
    return <MainMenuPortal handleLogout={handleLogout} />;
  };

  return (
    <Router>
      <Routes>
        
        {/* RUTE LOGIN */}
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login setAuth={setIsAuthenticated} /> : <Navigate to="/" replace />} 
        />

        {/* RUTE UTAMA & MANAJER AKSES */}
        <Route path="/" element={<RootRedirector />} />

        {/* MODUL TASK MANAGEMENT */}
        <Route 
          path="/task-management" 
          element={
            isAuthenticated ? (
              <SubPageLayout>
                <TaskManagement />
              </SubPageLayout>
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* MODUL REKRUTMEN HRD */}
        <Route 
          path="/recruitment-admin" 
          element={
            isAuthenticated ? (
              <SubPageLayout>
                <AdminDashboard setAuth={setIsAuthenticated} />
              </SubPageLayout>
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* --- PUBLIC ACCESS ROUTES (VIA SCANNED QR CODE / DIRECT ACCESS URL) --- */}
        {/* Tidak diproteksi login agar pelamar umum dari luar kantor bisa mengisi form */}
        <Route path="/FormRekrutmen" element={<FormRekrutmen />} />
        <Route path="/cek-status" element={<CekStatus />} />

        {/* JIKA ROUTE TIDAK DIKENALI */}
        <Route 
          path="*" 
          element={
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
              <ShieldAlert size={48} className="text-red-500 mb-2" />
              <h1 className="text-lg font-black text-slate-800">404 - Halaman Tidak Ditemukan</h1>
              <button onClick={() => window.location.href = '/'} className="mt-4 text-sm text-blue-600 underline">Kembali ke Beranda</button>
            </div>
          } 
        />

      </Routes>
    </Router>
  );
}

export default App;