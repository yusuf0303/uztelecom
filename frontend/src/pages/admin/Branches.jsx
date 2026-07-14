import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  MapPin, 
  Trash2, 
  Edit3, 
  Plus, 
  Check, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import LeafletMap from '../../components/LeafletMap';

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form states
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radius, setRadius] = useState(50);

  // Map center tracker (useful for centering map when editing or adding)
  const [mapCenter, setMapCenter] = useState([41.311081, 69.240562]);
  const [selectedCoords, setSelectedCoords] = useState(null);

  const fetchBranches = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const backendUrl = import.meta.env.VITE_API_URL || '';
      const response = await axios.get(`${backendUrl}/api/branches`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBranches(response.data);
    } catch (err) {
      setError('Filiallarni yuklashda xatolik yuz berdi!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleMapClick = (lat, lng) => {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
    setSelectedCoords([lat, lng]);
  };

  const handleEdit = (branch) => {
    setEditingId(branch._id);
    setName(branch.name);
    setLatitude(branch.latitude);
    setLongitude(branch.longitude);
    setRadius(branch.geofence_radius_meters);
    setMapCenter([branch.latitude, branch.longitude]);
    setSelectedCoords([branch.latitude, branch.longitude]);
  };

  const handleCancel = () => {
    setEditingId(null);
    setName('');
    setLatitude('');
    setLongitude('');
    setRadius(50);
    setSelectedCoords(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    const radNum = parseInt(radius);

    if (!name || isNaN(latNum) || isNaN(lngNum) || isNaN(radNum)) {
      setError('Iltimos barcha maydonlarni to\'g\'ri to\'ldiring.');
      return;
    }

    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';

      const payload = {
        name,
        latitude: latNum,
        longitude: lngNum,
        geofence_radius_meters: radNum
      };

      if (editingId) {
        await axios.put(`${backendUrl}/api/branches/${editingId}`, payload, { headers });
      } else {
        await axios.post(`${backendUrl}/api/branches`, payload, { headers });
      }

      handleCancel();
      fetchBranches();
    } catch (err) {
      setError(err.response?.data?.message || 'Filialni saqlashda xatolik!');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Haqiqatdan ham bu filialni o\'chirmoqchimisiz?')) return;
    setError('');

    try {
      const token = localStorage.getItem('admin_token');
      const headers = { Authorization: `Bearer ${token}` };
      const backendUrl = import.meta.env.VITE_API_URL || '';
      await axios.delete(`${backendUrl}/api/branches/${id}`, { headers });
      fetchBranches();
    } catch (err) {
      setError(err.response?.data?.message || 'Filialni o\'chirishda xatolik!');
    }
  };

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
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Filiallar Boshqaruvi</h1>
          <p className="text-slate-500 text-sm mt-1">Uztelecom savdo nuqtalari geozonalarini boshqarish va xaritada joylash</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-4 text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Add/Edit Form */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-telecom-blue" />
              {editingId ? 'Filialni tahrirlash' : 'Yangi filial qo\'shish'}
            </h2>
            <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">
              * Xaritani bosish orqali koordinatalarni avtomatik tarzda to'ldirishingiz mumkin.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Filial nomi</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
                  placeholder="Masalan: Yunusobod filiali"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Kenglik (Latitude)</label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={latitude}
                    onChange={(e) => {
                      setLatitude(e.target.value);
                      const parsed = parseFloat(e.target.value);
                      if (!isNaN(parsed) && longitude) setSelectedCoords([parsed, parseFloat(longitude)]);
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
                    placeholder="41.311081"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Uzunlik (Longitude)</label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={longitude}
                    onChange={(e) => {
                      setLongitude(e.target.value);
                      const parsed = parseFloat(e.target.value);
                      if (!isNaN(parsed) && latitude) setSelectedCoords([parseFloat(latitude), parsed]);
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
                    placeholder="69.240562"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">Geozona radiusi (Metrda)</label>
                <input
                  type="number"
                  required
                  min="10"
                  max="1000"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-telecom-blue focus:ring-1 focus:ring-telecom-blue outline-none transition-all"
                  placeholder="50"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-telecom-blue hover:bg-telecom-darkBlue text-white font-bold py-3 px-4 rounded-2xl text-xs transition-all shadow-md shadow-telecom-blue/15 flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  Saqlash
                </button>
                {(editingId || name || latitude || longitude) && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 px-4 rounded-2xl text-xs transition-all"
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Interactive Selection Map */}
          <div className="xl:col-span-2 glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-800">Filial joyini belgilash xaritasi</h2>
            <div className="h-[360px]">
              <LeafletMap 
                center={mapCenter}
                zoom={13}
                branches={branches}
                selectedLocation={selectedCoords}
                onLocationSelect={handleMapClick}
                height="360px"
              />
            </div>
          </div>
        </div>

        {/* Branches list table */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-800">Kiritilgan Filiallar Ro'yxati</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Filial Nomi</th>
                  <th className="pb-3 font-semibold text-center">Kenglik (Lat)</th>
                  <th className="pb-3 font-semibold text-center">Uzunlik (Lng)</th>
                  <th className="pb-3 font-semibold text-center">Geozona Radiusi</th>
                  <th className="pb-3 font-semibold text-center">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 font-bold text-slate-800">{b.name}</td>
                    <td className="py-4 text-center font-medium text-slate-500">{b.latitude.toFixed(6)}</td>
                    <td className="py-4 text-center font-medium text-slate-500">{b.longitude.toFixed(6)}</td>
                    <td className="py-4 text-center font-semibold text-slate-700">{b.geofence_radius_meters} metr</td>
                    <td className="py-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleEdit(b)}
                          className="p-2 text-telecom-blue hover:bg-telecom-lightBlue rounded-xl transition-all"
                          title="Tahrirlash"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(b._id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          title="O'chirish"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {branches.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-6 text-slate-400">Filiallar kiritilmagan.</td>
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
