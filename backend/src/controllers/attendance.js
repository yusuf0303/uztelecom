const User = require('../models/User');
const Branch = require('../models/Branch');
const Log = require('../models/Log');
const crypto = require('crypto');

// Haversine formula to compute distance in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius
  const phi1 = lat1 * Math.PI / 180;
  const phi2 = lat2 * Math.PI / 180;
  const deltaPhi = (lat2 - lat1) * Math.PI / 180;
  const deltaLambda = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Get date string (YYYY-MM-DD) in Uzbekistan timezone (UTC+5)
function getTashkentDateInfo() {
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const tashkentTime = new Date(utc + (3600000 * 5));
  
  const yyyy = tashkentTime.getFullYear();
  const mm = String(tashkentTime.getMonth() + 1).padStart(2, '0');
  const dd = String(tashkentTime.getDate()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;
  
  return { dateStr, localTime: tashkentTime };
}

// Optional: Telegram InitData parser for security validation in production
function verifyTelegramWebAppData(initDataRaw, botToken) {
  try {
    const params = new URLSearchParams(initDataRaw);
    const hash = params.get('hash');
    params.delete('hash');
    
    // Sort parameters lexicographically
    const keys = Array.from(params.keys()).sort();
    const dataCheckString = keys.map(key => `${key}=${params.get(key)}`).join('\n');
    
    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
    
    if (calculatedHash === hash) {
      const userRaw = params.get('user');
      if (userRaw) {
        return JSON.parse(userRaw);
      }
    }
  } catch (err) {
    console.error('Telegram initData verification error:', err.message);
  }
  return null;
}

// Retrieve current status of user for today (what buttons to display/enable)
exports.getStatus = async (req, res) => {
  const { telegram_id, initData } = req.query;
  let targetTelegramId = telegram_id;

  // Validate telegram session if initData is supplied
  if (initData && process.env.BOT_TOKEN) {
    const tgUser = verifyTelegramWebAppData(initData, process.env.BOT_TOKEN);
    if (tgUser) {
      targetTelegramId = String(tgUser.id);
    }
  }

  if (!targetTelegramId) {
    return res.status(400).json({ message: 'telegram_id or initData is required' });
  }

  try {
    const user = await User.findOne({ telegram_id: targetTelegramId }).populate('branch_id');
    if (!user) {
      return res.status(404).json({ message: 'User not found', isRegistered: false });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ 
        message: 'Hisobingiz tasdiqlanmagan yoki faol emas.', 
        status: user.status, 
        isRegistered: true 
      });
    }

    const { dateStr } = getTashkentDateInfo();
    const todayLogs = await Log.find({ user_id: user._id, date: dateStr }).sort({ timestamp: 1 });

    // Determine current status based on sequence of operations today
    // Sequence order: check_in -> lunch_out -> lunch_in -> check_out
    const types = todayLogs.map(l => l.type);

    let currentState = 'not_checked_in';
    if (types.includes('check_out')) {
      currentState = 'checked_out';
    } else if (types.includes('lunch_out') && !types.includes('lunch_in')) {
      currentState = 'on_lunch';
    } else if (types.includes('check_in')) {
      currentState = 'checked_in';
    }

    res.json({
      isRegistered: true,
      user: {
        id: user._id,
        full_name: user.full_name,
        role: user.role,
        branch: user.branch_id
      },
      currentState,
      todayLogs: todayLogs.map(l => ({
        type: l.type,
        timestamp: l.timestamp,
        is_inside_geofence: l.is_inside_geofence
      }))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Post attendance log (with photo upload, geoloc, type validation)
exports.submitLog = async (req, res) => {
  const { telegram_id, type, latitude, longitude, initData } = req.body;
  let targetTelegramId = telegram_id;

  if (initData && process.env.BOT_TOKEN) {
    const tgUser = verifyTelegramWebAppData(initData, process.env.BOT_TOKEN);
    if (tgUser) {
      targetTelegramId = String(tgUser.id);
    }
  }

  if (!targetTelegramId) {
    return res.status(400).json({ message: 'telegram_id required' });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'Selfie rasmi yuklanishi shart!' }); // Selfie is required
  }

  const latNum = parseFloat(latitude);
  const lngNum = parseFloat(longitude);

  if (isNaN(latNum) || isNaN(lngNum)) {
    return res.status(400).json({ message: 'GPS koordinatalari noto\'g\'ri' });
  }

  try {
    const user = await User.findOne({ telegram_id: targetTelegramId }).populate('branch_id');
    if (!user || user.status !== 'active') {
      return res.status(403).json({ message: 'Ruxsat berilmagan foydalanuvchi!' });
    }

    const branch = user.branch_id;
    if (!branch) {
      return res.status(400).json({ message: 'Sizga filial biriktirilmagan. Iltimos admin bilan bog\'laning.' });
    }

    const distance = getDistanceInMeters(latNum, lngNum, branch.latitude, branch.longitude);
    const isInsideGeofence = distance <= branch.geofence_radius_meters;

    const { dateStr, localTime } = getTashkentDateInfo();

    // Verify button activation state constraints
    const todayLogs = await Log.find({ user_id: user._id, date: dateStr });
    const types = todayLogs.map(l => l.type);

    if (type === 'check_in' && types.includes('check_in')) {
      return res.status(400).json({ message: 'Bugun ishni boshlagansiz!' });
    }
    if (type === 'lunch_out') {
      if (!types.includes('check_in')) return res.status(400).json({ message: 'Avval ishni boshlang!' });
      if (types.includes('lunch_out')) return res.status(400).json({ message: 'Bugun tushlikka chiqqansiz!' });
    }
    if (type === 'lunch_in') {
      if (!types.includes('lunch_out')) return res.status(400).json({ message: 'Avval tushlikka chiqing!' });
      if (types.includes('lunch_in')) return res.status(400).json({ message: 'Bugun tushlikdan qaytgansiz!' });
    }
    if (type === 'check_out') {
      if (!types.includes('check_in')) return res.status(400).json({ message: 'Avval ishni boshlang!' });
      if (types.includes('check_out')) return res.status(400).json({ message: 'Bugun ishni tugatgansiz!' });
    }

    // Save photo URL relative to public server static files
    const photoUrl = `/uploads/selfies/${req.file.filename}`;

    const newLog = new Log({
      user_id: user._id,
      branch_id: branch._id,
      date: dateStr,
      type,
      timestamp: localTime,
      photo_url: photoUrl,
      latitude: latNum,
      longitude: lngNum,
      is_inside_geofence: isInsideGeofence,
      distance_meters: Math.round(distance)
    });

    await newLog.save();

    // Trigger real-time group attendance report message
    try {
      const { sendGroupAttendanceNotification } = require('../bot/index');
      sendGroupAttendanceNotification(newLog, user, branch);
    } catch (err) {
      console.error('Group notification trigger error:', err.message);
    }

    res.status(201).json({
      message: 'Muvaffaqiyatli saqlandi!',
      log: {
        type,
        timestamp: localTime,
        is_inside_geofence: isInsideGeofence,
        distance_meters: Math.round(distance)
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Retrieve all logs (with filters for dates, employee, branch for admin dashboard)
exports.getLogs = async (req, res) => {
  const { user_id, branch_id, startDate, endDate } = req.query;
  const filter = {};

  if (user_id) filter.user_id = user_id;
  if (branch_id) filter.branch_id = branch_id;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lte = endDate;
  }

  try {
    const logs = await Log.find(filter)
      .populate('user_id', 'full_name phone_number role')
      .populate('branch_id', 'name geofence_radius_meters latitude longitude')
      .sort({ timestamp: -1 });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
