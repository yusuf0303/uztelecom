import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Camera, 
  MapPin, 
  Play, 
  Coffee, 
  RotateCcw, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  LogOut
} from 'lucide-react';
import LeafletMap from '../components/LeafletMap';

export default function WebApp() {
  const [telegramId, setTelegramId] = useState('');
  const [user, setUser] = useState(null);
  const [branch, setBranch] = useState(null);
  const [currentState, setCurrentState] = useState('not_checked_in'); // not_checked_in, checked_in, on_lunch, checked_out
  const [logs, setLogs] = useState([]);
  
  // Geolocation states
  const [coords, setCoords] = useState({ latitude: null, longitude: null });
  const [isInside, setIsInside] = useState(false);
  const [distance, setDistance] = useState(null);
  const [locLoading, setLocLoading] = useState(true);
  const [locError, setLocError] = useState('');

  // Camera states
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null); // base64 or blob
  const [cameraError, setCameraError] = useState('');
  const [photoBlob, setPhotoBlob] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // General states
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Initialize and get Telegram data
  useEffect(() => {
    let tgId = '';
    
    // Attempt to extract from Telegram WebApp Context
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
      const tgUser = window.Telegram.WebApp.initDataUnsafe?.user;
      if (tgUser?.id) {
        tgId = String(tgUser.id);
      }
    }

    // Fallback to URL search parameters for browser testing
    if (!tgId) {
      const params = new URLSearchParams(window.location.search);
      tgId = params.get('telegram_id') || '';
    }

    setTelegramId(tgId);
  }, []);

  // Fetch status and branch config from backend once telegramId is resolved
  const fetchStatus = async () => {
    if (!telegramId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const backendUrl = import.meta.env.VITE_API_URL || '';
      const response = await axios.get(`${backendUrl}/api/attendance/status`, {
        params: { 
          telegram_id: telegramId,
          initData: window.Telegram?.WebApp?.initData || ''
        }
      });

      setUser(response.data.user);
      setBranch(response.data.user?.branch);
      setCurrentState(response.data.currentState);
      setLogs(response.data.todayLogs);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (telegramId) {
      fetchStatus();
    }
  }, [telegramId]);

  // Request HTML5 Geolocation
  const requestLocation = () => {
    setLocLoading(true);
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolokatsiya brauzeringiz tomonidan qo\'llab-quvvatlanmaydi.');
      setLocLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });
        setLocLoading(false);
      },
      (err) => {
        console.error(err);
        setLocError('Joylashuvni aniqlashga ruxsat berilmadi. Geolokatsiyani yoqing.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  // Continuously calculate distance to branch geofence
  useEffect(() => {
    if (coords.latitude && coords.longitude && branch) {
      // Haversine on frontend for UI warnings
      const R = 6371e3; // Earth radius in meters
      const lat1 = coords.latitude;
      const lon1 = coords.longitude;
      const lat2 = branch.latitude;
      const lon2 = branch.longitude;

      const phi1 = lat1 * Math.PI / 180;
      const phi2 = lat2 * Math.PI / 180;
      const deltaPhi = (lat2 - lat1) * Math.PI / 180;
      const deltaLambda = (lon2 - lon1) * Math.PI / 180;

      const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                Math.cos(phi1) * Math.cos(phi2) *
                Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const dist = R * c;

      setDistance(dist);
      setIsInside(dist <= branch.geofence_radius_meters);
    }
  }, [coords, branch]);

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError('');
    setIsCameraActive(true);
    setCapturedPhoto(null);
    setPhotoBlob(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      setCameraError('Kamerani yoqib bo\'lmadi. Kameraga ruxsat bering.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera Stream tracks
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  // Capture Image from Video
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      // Set canvas dimensions equal to the video feed size
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to Base64 image url for screen preview
      const dataUrl = canvas.toDataURL('image/jpeg');
      setCapturedPhoto(dataUrl);

      // Convert to blob for multer upload
      canvas.toBlob((blob) => {
        setPhotoBlob(blob);
      }, 'image/jpeg', 0.85);

      stopCamera();
    }
  };

  const handleAction = async (type) => {
    if (!photoBlob) {
      setErrorMsg('Iltimos, avval rasmga tushing!');
      return;
    }
    if (!coords.latitude || !coords.longitude) {
      setErrorMsg('Geolokatsiya ma\'lumotlari aniqlanmadi. Qayta urinib ko\'ring.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const formData = new FormData();
      formData.append('telegram_id', telegramId);
      formData.append('type', type);
      formData.append('latitude', coords.latitude);
      formData.append('longitude', coords.longitude);
      formData.append('photo', photoBlob, 'selfie.jpg');
      
      if (window.Telegram?.WebApp?.initData) {
        formData.append('initData', window.Telegram.WebApp.initData);
      }

      const backendUrl = import.meta.env.VITE_API_URL || '';
      const response = await axios.post(`${backendUrl}/api/attendance/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSuccessMsg(response.data.message);
      setCapturedPhoto(null);
      setPhotoBlob(null);
      
      // Triggers haptic vibration in Telegram App on success
      if (window.Telegram?.WebApp?.HapticFeedback) {
        window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
      }

      await fetchStatus();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Yuborishda xatolik yuz berdi.');
      if (window.Telegram?.WebApp?.HapticFeedback) {
        window.Telegram.WebApp.HapticFeedback.notificationOccurred('error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Safe camera lifecycle cleanup
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  if (!telegramId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-md p-8 glass-panel rounded-3xl border border-red-200">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h1 className="text-xl font-bold text-slate-800">Telegram Muhiti Topilmadi</h1>
          <p className="mt-2 text-sm text-slate-600">
            Ushbu panel faqatgina Uztelecom Telegram Botining maxsus tugmasi orqali ochiladi.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-telecom-blue border-t-transparent"></div>
          <span className="text-sm font-medium text-slate-600">Yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10 px-4 pt-4">
      {/* Employee Header */}
      <div className="max-w-md mx-auto glass-panel p-5 rounded-3xl shadow-sm mb-4 border border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Xodim</span>
          <h2 className="text-lg font-bold text-slate-800 leading-tight">{user?.full_name}</h2>
          <span className="text-xs text-slate-500 font-medium">{branch?.name || 'Filial biriktirilmagan'}</span>
        </div>
        <button 
          onClick={fetchStatus} 
          className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-all"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div className="max-w-md mx-auto space-y-4">
        {/* Geolocation Banner */}
        <div className={`glass-panel p-4 rounded-3xl border transition-all ${
          locLoading ? 'bg-amber-50/50 border-amber-200' :
          locError ? 'bg-red-50/50 border-red-200' :
          isInside ? 'bg-emerald-50/50 border-emerald-200' : 'bg-red-50/50 border-red-200'
        }`}>
          <div className="flex items-start gap-3">
            <MapPin className={`h-5 w-5 mt-0.5 ${
              locLoading ? 'text-amber-500 animate-bounce' :
              locError ? 'text-red-500' :
              isInside ? 'text-emerald-600' : 'text-red-500'
            }`} />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-800">Geolokatsiya holati</h3>
              {locLoading ? (
                <p className="text-xs text-slate-500">GPS koordinatalari olinmoqda...</p>
              ) : locError ? (
                <p className="text-xs text-red-600">{locError}</p>
              ) : (
                <div className="text-xs text-slate-600 mt-0.5 space-y-1">
                  <p><b>Sizning joyingiz:</b> {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}</p>
                  <p>
                    <b>Masofa:</b> {distance ? `${Math.round(distance)} metr` : 'aniqlanmoqda'} 
                    {branch ? ` (Filial radiusi: ${branch.geofence_radius_meters}m)` : ''}
                  </p>
                  <div className="pt-1">
                    {isInside ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                        Filial hududidasiz
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                        Filialdan tashqaridasiz!
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
            {!locLoading && (
              <button 
                onClick={requestLocation} 
                className="text-[10px] font-bold text-telecom-blue bg-white border border-slate-200 px-2 py-1 rounded-xl hover:bg-slate-50 shadow-sm"
              >
                Yangilash
              </button>
            )}
          </div>
        </div>

        {/* Visual Map Feedback */}
        {coords.latitude && coords.longitude && branch && (
          <div className="glass-panel rounded-3xl overflow-hidden shadow-sm h-[180px] relative border border-slate-100">
            <LeafletMap 
              center={[coords.latitude, coords.longitude]}
              zoom={15}
              branches={[branch]}
              logs={[{
                user_id: { full_name: 'Siz' },
                latitude: coords.latitude,
                longitude: coords.longitude,
                is_inside_geofence: isInside,
                timestamp: new Date(),
                type: 'check_in'
              }]}
              height="180px"
            />
          </div>
        )}

        {/* Camera / Photo preview Section */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-100 text-center relative overflow-hidden">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Selfie tasdiqlash</h3>
          
          {cameraError && (
            <div className="bg-red-50 text-red-600 text-xs p-3 rounded-2xl mb-3 border border-red-100">
              {cameraError}
            </div>
          )}

          {isCameraActive && (
            <div className="relative mx-auto w-64 h-64 rounded-full overflow-hidden border-4 border-telecom-blue bg-black shadow-lg">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover scale-x-[-1]" // mirror effect
              />
              <div className="absolute inset-0 border-[16px] border-black/10 pointer-events-none rounded-full"></div>
            </div>
          )}

          {capturedPhoto && (
            <div className="relative mx-auto w-64 h-64 rounded-full overflow-hidden border-4 border-emerald-500 shadow-lg">
              <img 
                src={capturedPhoto} 
                alt="Captured Selfie" 
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>
          )}

          {!isCameraActive && !capturedPhoto && (
            <div className="mx-auto w-64 h-64 rounded-full bg-slate-100 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 text-slate-400">
              <Camera className="h-10 w-10 mb-2 text-slate-300" />
              <span className="text-xs">Rasm olinmagan</span>
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />

          <div className="mt-4 flex justify-center gap-3">
            {isCameraActive ? (
              <>
                <button 
                  onClick={capturePhoto} 
                  className="bg-telecom-blue text-white px-6 py-2.5 rounded-2xl text-xs font-bold shadow-md hover:bg-telecom-darkBlue transition-all flex items-center gap-1.5"
                >
                  Rasmga tushish 📸
                </button>
                <button 
                  onClick={stopCamera} 
                  className="bg-slate-200 text-slate-600 px-4 py-2.5 rounded-2xl text-xs font-semibold hover:bg-slate-300 transition-all"
                >
                  Bekor qilish
                </button>
              </>
            ) : (
              <button 
                onClick={startCamera} 
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-2xl text-xs font-bold border border-slate-200 flex items-center gap-2 shadow-sm transition-all"
              >
                <Camera className="h-4 w-4" />
                {capturedPhoto ? 'Rasmni qayta olish' : 'Kamerani ochish'}
              </button>
            )}
          </div>
        </div>

        {/* Global Notifications */}
        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-xs p-4 rounded-2xl border border-red-200 font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 text-emerald-800 text-xs p-4 rounded-2xl border border-emerald-200 font-bold flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Action Controls */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-4 text-center">Davomomat tugmalari</h3>
          
          <div className="grid grid-cols-2 gap-3">
            {/* Start Work */}
            <button
              onClick={() => handleAction('check_in')}
              disabled={currentState !== 'not_checked_in' || submitting || !capturedPhoto}
              className="btn-premium flex flex-col items-center justify-center p-4 rounded-2xl border bg-white border-slate-100 shadow-sm text-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-all group"
            >
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-all">
                <Play className="h-5 w-5 fill-emerald-600" />
              </div>
              <span className="text-xs font-bold text-slate-700">Faoliyatni boshlash</span>
              <span className="text-[9px] text-slate-400 mt-0.5">Start Work</span>
            </button>

            {/* Start Lunch */}
            <button
              onClick={() => handleAction('lunch_out')}
              disabled={currentState !== 'checked_in' || submitting || !capturedPhoto}
              className="btn-premium flex flex-col items-center justify-center p-4 rounded-2xl border bg-white border-slate-100 shadow-sm text-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-all group"
            >
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center mb-2 group-hover:scale-105 transition-all">
                <Coffee className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold text-slate-700">Tushlikka chiqish</span>
              <span className="text-[9px] text-slate-400 mt-0.5">Start Lunch</span>
            </button>

            {/* End Lunch */}
            <button
              onClick={() => handleAction('lunch_in')}
              disabled={currentState !== 'on_lunch' || submitting || !capturedPhoto}
              className="btn-premium flex flex-col items-center justify-center p-4 rounded-2xl border bg-white border-slate-100 shadow-sm text-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-all group"
            >
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-all">
                <RotateCcw className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold text-slate-700">Tushlikdan qaytish</span>
              <span className="text-[9px] text-slate-400 mt-0.5">End Lunch</span>
            </button>

            {/* End Work */}
            <button
              onClick={() => handleAction('check_out')}
              disabled={(currentState !== 'checked_in' && currentState !== 'on_lunch') || submitting || !capturedPhoto}
              className="btn-premium flex flex-col items-center justify-center p-4 rounded-2xl border bg-white border-slate-100 shadow-sm text-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-all group"
            >
              <div className="h-10 w-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center mb-2 group-hover:scale-105 transition-all">
                <LogOut className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold text-slate-700">Ishni yakunlash</span>
              <span className="text-[9px] text-slate-400 mt-0.5">End Work</span>
            </button>
          </div>
          {capturedPhoto === null && (
            <p className="text-[10px] text-slate-400 text-center mt-3 animate-pulse">
              * Tugmalarni faollashtirish uchun avval Selfie rasmga tushing
            </p>
          )}
        </div>

        {/* Today's History */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-3">Bugungi hodisalar logi</h3>
          {logs.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">Bugun hali hodisalar yozilmadi.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log, idx) => (
                <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      log.type === 'check_in' ? 'bg-emerald-500' :
                      log.type === 'lunch_out' ? 'bg-amber-400' :
                      log.type === 'lunch_in' ? 'bg-indigo-500' : 'bg-red-500'
                    }`}></span>
                    <span className="text-xs font-semibold text-slate-700">
                      {log.type === 'check_in' ? 'Ish boshlanishi' :
                       log.type === 'lunch_out' ? 'Tushlik (chiqish)' :
                       log.type === 'lunch_in' ? 'Tushlikdan qaytish' : 'Ish yakunlanishi'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-600">
                      {new Date(log.timestamp).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className="block text-[9px] font-medium text-slate-400">
                      {log.is_inside_geofence ? 'Geozonada' : 'Tashqarida!'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
