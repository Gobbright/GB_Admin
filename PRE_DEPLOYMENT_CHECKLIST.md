# 📋 Pre-Deployment Checklist

## Before Going Live to https://goadmin.gobrightglobal.com/

---

## ✅ Configuration Files (DONE)

- [x] Backend `.env` updated for production
  - NODE_ENV=production
  - PORT=5000
  - MONGODB_URI verified
  - CLIENT_ORIGINS=https://goadmin.gobrightglobal.com

- [x] Frontend `.env.production` created
  - VITE_ATTENDANCE_API_URL=https://goadmin.gobrightglobal.com/api
  - VITE_SHOW_DEMO_CREDENTIALS=false

- [x] Frontend `.env` kept for local development
  - VITE_ATTENDANCE_API_URL=http://localhost:5001/api
  - VITE_SHOW_DEMO_CREDENTIALS=true

---

## 🔐 Security & Credentials

### Current Status:
```
✓ MongoDB URL: Configured
✓ Super Admin Password: GBOwner@2025
✓ MongoDB User: GoBright_GB
✓ MongoDB Pass: Gobright123
```

### TODO Before Production:
- [ ] Change MongoDB password (in MongoDB Atlas & .env)
- [ ] Change Super Admin password (in database)
- [ ] Setup IP whitelisting in MongoDB Atlas
- [ ] Enable firewall on hosting
- [ ] Setup SSL/HTTPS certificate
- [ ] Configure backup strategy

---

## 📦 Build & Dependencies

### Backend:
```bash
cd Backend
npm install
# Verify all dependencies installed
ls node_modules | wc -l
```

Check:
- [ ] Express installed
- [ ] MongoDB driver installed
- [ ] bcryptjs installed
- [ ] CORS installed
- [ ] Multer installed

### Frontend:
```bash
cd Frontend
npm install
npm run build
```

Check:
- [ ] React installed
- [ ] Tailwind installed
- [ ] React Router installed
- [ ] `dist/` folder created
- [ ] No build errors

---

## 🗄️ Database Checks

### MongoDB Atlas Verification:
- [ ] Cluster is running
- [ ] Database `gobright` exists
- [ ] User `GoBright_GB` has permissions
- [ ] Network Access configured (IP whitelisted)
- [ ] Connection string verified

### Test Connection Locally:
```bash
mongosh "mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright"
show collections
```

Expected collections:
- [ ] employees
- [ ] useraccount
- [ ] attendance
- [ ] leads
- [ ] (others as needed)

---

## 🌐 Domain & DNS

### Frontend Domain:
- [ ] Domain: goadmin.gobrightglobal.com
- [ ] DNS A record points to hosting IP
- [ ] DNS propagated (test with `nslookup`)

### Backend Domain:
- [ ] Same domain (goadmin.gobrightglobal.com)
- [ ] API routes at `/api`
- [ ] DNS verified

### Verification:
```bash
nslookup goadmin.gobrightglobal.com
# Should return your hosting IP
```

---

## 🔒 SSL/HTTPS Certificate

- [ ] Let's Encrypt certificate installed
- [ ] Auto-renewal configured
- [ ] HTTPS redirect enabled
- [ ] Certificate not expired

### Generate Certificate:
```bash
sudo certbot --nginx -d goadmin.gobrightglobal.com
```

---

## 🚀 Hosting Platform Setup

### If Using VPS/cPanel:
- [ ] Node.js 18+ installed
- [ ] npm installed
- [ ] PM2 installed globally (`npm install -g pm2`)
- [ ] Nginx installed
- [ ] MongoDB connection accessible

### If Using Heroku:
- [ ] Account created
- [ ] App created
- [ ] Environment variables set
- [ ] Procfile configured

### If Using Netlify:
- [ ] GitHub repo connected
- [ ] Build settings configured
- [ ] Environment variables set

---

## 📝 Nginx Configuration (VPS Only)

Create `/etc/nginx/sites-available/goadmin`:

```nginx
server {
    listen 80;
    server_name goadmin.gobrightglobal.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name goadmin.gobrightglobal.com;

    ssl_certificate /etc/letsencrypt/live/goadmin.gobrightglobal.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/goadmin.gobrightglobal.com/privkey.pem;

    # Frontend
    location / {
        root /var/www/html;
        try_files $uri $uri/ /index.html;
        index index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable & test:
```bash
sudo ln -s /etc/nginx/sites-available/goadmin /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## ▶️ Backend Startup

