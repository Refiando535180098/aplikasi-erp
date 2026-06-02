import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = ({ setAuth }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    
    // Simulasi Login Sederhana
    if (username === 'admin' && password === 'admin123') {
      
      // 1. Set status autentikasi untuk router App.jsx
      localStorage.setItem('isAuthenticated', 'true'); 
      
      // 2. TAMBAHAN PENTING: Set data sesi user untuk TaskManagement.jsx agar tidak looping
      const dummyUser = {
        id: 1,
        nik: 'admin',
        name: 'System Admin',
        role: 'admin',
        division: 'Pusat',
        position: 'Administrator',
        avatar: 'SA',
        crossDivision: true
      };

      localStorage.setItem('syntegra_user_session', JSON.stringify(dummyUser));

      setAuth(true);
      navigate('/'); // Arahkan ke dashboard utama
    } else {
      setError('Username atau password salah!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-200">
      <div className="bg-white p-8 rounded-lg shadow-md w-96 border-t-4 border-blue-800">
        <h2 className="text-2xl font-bold text-center text-blue-800 mb-6">Login HRD / Admin</h2>
        
        {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm text-center">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Username</label>
            <input 
              type="text" 
              required 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border"
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input 
              type="password" 
              required 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2 border"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 font-bold">
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;