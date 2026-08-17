# JalRakshak Production Deployment Guide

This guide details how to deploy **JalRakshak** to production using 100% free or cloud hosting.

---

## Architecture Overview
- **Frontend**: React 18 + Vite + Leaflet Maps + Tailwind CSS (Deployable to **Vercel**, **Netlify**, or **Render**)
- **Backend**: Node.js + Express + TypeScript + SQLite / Open-Meteo + Web Push + SMS Gateway (Deployable to **Render**, **Railway**, **Fly.io**, or **AWS/VPS**)

---

## Option 1: Deploying to Render.com (Recommended Free Full-Stack Deployment)

### Step 1: Push Code to GitHub
1. Create a GitHub repository (e.g. `jalrakshak-flood-warning`).
2. Commit and push your code:
   ```bash
   git init
   git add .
   git commit -m "Deploying JalRakshak Flood Early Warning System"
   git remote add origin https://github.com/yourusername/jalrakshak.git
   git branch -M main
   git push -u origin main
   ```

### Step 2: Deploy Backend Server to Render
1. Go to [https://dashboard.render.com](https://dashboard.render.com) and click **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Set the following settings:
   - **Name**: `jalrakshak-server`
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
4. Add **Environment Variables**:
   - `PORT`: `5000`
   - `JWT_SECRET`: `your_random_production_jwt_secret`
   - *(Optional)* `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
   - *(Optional)* `FAST2SMS_API_KEY`
5. Click **Create Web Service**. Copy your backend URL (e.g., `https://jalrakshak-server.onrender.com`).

### Step 3: Deploy Frontend Client to Vercel / Render
1. In `client/vite.config.ts`, set the production API base URL or environment variable `VITE_API_URL`.
2. Go to [https://vercel.com](https://vercel.com) -> **Add New Project**.
3. Import your GitHub repository:
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**. Your JalRakshak portal is now live with an SSL HTTPS domain (e.g. `https://jalrakshak.vercel.app`)!

---

## Option 2: Deploying to VPS / Cloud Server (DigitalOcean / AWS / Linode)

### 1. Server Setup (Ubuntu 22.04 LTS)
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nodejs npm nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

### 2. Run Application with PM2
```bash
cd /var/www/jalrakshak/server
npm install
npm run build
pm2 start dist/index.js --name "jalrakshak-backend"
pm2 save
pm2 startup
```

### 3. Nginx Reverse Proxy Configuration (`/etc/nginx/sites-available/jalrakshak`)
```nginx
server {
    server_name yourdomain.com www.yourdomain.com;

    location / {
        root /var/www/jalrakshak/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 4. Enable SSL HTTPS Certificate
```bash
sudo ln -s /etc/nginx/sites-available/jalrakshak /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## Live Monitoring & SSL Verification
Once deployed, your live JalRakshak deployment will feature:
- 🔒 **HTTPS SSL Encryption**
- 🗺️ **Global Hydrometric Risk Mapping**
- 🚨 **Instant Web Push Notifications & Audio Sirens**
- 📱 **SMS Gateway & Alert Subscriptions**
