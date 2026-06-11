# Production Deployment

## Backend

1. Deploy the `Backend` directory to a Node.js host.
2. Add the values from `Backend/.env.example` to the host environment.
3. Set `NODE_ENV=production`.
4. Set `MONGODB_URI`, `CLIENT_ORIGINS`, and a strong `OWNER_PASSWORD`.
5. Keep `SEED_DEFAULT_ACCOUNTS=false` after preparing the live database.
6. Attach persistent storage for the `Backend/uploads` directory, or migrate uploads to object storage.
7. Start with `npm start`.

Health endpoint: `/api/health`

## Frontend

1. Set `VITE_ATTENDANCE_API_URL` to the public backend URL ending in `/api`.
2. Keep `VITE_SHOW_DEMO_CREDENTIALS=false`.
3. Run `npm run build`.
4. Deploy `Frontend/dist` to a static host.
5. Configure SPA fallback so unknown paths serve `index.html`.

## Data

`Backend/backups/default-db-data.json` contains the final local default snapshot exported before deployment. Import or migrate it into the live MongoDB database before enabling users. Keep production database credentials only in the deployment platform's secret settings.
