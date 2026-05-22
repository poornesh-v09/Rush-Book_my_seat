# 💈 Parlour Booking System — Setup Complete!

## ✅ What's Been Built

A **complete, production-grade salon booking platform** for Rush Parlour with:

### Backend (Node.js + Express + Prisma)
- ✅ JWT + OTP phone authentication
- ✅ Full booking lifecycle (Create → Lock Slot → Pay → Confirm → Service → Complete)
- ✅ Razorpay payment integration with webhook verification
- ✅ GST invoice generation (PDFKit PDF)
- ✅ SMS/Email notifications (Twilio + Nodemailer)
- ✅ Admin API with role-based access
- ✅ Revenue & staff analytics

### Frontend (React + Recharts)
- ✅ Beautiful dark landing page
- ✅ Phone OTP login
- ✅ Multi-step booking flow
- ✅ Razorpay checkout integration
- ✅ My Bookings history
- ✅ Admin Dashboard with live stats
- ✅ Admin Bookings management
- ✅ Visual Calendar view
- ✅ Service & Staff CRUD
- ✅ Revenue reports with charts

---

## 🚀 Quick Start

### Step 1: Setup PostgreSQL
Install PostgreSQL from https://www.postgresql.org/download/
Create database: `parlour_booking`

### Step 2: Configure Environment
Edit `backend/.env`:
```
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/parlour_booking"
```

### Step 3: Setup Database
Open terminal in `backend/` folder:
```
npm run db:push
npm run db:seed
```

### Step 4: Start Servers
Double-click **START.bat** OR open two terminals:

**Terminal 1 (Backend):**
```
cd parlour-booking/backend
npm run dev
```

**Terminal 2 (Frontend):**
```
cd parlour-booking/frontend
npm start
```

### Step 5: Access
- **Client Site:** http://localhost:3000
- **Admin Panel:** http://localhost:3000/admin
- **API Health:** http://localhost:5000/health

---

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@rushparlour.com | Admin@123 |
| Owner | owner@rushparlour.com | Admin@123 |

**Client login:** Enter any phone number → OTP shown in console (dev mode)

---

## 💳 Razorpay (Test Mode)
1. Go to https://dashboard.razorpay.com
2. Settings → API Keys → Generate Test Key
3. Add to `backend/.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxx
   ```

---

## 📁 Project Structure
```
parlour-booking/
├── backend/           ← Node.js API
│   ├── .env          ← Configure this first!
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   └── src/
│       ├── index.js  ← Server entry
│       ├── controllers/
│       ├── routes/
│       ├── middleware/
│       ├── services/
│       └── utils/
└── frontend/          ← React app
    └── src/
        ├── App.js
        ├── pages/
        │   ├── LandingPage.js
        │   ├── LoginPage.js
        │   ├── BookingPage.js
        │   ├── MyBookingsPage.js
        │   └── admin/
        └── components/
```
