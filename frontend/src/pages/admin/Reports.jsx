import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileSpreadsheet, 
  Search, 
  MapPin, 
  Users, 
  Calendar, 
  AlertTriangle,
  X,
  Eye,
  CheckCircle2
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

export default function Reports() {
  const [logs, setLogs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter parameters
  const [userId, setUserId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Image Modal states
  const [activePhoto, setActivePhoto] = useState(null);

  const fetchFiltersData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      const [empRes, branchRes] = await Promise.all([
        axios.get(`${backendUrl}/api/employees`, { headers }),
        axios.get(`${backendUrl}/api/branches`, { headers })
      ]);

      setEmployees(empRes.data.filter(e => e.status === 'active'));
      setBranches(branchRes.data);
    } catch (err) {
      setError('Filtrlash ma\'lumotlarini yuklashda xatolik!');
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      const response = await axios.get(`${backendUrl}/api/attendance/logs`, {
        headers,
        params: { user_id: userId, branch_id: branchId, startDate, endDate }
      });

      setLogs(response.data);
    } catch (err) {
      setError('Loglarni yuklashda xatolik yuz berdi!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiltersData();
    fetchLogs();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchLogs();
  };

  const handleExportExcel = () => {
    const token = localStorage.getItem('admin_token');
    const backendUrl = import.meta.env.VITE_API_URL || '';
    
    // Construct export URL query params
    const params = new URLSearchParams();
    if (userId) params.append('user_id', userId);
    if (branchId) params.append('branch_id', branchId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    // Fetch spreadsheet binary stream
    window.open(`${backendUrl}/api/attendance/export?${params.toString()}&admin_token=${token}`, '_blank');
  };

  const formatDateTime = (isoString) => {
    const d = new Date(isoString);
    const dateStr = d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return `${dateStr} - ${timeStr}`;
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Hisobotlar & Loglar</h1>
            <p className="text-slate-500 text-sm mt-1">Xodimlarning kelib-ketish jurnallarini filtrlash va Excel ko'rinishida yuklab olish</p>
          </div>
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white font-bold shadow-md shadow-emerald-500/10 transition-all text-xs"
          >
            <FileSpreadsheet className="h-4.5 w-4.5" />
            Excelga Eksport Qilish
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-4 text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Filter controls panel */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            {/* Employee */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                <Users className="h-3 w-3" /> Xodim
              </label>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-xs font-semibold text-slate-700 focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
              >
                <option value="">Barcha xodimlar</option>
                {employees.map(e => (
                  <option key={e._id} value={e._id}>{e.full_name}</option>
                ))}
              </select>
            </div>

            {/* Branch */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                <Building className="h-3 w-3" /> Filial
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-xs font-semibold text-slate-700 focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
              >
                <option value="">Barcha filiallar</option>
                {branches.map(b => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Boshlanish sanasi
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs font-semibold text-slate-700 focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Tugash sanasi
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs font-semibold text-slate-700 focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
              />
            </div>

            {/* Submit search */}
            <div>
              <button
                type="submit"
                className="w-full bg-telecom-blue hover:bg-telecom-darkBlue text-white font-bold py-3.5 px-4 rounded-2xl text-xs transition-all shadow-md shadow-telecom-blue/15 flex items-center justify-center gap-1.5"
              >
                <Search className="h-4 w-4" />
                Qidirish
              </button>
            </div>
          </form>
        </div>

        {/* Logs Table Results */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Davomomat Jurnallari</h2>
          
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-telecom-blue border-t-transparent"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs text-slate-600">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="pb-3 font-semibold">Xodim</th>
                    <th className="pb-3 font-semibold">Filial</th>
                    <th className="pb-3 font-semibold text-center">Hodisa</th>
                    <th className="pb-3 font-semibold text-center">Sana / Vaqt</th>
                    <th className="pb-3 font-semibold text-center">Geometa</th>
                    <th className="pb-3 font-semibold text-center">Selfie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 pr-3 font-bold text-slate-800">{log.user_id?.full_name}</td>
                      <td className="py-4 pr-3 font-semibold text-slate-700">{log.branch_id?.name}</td>
                      <td className="py-4 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.type === 'check_in' ? 'bg-emerald-50 text-emerald-700' :
                          log.type === 'lunch_out' ? 'bg-amber-50 text-amber-600' :
                          log.type === 'lunch_in' ? 'bg-indigo-50 text-indigo-700' : 'bg-red-50 text-red-600'
                        }`}>
                          {log.type === 'check_in' ? 'Ish boshladi' :
                           log.type === 'lunch_out' ? 'Tushlik chiqish' :
                           log.type === 'lunch_in' ? 'Tushlik qaytish' : 'Ish yakuni'}
                        </span>
                      </td>
                      <td className="py-4 text-center font-bold text-slate-700">{formatDateTime(log.timestamp)}</td>
                      <td className="py-4 text-center">
                        {log.is_inside_geofence ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg font-bold" title={`Masofa: ${log.distance_meters || 0}m`}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Filial ichida ({log.distance_meters || 0}m)
                          </span>
                        ) : (
                          <a 
                            href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="inline-flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded-lg font-bold hover:bg-red-100 hover:scale-105 transition-all underline" 
                            title={`Masofa: ${log.distance_meters || 0}m. Xaritada ko'rish uchun bosing.`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5 animate-pulse" />
                            Tashqarida! ({log.distance_meters || 0}m)
                          </a>
                        )}
                      </td>
                      <td className="py-4 text-center">
                        <button
                          onClick={() => setActivePhoto(log.photo_url)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-xl transition-all"
                          title="Selfieni ko'rish"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-6 text-slate-400">Jurnallar topilmadi.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Selfie View Modal popup */}
      {activePhoto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl overflow-hidden max-w-sm w-full border border-slate-800 shadow-2xl relative">
            <button 
              onClick={() => setActivePhoto(null)} 
              className="absolute top-4 right-4 bg-black/50 text-white hover:bg-black/70 p-2 rounded-full transition-all"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="p-1">
              <img 
                src={`${import.meta.env.VITE_API_URL || ''}${activePhoto}`} 
                alt="Selfie verification" 
                className="w-full h-auto max-h-[500px] object-cover scale-x-[-1]"
              />
            </div>
            <div className="p-4 text-center">
              <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Hodisa rasmi</span>
              <p className="text-sm font-bold text-white mt-1">Selfie tasdiqlash rasmi</p>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
const Building = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h18" />
  </svg>
);
