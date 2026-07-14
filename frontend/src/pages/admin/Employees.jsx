import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, 
  Check, 
  X, 
  Trash2, 
  AlertTriangle,
  UserCheck,
  UserX,
  Search,
  Building
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and tabs
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // pending, active

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      const [empRes, branchRes] = await Promise.all([
        axios.get(`${backendUrl}/api/employees`, { headers }),
        axios.get(`${backendUrl}/api/branches`, { headers })
      ]);

      setEmployees(empRes.data);
      setBranches(branchRes.data);
    } catch (err) {
      setError('Ma\'lumotlarni yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (id, newStatus, branchId) => {
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      await axios.put(`${backendUrl}/api/employees/${id}`, { 
        status: newStatus,
        branch_id: branchId 
      }, { headers });
      
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Xodim holatini o\'zgartirishda xatolik!');
    }
  };

  const handleBranchReassign = async (id, branchId) => {
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      await axios.put(`${backendUrl}/api/employees/${id}`, { 
        branch_id: branchId 
      }, { headers });

      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Filialni qayta biriktirishda xatolik!');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Ushbu foydalanuvchini tizimdan butunlay o\'chirmoqchimisiz?')) return;
    setError('');

    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      await axios.delete(`${backendUrl}/api/employees/${id}`, { headers });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Foydalanuvchini o\'chirishda xatolik!');
    }
  };

  // Filter list based on search and active tab
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.full_name.toLowerCase().includes(search.toLowerCase()) || 
      emp.phone_number.includes(search);
    
    const matchesTab = emp.status === activeTab;
    return matchesSearch && matchesTab;
  });

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-telecom-blue border-t-transparent"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Xodimlar Ro'yxati</h1>
            <p className="text-slate-500 text-sm mt-1">Telegram orqali ro'yxatdan o'tgan xodimlarni tasdiqlash va filialga biriktirish</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-4 text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Search & Tabs Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          {/* Tabs */}
          <div className="flex bg-slate-200/60 p-1.5 rounded-2xl self-start gap-1">
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'pending'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tasdiqlash kutilayotganlar
              {employees.filter(e => e.status === 'pending').length > 0 && (
                <span className="ml-2 bg-telecom-accent text-white font-black text-[10px] px-2 py-0.5 rounded-full">
                  {employees.filter(e => e.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'active'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tasdiqlanganlar
            </button>
            <button
              onClick={() => setActiveTab('inactive')}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'inactive'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Bloklanganlar
              {employees.filter(e => e.status === 'inactive').length > 0 && (
                <span className="ml-2 bg-red-500 text-white font-black text-[10px] px-2 py-0.5 rounded-full">
                  {employees.filter(e => e.status === 'inactive').length}
                </span>
              )}
            </button>
          </div>

          {/* Search bar */}
          <div className="relative max-w-sm w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white pl-9 pr-4 py-3 text-xs focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
              placeholder="Ism yoki telefon orqali qidirish..."
            />
          </div>
        </div>

        {/* Employees Table Card */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Xodim</th>
                  <th className="pb-3 font-semibold">Telefon raqami</th>
                  <th className="pb-3 font-semibold">Telegram ID</th>
                  <th className="pb-3 font-semibold">Biriktirilgan Filial</th>
                  <th className="pb-3 font-semibold text-center">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 pr-3">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">{emp.full_name}</span>
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">{emp.role}</span>
                      </div>
                    </td>
                    <td className="py-4 pr-3 font-semibold text-slate-700">{emp.phone_number}</td>
                    <td className="py-4 pr-3 font-medium text-slate-500">{emp.telegram_id}</td>
                    <td className="py-4 pr-3">
                      {activeTab === 'active' ? (
                        <div className="flex items-center gap-1.5">
                          <Building className="h-4 w-4 text-slate-400" />
                          <select
                            value={emp.branch_id?._id || ''}
                            onChange={(e) => handleBranchReassign(emp._id, e.target.value || null)}
                            className="bg-transparent border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-700 focus:outline-none focus:border-telecom-blue"
                          >
                            <option value="">Biriktirilmagan</option>
                            {branches.map(b => (
                              <option key={b._id} value={b._id}>{b.name}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-lg">
                          {emp.branch_id?.name || 'Belgilanmagan'}
                        </span>
                      )}
                    </td>
                    <td className="py-4 text-center">
                      <div className="flex justify-center gap-2">
                        {activeTab === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleStatusChange(emp._id, 'active', emp.branch_id?._id)}
                              className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 px-3.5 py-2 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Tasdiqlash
                            </button>
                            <button
                              onClick={() => handleStatusChange(emp._id, 'inactive', emp.branch_id?._id)}
                              className="bg-red-50 text-red-500 hover:bg-red-100 px-3.5 py-2 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all"
                            >
                              <UserX className="h-3.5 w-3.5" />
                              Rad etish
                            </button>
                          </>
                        ) : activeTab === 'active' ? (
                          <>
                            <button
                              onClick={() => handleStatusChange(emp._id, 'inactive', emp.branch_id?._id)}
                              className="bg-amber-50 text-amber-600 hover:bg-amber-100 px-3 py-2 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all"
                            >
                              Bloklash
                            </button>
                            <button
                              onClick={() => handleDelete(emp._id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                              title="Butunlay o'chirish"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStatusChange(emp._id, 'active', emp.branch_id?._id)}
                              className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 px-3.5 py-2 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Ruxsat berish
                            </button>
                            <button
                              onClick={() => handleDelete(emp._id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                              title="Butunlay o'chirish"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-6 text-slate-400">Hech qanday xodim topilmadi.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
