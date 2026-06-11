# 🚀 Quick Start - Production Deployment

## 3 Simple Steps to Go Live

---

## Step 1️⃣: Verify Configuration Files

### ✅ Backend Configuration
**File:** `Backend/.env`

```bash
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright?appName=Cluster0
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
OWNER_NAME=Super Admin
OWNER_PASSWORD=GBOwner@2025
SEED_DEFAULT_ACCOUNTS=false
DB_STORAGE_LIMIT_MB=512
```

### ✅ Frontend Configuration
**File:** `Frontend/.env.production`

```bash
VITE_ATTENDANCE_API_URL=https://goadmin.gobrightglobal.com/api
VITE_SHOW_DEMO_CREDENTIALS=false
```

---

## Step 2️⃣: Build & Prepare for Hosting

### Backend Build:
```bash
cd Backend
npm install
npm run build # (if you have a build script)
```

### Frontend Build:
```bash
cd Frontend
npm install
npm run build
```

This creates:
- `Backend/` folder with Node.js app
- `Frontend/dist/` folder with static files

---

## Step 3️⃣: Deploy to Hosting

### For VPS/cPanel (Recommended):

**A. Upload Backend:**
1. SSH into server: `ssh root@your-server-ip`
2. Upload `/Backend` folder to `/var/www/goadmin-api/`
3. Install dependencies: `npm install`
4. Start with PM2: `pm2 start server.js`

**B. Upload Frontend:**
1. Build: `npm run build` in `Frontend/`
2. Upload `dist/` contents to `/var/www/html/`
3. Configure Nginx (see DEPLOYMENT_GUIDE.md)

### For Heroku/Railway:
1. Connect GitHub repo
2. Set environment variables in dashboard
3. Deploy (auto-deploy on git push)

### For Netlify (Frontend only):
1. Connect GitHub repo
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Set environment variables

---

## ✅ Verification Checklist

### Test Backend:
```bash
curl https://goadmin.gobrightglobal.com/api/health
```

Response should be:
```json
{"status":"ok","service":"GoBright Admin API"}
```

### Test Frontend:
Open in browser:
```
https://goadmin.gobrightglobal.com/
```

Should show login page.

### Test Login:
1. Go to login page
2. Select "Super Admin"
3. Login with credentials (check DEPLOYMENT_GUIDE.md)

---

## 🔧 Common Errors & Fixes

| Error | Fix |
|-------|-----|
| CORS Error | Update `CLIENT_ORIGINS` in Backend .env |
| Cannot connect to API | Verify MongoDB connection & Nginx proxy |
| Blank page loads | Clear browser cache, check console |
| Login fails | Verify backend is running (`pm2 status`) |
| 404 on API routes | Check Nginx configuration |

---

## 📞 Support Commands

```bash
# Check backend status
pm2 status

# View backend logs
pm2 logs goadmin-api

# Restart backend
pm2 restart goadmin-api

# Check Nginx
sudo systemctl status nginx

# View Nginx logs
tail -f /var/log/nginx/error.log
```

---

## 🎯 Summary

**Config Files Updated:**
- ✅ `Backend/.env` → Production ready
- ✅ `Frontend/.env.production` → Production ready

**What to do:**
1. Build both (npm run build)
2. Upload to hosting
3. Configure Nginx (if VPS)
4. Test endpoints
5. Go live! 🚀

**Database:** Already configured
**Domains:** Already configured
**SSL/HTTPS:** Setup with Let's Encrypt

---

**Read DEPLOYMENT_GUIDE.md for detailed steps!**
