<div align="center">

# 🌊 JalRakshak (जलरक्षक)
### National Hydrometric Flood Early-Warning & Disaster Preparedness Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3-cyan.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.19-lightgrey.svg)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Wasm_3.45-green.svg)](https://www.sqlite.org/)

**JalRakshak** is a production-grade, multi-variable flood early-warning platform engineered for disaster management officials and citizens. It combines real-time hydrometric river gauge tracking, Open-Meteo meteorological ingestion, dynamic multi-variable risk scoring, and multi-channel emergency alert dispatch (SMS, Android SIM Gateway, and Web Push Sirens).

[Explore Platform](#-key-features) • [Deployment Guide](#-production-deployment) • [API Reference](#-api-endpoints) • [Multilingual Support](#-multilingual--accessibility)

</div>

---

## 🌟 Key Features

### 1. 🗺️ Interactive Risk Map & Gauge Network
- **Dynamic Leaflet Map**: Interactive spatial visualization of hydrometric basins with color-coded risk indicators:
  - 🟢 **Low Risk (0 - 25)**: Normal water flow.
  - 🟡 **Medium Risk (26 - 50)**: Elevated warning level.
  - 🟠 **High Risk (51 - 75)**: Heavy flood warning.
  - 🔴 **Critical Risk (76 - 100)**: Evacuate low-lying areas.
- **Continuous Gauge Tracking**: Live river level monitoring against Central Water Commission (CWC) warning and danger mark thresholds.
- **Rate of Rise Metrics**: Calculates 3-hour water level velocity ($\Delta m / 3\text{h}$) to detect sudden flash floods.

### 2. 🌍 Dynamic Any-Location Risk Engine
- **Global Coordinates Support**: Detects user GPS coordinates or accepts any custom city, district, or village worldwide (e.g. Bhopal, Patna, Guwahati, Indore, Mumbai, etc.).
- **Auto-Provisioning**: Dynamically auto-creates and seeds new hydrometric basins for unlisted locations.
- **Live Meteorological Ingestion**: Automatically pulls 24-hour total rainfall and 6-hour deluge intensity directly from the **Open-Meteo API**.

### 3. 📲 Multi-Channel Emergency Alert Dispatch
- **Carrier SMS (Twilio & Fast2SMS)**: Automated SMS warnings dispatched when risk escalates to High or Critical.
- **Android SIM Card Gateway Relay**: Allows connecting any Android phone on Wi-Fi (Jio, Airtel, Vi) to route real SMS messages using your SIM card's daily free SMS pack.
- **Web Push Notifications & Audio Siren**: Progressive Web App Service Worker (`sw.js`) push banners and synthetic Web Audio API dual-tone emergency warning siren beeps.

### 4. 🛡️ Official Command Center (Admin Dashboard)
- **Role-Based Security**: Login-protected route (`/admin`) reserved for disaster management officials.
- **48-Hour Trend Analysis**: Interactive Area Charts comparing water levels against CWC danger thresholds over 7 and 30-day windows.
- **Mandatory Reason Override**: Officials can manually trigger or suppress alerts with mandatory text audit logging for governance compliance.
- **Basin Risk Weight Calibration**: Sliders to fine-tune rainfall ($w_{\text{rain}}$), river level ($w_{\text{level}}$), and rate-of-rise ($w_{\text{trend}}$) formula weights per river basin.

### 5. 🌐 Multilingual & Accessible System
- **5-Language Interactive Walkthrough**: Complete feature guides translated in **English, Hindi (हिंदी), Assamese (অসমীয়া), Bengali (বাংলা), and Malayalam (മലയാളം)**.
- **Balanced Light & Dark Mode**: Instant theme toggling across all modals, maps, cards, and admin tools.

---

## 📐 Risk Calculation Model

JalRakshak uses an auditable, deterministic mathematical model rather than opaque machine learning:

$$\text{Risk Score} = \frac{w_{\text{level}} \cdot S_{\text{level}} + w_{\text{rain}} \cdot S_{\text{rain}} + w_{\text{trend}} \cdot S_{\text{trend}}}{w_{\text{level}} + w_{\text{rain}} + w_{\text{trend}}}$$

Where:
- $S_{\text{level}}$: River level height relative to warning and danger thresholds.
- $S_{\text{rain}}$: Weighted sum of 24-hour cumulative rainfall (65%) and 6-hour deluge intensity (35%).
- $S_{\text{trend}}$: Rate of water rise velocity over the preceding 3-hour sensor window.

---

## 🏗️ System Architecture

```mermaid
graph TD
    A["Public Citizen & Admin UI (React 18 + Tailwind)"] -->|HTTP API| B["Express Backend Server (Node.js + TS)"]
    B -->|Query / Store| C[("SQLite Wasm DB (jalrakshak.db)")]
    B -->|Ingest Rain Data| D["Open-Meteo Forecast API"]
    B -->|Calculate Score| E["Risk Engine Service"]
    E -->|High/Critical Risk| F["Alert Service Dispatcher"]
    F -->|Carrier SMS| G["Twilio / Fast2SMS API"]
    F -->|Local SIM Relay| H["Android Phone SIM Gateway"]
    A -->|Service Worker| I["Web Push Notifications & Audio Siren"]
```

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS & Lucide Icons
- **Mapping**: Leaflet & React-Leaflet
- **Charts**: Recharts
- **PWA**: Service Worker (`sw.js`) & Web Audio API

### Backend
- **Runtime**: Node.js & TypeScript (`ts-node-dev`)
- **Web Framework**: Express.js
- **Database**: SQLite (`sql.js` Wasm / File storage)
- **Authentication**: JSON Web Tokens (JWT) & bcryptjs
- **Scheduler**: Node-Cron (15-min automated weather ingestion)
- **APIs**: Open-Meteo API, Twilio SDK, Fast2SMS API

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### 1. Clone & Install Dependencies

```bash
# Clone the repository
git clone https://github.com/yourusername/jalrakshak.git
cd jalrakshak

# Install root dependencies
npm install

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Environment Configuration

Create a `.env` file in the `server` directory:

```env
PORT=5000
JWT_SECRET=jalrakshak_super_secret_production_key_2026

# Optional: Real SMS Gateway Credentials
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# Optional: Indian SMS API
FAST2SMS_API_KEY=your_fast2sms_key
```

### 3. Run Development Server

From the root directory, start both client and server concurrently:

```bash
npm run dev
```

- **Frontend Application**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000/api/v1`

---

## 🔐 Credentials for Demo Testing

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Official Admin** | `admin@jalrakshak.gov.in` | `AdminPass2026!` | Full Command Center, Manual Overrides, Weight Calibration |
| **Citizen User** | `citizen@example.com` | `CitizenPass2026!` | Saved Villages, Notification Inbox, Personal Helplines |

---

## 📡 API Endpoints

### Public & Hydrometric Routes
- `GET /api/v1/regions` - List all monitored river basins with live risk scores.
- `POST /api/v1/locations/dynamic-risk` - Compute live Open-Meteo risk for any GPS coordinate.
- `GET /api/v1/readings/:regionId/history` - Fetch historical 7/30 day sensor readings.
- `POST /api/v1/subscribers/subscribe` - Register phone number for emergency SMS alerts.
- `GET /api/v1/resources` - Fetch government helplines, control rooms, and relief camps.

### Protected Official Routes (`admin`)
- `POST /api/v1/regions` - Create new monitored hydrometric basin.
- `PUT /api/v1/regions/:id/weights` - Calibrate risk formula weights.
- `POST /api/v1/alerts/override` - Force-trigger or suppress regional alert with audit reason.
- `GET /api/v1/alerts/logs` - Audit notification dispatch history.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request or open an Issue for feature requests and bug reports.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

<div align="center">
  <sub>Built for Disaster Preparedness & Public Safety • JalRakshak Emergency Network © 2026</sub>
</div>
