# GoBright Admin

GoBright attendance, employee, manager, sales lead, target, leave, payroll, and CRM workspace.

## Local development

```powershell
cd Backend
npm install
npm run dev
```

```powershell
cd Frontend
npm install
npm run dev
```

Frontend: `http://localhost:5174`

Backend health: `http://localhost:5001/api/health`

## Database snapshot

The current default database snapshot is stored in `Backend/backups/default-db-data.json`.

Refresh it intentionally with:

```powershell
cd Backend
npm run export:db
```

The live server does not overwrite this file during startup.

## Production

See `DEPLOYMENT.md`.

Live frontend: `https://goadmin.gobrightglobal.com`

Live backend health: `https://api-goadmin.gobrightglobal.com/api/health`