### Option A: PM2 (Recommended)
```bash
cd /var/www/goadmin-api
pm2 start server.js --name "goadmin-api"
pm2 save
pm2 startup
```

### Option B: Direct Node
```bash
node server.js
```

### Option C: npm start
```bash
npm start
```

**Verify Backend Running:**
```bash
curl http://localhost:5000/api/health
# Should respond: {"status":"ok","service":"GoBright Admin API"}
```

---

## 🎨 Frontend Deployment

### Option A: VPS/cPanel
```bash
# Build
npm run build

# Copy to web root
cp -r dist/* /var/www/html/

# Set permissions
chmod -R 755 /var/www/html
```

### Option B: Netlify
```bash
# Push to GitHub
git push origin main

# Netlify auto-deploys
# Test: https://goadmin.gobrightglobal.com/
```

---

## 🧪 Testing Checklist

### Backend Health Check:
```bash
curl https://goadmin.gobrightglobal.com/api/health
```
Expected: `{"status":"ok","service":"GoBright Admin API"}`

### Frontend Loads:
```bash
curl https://goadmin.gobrightglobal.com/
```
Expected: HTML page (not error)

### Login Works:
- [ ] Navigate to https://goadmin.gobrightglobal.com/
- [ ] Select "Super Admin"
- [ ] Enter credentials
- [ ] Can login successfully

### Key Features Work:
- [ ] Dashboard loads
- [ ] Attendance page loads
- [ ] Can view employees
- [ ] Can view leads
- [ ] Can download reports

### Mobile Responsive:
- [ ] Works on phone
- [ ] Works on tablet
- [ ] No layout issues

---

## 📊 Performance & Monitoring

### Backend Monitoring:
```bash
pm2 monit
pm2 logs goadmin-api
```

### Frontend Monitoring:
- [ ] Page load time < 3 seconds
- [ ] No console errors
- [ ] No failed API requests

### Database Monitoring:
```bash
mongosh "mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright"
db.stats()
```

Check:
- [ ] Database size reasonable
- [ ] No connection errors
- [ ] Queries fast

---

## 🔄 Backup & Recovery

- [ ] MongoDB backup configured
- [ ] Automated daily backups enabled
- [ ] Backup tested (restore tested)
- [ ] Recovery procedure documented

### MongoDB Backup:
```bash
mongodump --uri "mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright"
```

---

## 📋 Final Checks

### Code Quality:
- [ ] No console.log in production code
- [ ] No hardcoded secrets
- [ ] Error handling in place
- [ ] CORS properly configured

### Dependencies:
- [ ] All vulnerabilities checked (`npm audit`)
- [ ] Dependencies up to date
- [ ] No unused packages

### Environment:
- [ ] Production .env configured
- [ ] Secrets not in git
- [ ] .gitignore includes .env

---

## ✨ Go-Live Checklist

Before clicking "Deploy":

- [ ] All configuration files updated
- [ ] Database credentials verified
- [ ] SSL certificate installed
- [ ] DNS configured
- [ ] Backend tested locally
- [ ] Frontend builds without errors
- [ ] All features tested
- [ ] Backups configured
- [ ] Monitoring setup
- [ ] Error logging enabled
- [ ] Security measures taken
- [ ] Load tested

---

## 🎉 Deployment Steps

```bash
# 1. Backend
cd Backend
pm2 start server.js --name "goadmin-api"

# 2. Frontend
cd Frontend
npm run build
cp -r dist/* /var/www/html/

# 3. Restart Nginx
sudo systemctl restart nginx

# 4. Test
curl https://goadmin.gobrightglobal.com/api/health
curl https://goadmin.gobrightglobal.com/

# 5. Monitor
pm2 logs goadmin-api
tail -f /var/log/nginx/error.log
```

---

## 📞 Troubleshooting

### If API responds 502:
```bash
pm2 status
pm2 logs goadmin-api
# Check: Backend running? Port correct? CORS correct?
```

### If Frontend blank:
```bash
# Check browser console for errors
# Verify .env.production correct
# Clear cache: Ctrl+Shift+Delete
# Rebuild: npm run build
```

### If Database error:
```bash
# Verify connection string
# Check MongoDB Atlas network access
# Verify user permissions
mongosh "mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/gobright"
```

---

## 📈 Post-Launch

- [ ] Monitor error logs daily
- [ ] Check database size weekly
- [ ] Backup verified monthly
- [ ] Security updates checked monthly
- [ ] Performance metrics tracked
- [ ] User feedback collected

---

**Status: Ready for Production! 🚀**

When all items checked, deployment is SAFE to proceed!
