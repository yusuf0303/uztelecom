import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Lock, AlertCircle, ShieldCheck } from 'lucide-react';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // If already logged in, redirect straight to dashboard
    const token = localStorage.getItem('admin_token');
    if (token) {
      navigate('/admin/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const backendUrl = import.meta.env.VITE_API_URL || '';
      const response = await axios.post(`${backendUrl}/api/auth/login`, { password });
      
      localStorage.setItem('admin_token', response.data.token);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Tizimga kirishda xatolik yuz berdi!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background visual details */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-telecom-blue opacity-10 blur-[150px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-telecom-accent opacity-10 blur-[120px]"></div>

      <div className="w-full max-w-md space-y-8 glass-panel-dark p-8 rounded-3xl shadow-2xl relative z-10">
        <div className="text-center">
          {/* Logo representation */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-telecom-blue to-cyan-500 shadow-lg shadow-telecom-blue/20">
            <ShieldCheck className="h-8 w-8 text-white" />
          </div>
          
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
            Uztelecom Admin
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Davomomat monitoring tizimi boshqaruv paneli
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2 rounded-md shadow-sm">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block ml-1">
              Boshqaruv paroli
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-slate-500" aria-hidden="true" />
              </div>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-2xl border-0 bg-slate-800/80 py-4 pl-10 pr-4 text-white placeholder-slate-500 ring-1 ring-inset ring-slate-700 focus:ring-2 focus:ring-inset focus:ring-telecom-blue sm:text-sm focus:outline-none transition-all duration-300"
                placeholder="Parolni kiriting"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-red-500/10 p-4 text-sm text-red-400 border border-red-500/20 animate-pulse">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="btn-premium group relative flex w-full justify-center rounded-2xl bg-gradient-to-r from-telecom-blue to-indigo-600 py-4 px-4 text-sm font-semibold text-white shadow-lg hover:shadow-telecom-blue/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-telecom-blue transition-all duration-300 disabled:opacity-50"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                'Tizimga kirish'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
