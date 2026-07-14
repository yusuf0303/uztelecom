import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, 
  MapPin, 
  Coffee, 
  UserX, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw,
  Clock
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LeafletMap from '../../components/LeafletMap';

export default function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    setRefreshing(true);
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      const [empRes, branchRes, logRes] = await Promise.all([
        axios.get(`${backendUrl}/api/employees`, { headers }),
        axios.get(`${backendUrl}/api/branches`, { headers }),
        // Fetch logs for today (Tashkent date)
        axios.get(`${backendUrl}/api/attendance/logs`, { 
          headers,
          params: { startDate: getTashkentTodayDateStr(), endDate: getTashkentTodayDateStr() }
        })
      ]);

      setEmployees(empRes.data.filter(e => e.status === 'active'));
      setBranches(branchRes.data);
      setLogs(logRes.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Ma\'lumotlarni yuklashda xatolik!');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getTashkentTodayDateStr = () => {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const tashkentTime = new Date(utc + (3600000 * 5));
    const yyyy = tashkentTime.getFullYear();
    const mm = String(tashkentTime.getMonth() + 1).padStart(2, '0');
    const dd = String(tashkentTime.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh stats every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Compute shift states for active employees
  const getEmployeeTodayStatus = (employeeId) => {
    const empLogs = logs.filter(l => l.user_id?._id === employeeId);
    const types = empLogs.map(l => l.type);

    let status = 'absent';
    let checkInTime = '-';
    let lunchOutTime = '-';
    let lunchInTime = '-';
    let checkOutTime = '-';
    let violations = false;
    let maxDistance = 0;
    let photoUrl = '';

    empLogs.forEach(l => {
      if (l.type === 'check_in') checkInTime = formatTime(l.timestamp);
      if (l.type === 'lunch_out') lunchOutTime = formatTime(l.timestamp);
      if (l.type === 'lunch_in') lunchInTime = formatTime(l.timestamp);
      if (l.type === 'check_out') checkOutTime = formatTime(l.timestamp);
      if (!l.is_inside_geofence) {
        violations = true;
        if (l.distance_meters > maxDistance) {
          maxDistance = l.distance_meters;
        }
      }
      if (l.photo_url) photoUrl = l.photo_url;
    });

    if (types.includes('check_out')) {
      status = 'checked_out';
    } else if (types.includes('lunch_out') && !types.includes('lunch_in')) {
      status = 'on_lunch';
    } else if (types.includes('check_in')) {
      status = 'working';
    }

    return { status, checkInTime, lunchOutTime, lunchInTime, checkOutTime, violations, maxDistance, photoUrl };
  };

  const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  };

  const stats = {
    working: 0,
    on_lunch: 0,
    checked_out: 0,
    absent: 0
  };

  const compiledEmployees = employees.map(emp => {
    const details = getEmployeeTodayStatus(emp._id);
    stats[details.status]++;
    return { ...emp, details };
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
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Real-Time Monitoring</h1>
            <p className="text-slate-500 text-sm mt-1">Filiallardagi xodimlarning davomomati va joriy holati</p>
          </div>
          <button 
            onClick={fetchData} 
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm font-semibold transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Yangilash
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-4 text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card At Work */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 flex items-center gap-4 shadow-sm hover:translate-y-[-2px] transition-all">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Ishlamoqda</span>
              <span className="text-2xl font-black text-slate-800 mt-0.5">{stats.working}</span>
            </div>
          </div>

          {/* Card On Lunch */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 flex items-center gap-4 shadow-sm hover:translate-y-[-2px] transition-all">
            <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Coffee className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Tushlikda</span>
              <span className="text-2xl font-black text-slate-800 mt-0.5">{stats.on_lunch}</span>
            </div>
          </div>

          {/* Card Checked Out */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 flex items-center gap-4 shadow-sm hover:translate-y-[-2px] transition-all">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Tugatdi</span>
              <span className="text-2xl font-black text-slate-800 mt-0.5">{stats.checked_out}</span>
            </div>
          </div>

          {/* Card Absent */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 flex items-center gap-4 shadow-sm hover:translate-y-[-2px] transition-all">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <UserX className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">Kelmagan</span>
              <span className="text-2xl font-black text-slate-800 mt-0.5">{stats.absent}</span>
            </div>
          </div>
        </div>

        {/* Map View & Logs Summary */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Map Column */}
          <div className="xl:col-span-2 glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-telecom-blue" />
                Faoliyat Xaritasi
              </h2>
              <span className="text-xs text-slate-400 font-medium">Uztelecom faol nuqtalari</span>
            </div>
            <div className="h-[400px]">
              <LeafletMap 
                branches={branches}
                logs={logs}
                zoom={12}
                height="400px"
              />
            </div>
          </div>

          {/* Recent Active Logs Feed */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4 flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Clock className="h-5 w-5 text-telecom-blue" />
                Bugungi Hodisalar
              </h2>
              <span className="text-xs font-bold text-telecom-blue bg-telecom-lightBlue px-2.5 py-1 rounded-full">
                Jami: {logs.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[400px]">
              {logs.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm">Bugun hech qanday harakat qayd etilmadi.</div>
              ) : (
                logs.map((log, idx) => (
                  <div key={idx} className="flex gap-3 items-start border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    {/* Selfie thumb preview */}
                    <div className="h-10 w-10 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                      <img 
                        src={`${import.meta.env.VITE_API_URL || ''}${log.photo_url}`} 
                        alt="" 
                        className="h-full w-full object-cover" 
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{log.user_id?.full_name}</p>
                      <p className="text-[10px] text-slate-500 font-semibold">{log.branch_id?.name}</p>
                      
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                          log.type === 'check_in' ? 'bg-emerald-50 text-emerald-700' :
                          log.type === 'lunch_out' ? 'bg-amber-50 text-amber-600' :
                          log.type === 'lunch_in' ? 'bg-indigo-50 text-indigo-700' : 'bg-red-50 text-red-600'
                        }`}>
                          {log.type === 'check_in' ? 'Kirish' :
                           log.type === 'lunch_out' ? 'Tushlik (chiq)' :
                           log.type === 'lunch_in' ? 'Tushlik (qayt)' : 'Chiqish'}
                        </span>

                        {!log.is_inside_geofence && (
                          <span className="inline-flex items-center gap-0.5 bg-red-50 text-red-600 font-bold px-1.5 py-0.5 rounded-md text-[9px]">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Tashqarida ({log.distance_meters || 0}m)
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">
                      {formatTime(log.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Detailed Employees Grid List */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-800">Xodimlar Ish Grafiklari</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 font-semibold">F.I.SH.</th>
                  <th className="pb-3 font-semibold">Filial</th>
                  <th className="pb-3 font-semibold text-center">Ish boshlanishi</th>
                  <th className="pb-3 font-semibold text-center">Tushlik chiqish</th>
                  <th className="pb-3 font-semibold text-center">Tushlik qaytish</th>
                  <th className="pb-3 font-semibold text-center">Ish yakuni</th>
                  <th className="pb-3 font-semibold text-center">Holat</th>
                  <th className="pb-3 font-semibold text-center">Ogohlantirish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {compiledEmployees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 pr-3 font-bold text-slate-800">{emp.full_name}</td>
                    <td className="py-4 pr-3 font-medium">{emp.branch_id?.name || '-'}</td>
                    <td className="py-4 text-center font-semibold text-slate-700">{emp.details.checkInTime}</td>
                    <td className="py-4 text-center font-semibold text-slate-700">{emp.details.lunchOutTime}</td>
                    <td className="py-4 text-center font-semibold text-slate-700">{emp.details.lunchInTime}</td>
                    <td className="py-4 text-center font-semibold text-slate-700">{emp.details.checkOutTime}</td>
                    <td className="py-4 text-center">
                      <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        emp.details.status === 'working' ? 'bg-emerald-100 text-emerald-800' :
                        emp.details.status === 'on_lunch' ? 'bg-amber-100 text-amber-800' :
                        emp.details.status === 'checked_out' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {emp.details.status === 'working' ? 'Ishda' :
                         emp.details.status === 'on_lunch' ? 'Tushlikda' :
                         emp.details.status === 'checked_out' ? 'Tugatdi' : 'Kelmagan'}
                      </span>
                    </td>
                    <td className="py-4 text-center">
                      {emp.details.violations ? (
                        <div className="flex flex-col items-center">
                          <span className="inline-flex items-center justify-center text-red-600 bg-red-50 p-1.5 rounded-full hover:scale-105 transition-all animate-pulse" title={`Filial geozonasidan tashqarida check-in qilingan! Maksimal masofa: ${emp.details.maxDistance}m`}>
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                          <span className="text-[10px] font-bold text-red-500 mt-0.5">{emp.details.maxDistance}m</span>
                        </div>
                      ) : emp.details.status !== 'absent' ? (
                        <span className="inline-flex items-center justify-center text-emerald-600 bg-emerald-50 p-1.5 rounded-full">
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
                {compiledEmployees.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center py-6 text-slate-400">Tasdiqlangan xodimlar topilmadi.</td>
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
