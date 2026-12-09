# Trackora — Global Shipment Tracking & Logistics Platform

Trackora is a full-stack MERN (MongoDB Atlas, Express.js, React + Vite + Tailwind CSS, Node.js) international shipment tracking and logistics management platform with a clean, human-focused SaaS interface.

## Project Structure

```
saas/
├── backend/                # Node.js + Express + Mongoose REST API
│   ├── .env.example
│   └── src/
│       ├── config/         # Environment & MongoDB Atlas connection
│       ├── models/         # User, Admin, Courier, Shipment, TrackingEvent, TrackingRequest, ApiLog
│       ├── middleware/     # JWT Auth, Rate Limiters, Validation, Request Logger, Error Handler
│       ├── services/       # Tracking orchestrator (AfterShip, EasyPost, Direct, Demo), Bulk CSV, Authorized Creation, Geo-Match
│       ├── controllers/    # REST controllers
│       ├── routes/         # Modular Express routes
│       └── scripts/        # Seed script & end-to-end API verification suite
├── frontend/               # React + Vite + Tailwind CSS + Lucide Icons
│   ├── .env.example
│   ├── vercel.json
│   └── src/
│       ├── components/     # Navbar, Footer, BrandLogo, StatusBadge, TrackingResultCard, ProtectedRoute
│       ├── context/        # AuthContext
│       ├── services/       # Axios API client
│       └── pages/          # Public Landing, Track, Auth, User Dashboard, Admin Dashboard
└── render.yaml             # Render deployment blueprint for backend
```

## Key Principles Implemented

- **Honest Data Labeling**: Live provider responses (`aftership`, `easypost`, `direct_api`) are always clearly distinguished from demonstration data (`demonstration`). Trackora never fabricates carrier events.
- **Authorized Tracking Number Generation Only**: The shipment creation module retrieves tracking numbers strictly from authorized shipping APIs (such as EasyPost). It never generates fake tracking numbers.
- **Evidence-Based Geo-Matching**: Origin and destination countries are derived from real shipment/checkpoint metadata or documented standards (UPU S10 postal country suffixes such as `RR123456789GB`) — never guessed from arbitrary formats.
- **Encrypted Credential Storage**: Third-party courier API keys saved in Admin Settings are encrypted at rest with AES-256-GCM on the backend and never exposed to the browser.

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js 18+ (tested with Node 24)
- A **MongoDB Atlas** cluster URI (or set `USE_IN_MEMORY_DB=true` in `backend/.env` for instant local development without external DB credentials)

### 2. Configure & Start the Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGODB_URI and strong JWT_SECRET
# (For instant local testing without Atlas, set USE_IN_MEMORY_DB=true)
npm install
npm run dev
```

On first startup, the backend automatically seeds 10 international couriers and a default admin account:
- **Admin Email**: `admin@trackora.io` (override with `SEED_ADMIN_EMAIL`)
- **Admin Password**: `Admin@Trackora2026` (override with `SEED_ADMIN_PASSWORD`)

### 3. Configure & Start the Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Sample Demonstration Tracking Numbers
When no live carrier API key is configured, you can test all tracking, timeline, and bulk CSV workflows using these clearly labeled sample numbers:
- `TRK-DEMO-1001` — DHL Express (In Transit, Frankfurt DE → New York US)
- `TRK-DEMO-2002` — FedEx (Delivered, Singapore SG → London GB)
- `TRK-DEMO-3003` — UPS (Delayed / Customs Hold, Shenzhen CN → Toronto CA)
- `RR123456789GB` — Royal Mail (Out for Delivery, UPU S10 GB → Sydney AU)

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | Yes | Server port (default `5000`) |
| `FRONTEND_URL` | Yes | Allowed CORS origin(s), e.g. `https://trackora.vercel.app` |
| `MONGODB_URI` | Production | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `USE_IN_MEMORY_DB` | Dev only | Set `true` for local testing without MongoDB Atlas |
| `JWT_SECRET` | Yes | Strong random secret for signing JWTs |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `CONFIG_ENCRYPTION_KEY` | Yes | 32+ char key for encrypting courier API keys in MongoDB |
| `AFTERSHIP_API_KEY` | Optional | Live AfterShip tracking API key |
| `EASYPOST_API_KEY` | Optional | Live/test EasyPost key (enables live tracking & authorized shipment creation) |
| `DHL_API_KEY` | Optional | Direct DHL Unified Tracking API key |
| `ENABLE_DEMO_TRACKING` | No | `true` (default) to serve labeled demonstration samples when no live key is active |

### Frontend (`frontend/.env`)
| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes (Prod) | Deployed backend base URL ending with `/api` (e.g. `https://trackora-api.onrender.com/api`) |

---

## Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access for your Render service (`0.0.0.0/0` or Render outbound IPs).
3. Copy the `mongodb+srv://...` connection string into `MONGODB_URI`.

### 2. Backend on Render
1. Push this repository to GitHub.
2. Create a new **Web Service** on Render pointing to the `backend/` root directory (or use the included `render.yaml` Blueprint).
3. Build command: `npm install --omit=dev` | Start command: `npm start`.
4. Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CONFIG_ENCRYPTION_KEY`, `FRONTEND_URL` (your Vercel URL), and optional provider keys.

### 3. Frontend on Vercel
1. Import the repository on Vercel and set the **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api`.
4. `frontend/vercel.json` is preconfigured to rewrite SPA routes to `index.html`.
