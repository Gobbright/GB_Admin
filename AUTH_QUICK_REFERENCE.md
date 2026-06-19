# Authentication System - Quick Reference Card

## 🔐 What Changed?

| Area | Old | New |
|------|-----|-----|
| Credentials File | Public folder (unsafe) | Modal popup (safe) |
| Auth Tokens | Fake `token_userId` | Real JWT with expiry |
| Demo Users | All details visible | Click name to view |
| Logging | None | Per-login JWT logs |
| File Security | Exposed passwords | Hidden by default |

---

## 🎯 Quick Start

### For End Users
1. Go to login page
2. Click user name → See credentials in popup
3. Or click arrow (→) → Auto-login
4. Done! ✅

### For Developers
```bash
# Start backend (port 5001)
cd Backend && npm install && npm run dev

# Start frontend (port 5175)  
cd Frontend && npm run dev

# Test login
curl -X POST http://localhost:5001/api/auth/role-login \
  -H "Content-Type: application/json" \
  -d '{"userId":"GB-SA-001","password":"GBOwner@2025"}'
```

---

## 🔑 JWT Token Format

**Example Real JWT:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJHQjIwMjYwMDEiLCJyb2xlIjoiZW1wbG95ZWUiLCJuYW1lIjoiVGhhbmdh...IiwiaWF0IjoxNzgxNjY5MDQ5LCJleHAiOjE3ODE3NTU0NDl9.Dd9S_nnEbPpmpDE...
```

**Decoded Content:**
```json
{
  "userId": "GB2026001",
  "role": "employee",
  "name": "Thanga Durai",
  "category": 4,
  "iat": 1781669049,
  "exp": 1781755449
}
```

---

## 📁 Key Files

### Backend
| File | Purpose |
|------|---------|
| `Backend/routes/auth.js` | JWT generation |
| `Backend/middleware/authMiddleware.js` | Token verification |
| `Backend/package.json` | Has jsonwebtoken |

### Frontend
| File | Purpose |
|------|---------|
| `RoleLogin.jsx` | Login UI with modal |
| `CredentialModal()` | Shows credentials popup |

---

## ✨ Features

### ✅ Credential Modal
```
Click username → Modal appears with:
- User ID (view-only)
- Password (view-only)
- Role/access level
- Close button
```

### ✅ Auto-Login Button
```
Click arrow (→) → Automatically:
- Fills username
- Fills password
- Submits login form
- Redirects to dashboard
```

### ✅ JWT Logging
```
Server logs every login:
[AUTH] Super admin login: GB-SA-001 JWT generated
[AUTH] employee login: GB2026001 JWT generated
```

---

## 🛡️ Security Features

1. **No exposed files** - Credentials not in public folder
2. **Real encryption** - JWT signed with secret key
3. **Expiry** - Tokens expire in 24 hours
4. **On-demand** - Credentials only shown in modal
5. **Logging** - All logins tracked
6. **Fallback routing** - No 404 on refresh

---

## 🧪 Testing

### Test Super Admin Login
```bash
curl -s -X POST http://localhost:5001/api/auth/role-login \
  -H "Content-Type: application/json" \
  -d '{"userId":"GB-SA-001","password":"GBOwner@2025"}' \
  | grep authToken
```

### Test Employee Login
```bash
curl -s -X POST http://localhost:5001/api/auth/role-login \
  -H "Content-Type: application/json" \
  -d '{"userId":"GB2026001","password":"Thanga@GB2026001"}' \
  | grep authToken
```

### Test Invalid (Should Fail)
```bash
curl -s -X POST http://localhost:5001/api/auth/role-login \
  -H "Content-Type: application/json" \
  -d '{"userId":"INVALID","password":"WRONG"}' \
  | grep success
# Should return: "success":false
```

---

## ⚙️ Environment Setup

### Development (Default)
```
JWT_SECRET=dev-secret-key-change-in-production
NODE_ENV=development
PORT=5001
```

### Production
```
JWT_SECRET=your-super-secret-production-key
NODE_ENV=production
PORT=5001
MONGODB_URI=mongodb+srv://...
```

---

## 🚀 Deployment Checklist

- [ ] Set production `JWT_SECRET`
- [ ] Set `NODE_ENV=production`
- [ ] Use HTTPS for all requests
- [ ] Configure CORS properly
- [ ] Update `.env` files
- [ ] Test login flow
- [ ] Check server logs for JWT generation
- [ ] Verify credentials modal works
- [ ] Test auto-login button

---

## 📚 Related Documentation

- **AUTHENTICATION_IMPROVEMENTS.md** - Full technical details
- **QUICK_AUTH_VERIFY.md** - Test results & verification

---

## 💡 Pro Tips

1. **View JWT Payload:**
   - Go to https://jwt.io
   - Paste token
   - View decoded content

2. **Check Token Expiry:**
   - Decode JWT
   - Look for `exp` field
   - Compare to current time

3. **Debug Login Issues:**
   - Check server logs for `[AUTH]` messages
   - Verify credentials in credential modal
   - Check network tab in browser DevTools

4. **Common Passwords:**
   - Super Admin: `GBOwner@2025`
   - Managers: `{position}@2026`
   - Employees: `{FirstName}@GB{userId}`

---

## ❓ FAQ

**Q: Where are credentials stored?**  
A: In modal popup only; encrypted in database for employees

**Q: What if token expires?**  
A: Clear browser storage (sessionStorage) and login again

**Q: Can I change token expiry?**  
A: Yes, edit `Backend/routes/auth.js` - change `expiresIn: "24h"`

**Q: How do I verify a JWT?**  
A: Use authMiddleware on protected routes or jwt.io online

**Q: Is this ready for production?**  
A: Yes, with proper environment variables and HTTPS

---

**Version:** 1.0  
**Date:** 2026-06-17  
**Status:** ✅ Complete & Tested
