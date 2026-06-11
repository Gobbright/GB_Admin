# GoBright Admin - Production Deployment Guide

## 📋 Pre-Deployment Checklist

### Frontend Domain: https://goadmin.gobrightglobal.com/
### Backend Domain: https://goadmin.gobrightglobal.com/
### Database: MongoDB Atlas (Cloud)

---

## ✅ Step 1: Backend Configuration (.env)

**Location:** `Backend/.env`

Update the file with production values:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright?appName=Cluster0
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
OWNER_NAME=Super Admin
OWNER_PASSWORD=GBOwner@2025
SEED_DEFAULT_ACCOUNTS=false
DB_STORAGE_LIMIT_MB=512
```

**Important Changes:**
- ✅ `NODE_ENV=production` (not development)
- ✅ `CLIENT_ORIGINS=https://goadmin.gobrightglobal.com` (HTTPS, no localhost)
- ✅ `SEED_DEFAULT_ACCOUNTS=false` (don't seed on production)
- ✅ `PORT=5000` (or any port your hosting allows)

---

## ✅ Step 2: Frontend Configuration

### File 1: `Frontend/.env.production`

Create a new file **Frontend/.env.production**:

```env
VITE_ATTENDANCE_API_URL=https://goadmin.gobrightglobal.com/api
VITE_SHOW_DEMO_CREDENTIALS=false
```

**Important:**
- Use HTTPS (not http)
- Point to your backend domain
- Disable demo credentials in production

### File 2: Update `Frontend/.env`

Keep local development config:

```env
VITE_ATTENDANCE_API_URL=http://localhost:5001/api
VITE_SHOW_DEMO_CREDENTIALS=true
```

### File 3: `Frontend/vite.config.js`

Keep as is (Vite will auto-select based on NODE_ENV):

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
})
```

---

## ✅ Step 3: Database Configuration

Your MongoDB is already configured for production:

```
URL: mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright?appName=Cluster0
```

**Verify in MongoDB Atlas:**
1. Go to https://www.mongodb.com/cloud/atlas
2. Login to your account
3. Verify cluster is running
4. Check Network Access allows your hosting IP
5. Verify database user has correct permissions

**To allow all IPs (for development):**
- Network Access → 0.0.0.0/0

**For Production (Secure):**
- Add your hosting server's IP address only

---

## 📦 Step 4: Backend Deployment

### Option A: Heroku / Railway / Render

**1. Push to Git**
```bash
cd Backend
git init
git add .
git commit -m "Production ready backend"
git remote add origin <your-repo>
git push -u origin main
```

**2. Set Environment Variables on Hosting:**
```
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright?appName=Cluster0
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
OWNER_NAME=Super Admin
OWNER_PASSWORD=GBOwner@2025
SEED_DEFAULT_ACCOUNTS=false
```

**3. Deploy**
- For Heroku: `git push heroku main`
- For Railway: Connect GitHub repo
- For Render: Connect GitHub repo

### Option B: VPS / cPanel / Direct Server

**1. SSH into server:**
```bash
ssh root@your-server-ip
```

**2. Install Node.js & npm:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**3. Install MongoDB Client (optional):**
```bash
npm install -g mongo-shell
```

**4. Clone your repository:**
```bash
cd /var/www
git clone <your-repo>
cd GB_Admin/Backend
```

**5. Install dependencies:**
```bash
npm install
```

**6. Create .env file:**
```bash
nano .env
# Paste production .env values
```

**7. Install PM2 (process manager):**
```bash
npm install -g pm2
```

**8. Start backend with PM2:**
```bash
pm2 start server.js --name "goadmin-api"
pm2 save
pm2 startup
```

**9. Setup Nginx as reverse proxy:**

Create `/etc/nginx/sites-available/goadmin-api`:

```nginx
server {
    listen 80;
    server_name goadmin.gobrightglobal.com;

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Enable it:
```bash
sudo ln -s /etc/nginx/sites-available/goadmin-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

**10. Setup SSL Certificate (Let's Encrypt):**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d goadmin.gobrightglobal.com
```

---

## 🎨 Step 5: Frontend Deployment

### Option A: Vercel / Netlify

**1. Build the project:**
```bash
cd Frontend
npm run build
```

**2. Deploy:**
- **Vercel:** `npm install -g vercel && vercel`
- **Netlify:** Connect GitHub repo in dashboard

**3. Set Environment Variables:**
```
VITE_ATTENDANCE_API_URL=https://goadmin.gobrightglobal.com/api
VITE_SHOW_DEMO_CREDENTIALS=false
```

### Option B: VPS / cPanel / Direct Server

**1. Build the project:**
```bash
cd /var/www/GB_Admin/Frontend
npm install
npm run build
```

**2. Copy dist folder to web root:**
```bash
cp -r dist/* /var/www/html/
```

**3. Configure Nginx for frontend:**

Update `/etc/nginx/sites-available/goadmin-api`:

```nginx
server {
    listen 80;
    server_name goadmin.gobrightglobal.com;

    # Frontend
    location / {
        root /var/www/html;
        try_files $uri $uri/ /index.html;
        index index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

**4. Restart Nginx:**
```bash
sudo systemctl restart nginx
```

---

## 🔍 Step 6: Verify Production Configuration

### Backend Test:
```bash
curl https://goadmin.gobrightglobal.com/api/health
```

Expected response:
```json
{
  "status": "ok",
  "service": "GoBright Admin API"
}
```

### Frontend Test:
```bash
curl https://goadmin.gobrightglobal.com/
```

Should return HTML page.

---

## 🐛 Common Production Issues & Fixes

### Issue 1: CORS Error
**Error:** `Access to XMLHttpRequest blocked by CORS`

**Fix:** Update `Backend/.env`
```
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
```

### Issue 2: Cannot connect to Database
**Error:** `MongoDB connection failed`

**Fix:**
1. Verify MongoDB Atlas cluster is running
2. Check network access settings (IP whitelisting)
3. Verify database credentials in .env
4. Test connection locally first

### Issue 3: API 404 Errors
**Error:** `/api/attendance/checkin → 404`

**Fix:**
1. Verify backend is running: `pm2 status`
2. Check Nginx proxy configuration
3. Verify CLIENT_ORIGINS in backend .env

### Issue 4: Blank Page on Frontend
**Error:** Blank white page loads

**Fix:**
1. Check browser console for errors
2. Verify VITE_ATTENDANCE_API_URL in build
3. Check that API is responding to frontend domain
4. Clear browser cache (Ctrl+Shift+Delete)

### Issue 5: Session/Auth Not Working
**Error:** Login fails or session expired

**Fix:**
1. Verify localStorage keys match (check App.jsx)
2. Clear sessionStorage and try again
3. Check that cookies are enabled
4. Verify backend returns auth token

---

## 📊 Step 7: Monitoring & Maintenance

### Check Backend Status:
```bash
pm2 status
pm2 logs goadmin-api
pm2 monit
```

### Check Database Connection:
```bash
mongosh "mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright"
```

### View Nginx Logs:
```bash
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log
```

### Restart Services:
```bash
pm2 restart all
sudo systemctl restart nginx
```

---

## 🔒 Step 8: Security Checklist

- [ ] Change MongoDB password (currently `Gobright123`)
- [ ] Change Super Admin password (currently `GBOwner@2025`)
- [ ] Enable SSL/HTTPS certificate
- [ ] Setup firewall rules
- [ ] Enable MongoDB IP whitelisting
- [ ] Setup backup for MongoDB
- [ ] Enable Node.js security headers
- [ ] Setup log rotation
- [ ] Regular security updates

---

## 📝 Deployment Checklist

- [ ] Backend .env configured for production
- [ ] Frontend .env.production created
- [ ] MongoDB connection verified
- [ ] CORS origins updated
- [ ] SSL certificate installed
- [ ] Backend deployed and running
- [ ] Frontend built and deployed
- [ ] Health check endpoints responding
- [ ] Login functionality working
- [ ] All features tested on production
- [ ] Backups configured
- [ ] Monitoring setup complete

---

## 🎯 Quick Summary

### Before Going Live:

**Backend (.env):**
```
NODE_ENV=production
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
MONGODB_URI=mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright?appName=Cluster0
```

**Frontend (.env.production):**
```
VITE_ATTENDANCE_API_URL=https://goadmin.gobrightglobal.com/api
VITE_SHOW_DEMO_CREDENTIALS=false
```

**Build & Deploy:**
```bash
# Backend
cd Backend && npm install && npm start

# Frontend
cd Frontend && npm install && npm run build
# Then copy dist folder to web root
```

**Test:**
```bash
curl https://goadmin.gobrightglobal.com/api/health
```

---

**Status: Ready for Production! 🚀**
