const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Middlewares
const authMiddleware = require('../middleware/auth');

// Controllers
const authController = require('../controllers/auth');
const branchesController = require('../controllers/branches');
const employeesController = require('../controllers/employees');
const attendanceController = require('../controllers/attendance');
const reportsController = require('../controllers/reports');

// Setup multer upload directory and storage engine
const uploadDir = path.join(__dirname, '../../uploads/selfies');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'selfie-' + uniqueSuffix + path.extname(file.originalname || '.jpg'));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Admin Auth Routes
router.post('/auth/login', authController.login);
router.get('/auth/verify', authMiddleware, authController.verify);

// Branch CRUD Routes
router.get('/branches', branchesController.getBranches); // Public/Admin
router.post('/branches', authMiddleware, branchesController.createBranch);
router.put('/branches/:id', authMiddleware, branchesController.updateBranch);
router.delete('/branches/:id', authMiddleware, branchesController.deleteBranch);

// Employee Administration Routes
router.get('/employees', authMiddleware, employeesController.getEmployees);
router.put('/employees/:id', authMiddleware, employeesController.updateEmployee);
router.delete('/employees/:id', authMiddleware, employeesController.deleteEmployee);

// Attendance Routes
router.get('/attendance/status', attendanceController.getStatus); // Accessed by WebApp
router.post('/attendance/submit', upload.single('photo'), attendanceController.submitLog); // WebApp submit
router.get('/attendance/logs', authMiddleware, attendanceController.getLogs); // Admin viewer
router.get('/attendance/export', authMiddleware, reportsController.exportExcel); // Admin Excel download

module.exports = router;
