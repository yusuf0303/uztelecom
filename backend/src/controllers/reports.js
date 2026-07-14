const ExcelJS = require('exceljs');
const Log = require('../models/Log');
const User = require('../models/User');
const Branch = require('../models/Branch');

// Format Date object as HH:MM:SS
function formatTimeUz(date) {
  if (!date) return '-';
  const d = new Date(date);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

// Format milliseconds as HH:MM duration
function formatDuration(ms) {
  if (!ms || ms <= 0) return '00:00';
  const totalSecs = Math.floor(ms / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

exports.exportExcel = async (req, res) => {
  const { user_id, branch_id, startDate, endDate } = req.query;

  try {
    const filter = {};
    if (user_id) filter.user_id = user_id;
    if (branch_id) filter.branch_id = branch_id;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }

    // Retrieve and populate logs
    const logs = await Log.find(filter)
      .populate('user_id', 'full_name phone_number')
      .populate('branch_id', 'name')
      .sort({ timestamp: 1 }); // Sort by time ascending to make grouping easier

    // Group logs by User and Date: groups[userId][date] = { check_in, lunch_out, lunch_in, check_out, outsideGeofenceCount }
    const groups = {};

    logs.forEach(log => {
      const user = log.user_id;
      const branch = log.branch_id;
      if (!user || !branch) return;

      const userId = user._id.toString();
      const date = log.date;

      if (!groups[userId]) {
        groups[userId] = {};
      }
      if (!groups[userId][date]) {
        groups[userId][date] = {
          userName: user.full_name,
          phone: user.phone_number,
          branchName: branch.name,
          date,
          check_in: null,
          lunch_out: null,
          lunch_in: null,
          check_out: null,
          outsideCount: 0
        };
      }

      groups[userId][date][log.type] = log.timestamp;
      if (!log.is_inside_geofence) {
        groups[userId][date].outsideCount += 1;
      }
    });

    // Create Excel Workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Davomomat hisoboti'); // Attendance Report

    // Define columns
    worksheet.columns = [
      { header: 'Xodim', key: 'userName', width: 25 },
      { header: 'Telefon', key: 'phone', width: 18 },
      { header: 'Filial', key: 'branchName', width: 20 },
      { header: 'Sana', key: 'date', width: 15 },
      { header: 'Ish boshlanishi', key: 'checkIn', width: 16 },
      { header: 'Tushlik (chiqish)', key: 'lunchOut', width: 18 },
      { header: 'Tushlik (qaytish)', key: 'lunchIn', width: 18 },
      { header: 'Ish yakuni', key: 'checkOut', width: 16 },
      { header: 'Tushlik davomiyligi', key: 'lunchDuration', width: 20 },
      { header: 'Umumiy ish vaqti', key: 'workDuration', width: 20 },
      { header: 'Geodeziya buzilishlari', key: 'violations', width: 22 }
    ];

    // Style Header Row
    const headerRow = worksheet.getRow(1);
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', bold: true, color: { argb: 'FFFFFF' }, size: 11 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '0066CC' } // Nice premium blue (Uztelecom brand style)
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // Populate Data rows
    Object.keys(groups).forEach(userId => {
      const datesObj = groups[userId];
      Object.keys(datesObj).forEach(date => {
        const entry = datesObj[date];

        // Calculate durations
        let lunchMs = 0;
        if (entry.lunch_out && entry.lunch_in) {
          lunchMs = new Date(entry.lunch_in) - new Date(entry.lunch_out);
        }

        let totalMs = 0;
        if (entry.check_in && entry.check_out) {
          const shiftMs = new Date(entry.check_out) - new Date(entry.check_in);
          totalMs = shiftMs - lunchMs;
        }

        const row = worksheet.addRow({
          userName: entry.userName,
          phone: entry.phone,
          branchName: entry.branchName,
          date: entry.date,
          checkIn: formatTimeUz(entry.check_in),
          lunchOut: formatTimeUz(entry.lunch_out),
          lunchIn: formatTimeUz(entry.lunch_in),
          checkOut: formatTimeUz(entry.check_out),
          lunchDuration: formatDuration(lunchMs),
          workDuration: formatDuration(totalMs),
          violations: entry.outsideCount > 0 ? `${entry.outsideCount} marta` : 'Yo\'q'
        });

        // Highlight violations
        if (entry.outsideCount > 0) {
          row.getCell('violations').font = { color: { argb: 'FF0000' }, bold: true };
        }
      });
    });

    // Auto-fit rows and add alignment
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        row.height = 22;
        row.eachCell((cell) => {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.border = {
            top: { style: 'thin', color: { argb: 'E0E0E0' } },
            left: { style: 'thin', color: { argb: 'E0E0E0' } },
            bottom: { style: 'thin', color: { argb: 'E0E0E0' } },
            right: { style: 'thin', color: { argb: 'E0E0E0' } }
          };
        });
      }
    });

    // Write file to response buffer
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=' + `attendance_report_${Date.now()}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
