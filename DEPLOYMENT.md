# Production Deployment

Frontend domain: `https://goadmin.gobrightglobal.com`

Backend/API domain: `https://api-goadmin.gobrightglobal.com`

## Backend

1. Deploy the `Backend` directory to a Node.js host.
2. Set the root/build directory to `Backend`.
3. Set install command: `npm install`.
4. Set start command: `npm start`.
5. Add the values from `Backend/.env.example` to the host environment.
6. Set `NODE_ENV=production`.
7. Set `MONGODB_URI`, `CLIENT_ORIGINS=https://goadmin.gobrightglobal.com`, and a strong `OWNER_PASSWORD`.
8. Point DNS/CNAME for `api-goadmin.gobrightglobal.com` to the backend host.
9. Enable HTTPS for `api-goadmin.gobrightglobal.com`.
10. Keep `SEED_DEFAULT_ACCOUNTS=false` after preparing the live database.
11. Attach persistent storage for the `Backend/uploads` directory, or migrate uploads to object storage.

Required backend environment:

```env
NODE_ENV=production
PORT=5001
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER/gobright
CLIENT_ORIGINS=https://goadmin.gobrightglobal.com
OWNER_NAME=Super Admin
OWNER_PASSWORD=replace-with-a-strong-password
SEED_DEFAULT_ACCOUNTS=false
DB_STORAGE_LIMIT_MB=512
```

Health endpoint: `https://api-goadmin.gobrightglobal.com/api/health`

## Frontend

1. Deploy the `Frontend` directory to a static host.
2. Set the root/build directory to `Frontend`.
3. Set install command: `npm install`.
4. Set build command: `npm run build`.
5. Set output directory: `dist`.
6. Add `VITE_ATTENDANCE_API_URL=https://api-goadmin.gobrightglobal.com/api`.
7. Add `VITE_SHOW_DEMO_CREDENTIALS=false`.
8. Point DNS/CNAME for `goadmin.gobrightglobal.com` to the frontend host.
9. Enable HTTPS for `goadmin.gobrightglobal.com`.
10. Configure SPA fallback so unknown paths serve `index.html`.

Required frontend environment:

```env
VITE_ATTENDANCE_API_URL=https://api-goadmin.gobrightglobal.com/api
VITE_SHOW_DEMO_CREDENTIALS=false
```

## Post-Deploy Check

1. Open `https://api-goadmin.gobrightglobal.com/api/health`; it should return JSON with `status: "ok"`.
2. Open `https://goadmin.gobrightglobal.com`.
3. Log in and check one page that loads API data.
4. Test on mobile width or a phone: login, dashboard, menu/sidebar, one table page, and one form page.
5. If API calls fail in browser DevTools, check `CLIENT_ORIGINS` and confirm it exactly equals `https://goadmin.gobrightglobal.com`.

## Data

`Backend/backups/default-db-data.json` contains the final local default snapshot exported before deployment. Import or migrate it into the live MongoDB database before enabling users. Keep production database credentials only in the deployment platform's secret settings.
