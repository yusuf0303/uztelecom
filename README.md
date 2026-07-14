# Uztelecom Employee Attendance Tracking System

A lightweight, secure, and production-ready Employee Attendance Tracking System customized for a multi-branch SIM-card retail business (Uztelecom franchise) in Uzbekistan.

The system consists of:
1. **Telegram Bot:** Handles employee registration and sends status approval notifications.
2. **Telegram WebApp:** Mobile-first panel embedded in Telegram for geofenced & camera-verified check-ins/outs.
3. **Admin Web Dashboard:** Owners' dashboard to manage branches, approve employees, track check-ins on a map, and export styled Excel reports.

---

## 🛠 Tech Stack
- **Backend:** Node.js (Express)
- **Bot:** Telegraf.js
- **Database:** MongoDB (Mongoose)
- **Frontend:** React.js, Tailwind CSS, Leaflet Maps
- **Excel Export:** ExcelJS

---

## 🚀 Quick Start Guide

### 1. Environment Setup
1. Open the root directory and configure the environment variables by editing the `.env` file:
   - Make sure your MongoDB service is running on `mongodb://localhost:27017` or supply a cloud connection string.
   - Configure `ADMIN_PASSWORD` (default is `admin123`).
   - Fill in your `BOT_TOKEN` obtained from Telegram [@BotFather](https://t.me/BotFather).
   - Set the `WEBAPP_URL` to your tunnel or public domain.

Example `.env` configuration:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/uztelecom_attendance
JWT_SECRET=uztelecom_secret_jwt_key
ADMIN_PASSWORD=admin123
BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
WEBAPP_URL=https://xxxx-xx-xxx.ngrok-free.app
```

---

### 2. Installation
Run the following command at the root directory to install all backend and frontend dependencies automatically:
```bash
npm run install-all
```

---

### 3. Local Development

To run the system locally, start the backend and frontend in development mode using two terminals:

#### Terminal 1 (Backend & Telegram Bot):
```bash
npm run dev-backend
```

#### Terminal 2 (Vite Frontend for Web Admin testing):
```bash
npm run dev-frontend
```

---

### 4. Running the Telegram WebApp (HTTPS Tunnel)
Telegram requires embedded WebApps to run on secure **HTTPS** URLs. For local testing on actual mobile phones, you must use a tunneling service like **ngrok**:

1. Install ngrok and start a tunnel pointing to Vite (port 5173):
   ```bash
   ngrok http 5173
   ```
2. Copy the generated `https://...` URL and update the `WEBAPP_URL` variable in your `.env` file.
3. Restart the backend: `npm run dev-backend`
4. Register the WebApp link with your Telegram Bot via BotFather or the script's initialization process.

---

### 5. Production Build & Execution
In a production environment, Express serves both the APIs and the compiled frontend static files from a single port (5000), meaning you only need to run a single server!

To build and run:
```bash
npm start
```
Access the admin panel in your browser at: `http://localhost:5000/login` (or your domain).
Access the WebApp at: `http://localhost:5000/webapp?telegram_id=<USER_TELEGRAM_ID>`

---

## 📝 Features & Core Flow

### 1. Employee Flow (Telegram Bot & WebApp)
- **Start Wizard:** Employee types `/start` inside the Telegram Bot. The bot asks for:
  1. Full name (F.I.SH.)
  2. Phone number (using a Share Contact button)
  3. Branch selection (from active branches loaded from MongoDB)
- **Approval Pending:** The user is saved as `pending` status. They cannot use the WebApp yet.
- **Approval Notification:** Once approved by the administrator in the Web Dashboard, the bot automatically messages the employee that they are approved and provides an inline WebApp launch button.
- **Work Panel (WebApp):**
  - **Selfie Verification:** Employees take a live selfie through their front-facing camera.
  - **Location Check:** The app checks their GPS coordinates against their branch's coordinate center.
  - **Daily Operations:** They click "Faoliyatni boshlash" (Start Work), "Tushlikka chiqish" (Start Lunch), "Tushlikdan qaytish" (End Lunch), and "Ishni yakunlash" (End Work).
  - Validation: If they try to log outside the geofence radius, the server logs it as `is_inside_geofence: false` and alerts are displayed on the Admin Dashboard.

### 2. Admin Flow (Web Dashboard)
- **Authentication:** Admin enters password (`ADMIN_PASSWORD`).
- **Monitoring Panel:**
  - Real-time grids displaying working employees, lunch statuses, checked-out counts, and absentees.
  - A Leaflet map showing where check-ins occurred relative to branch radius boundaries.
- **Branch CRUD:** Add branches by typing coordinates or simply clicking on the map coordinates picker.
- **Employee Approvals:** List pending bot registrations, approve or block them.
- **Logs & Reports:** Filter entries by branch, date range, or xodim. Hover/click to view verification photos. Export logs into a styled, professional Excel spreadsheet with calculated total work durations.
