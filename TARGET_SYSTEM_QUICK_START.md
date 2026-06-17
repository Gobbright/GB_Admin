# Target System - Quick Start

## ⚡ 30-Second Overview

Manager sets target for employee:
```
targetType: "converted"
targetAmount: 75000
↓
Automatic English name: "Deals Converted" ✅
No hardcoding needed
```

---

## 🎯 Quick API Reference

### Set Target
```bash
curl -X POST http://localhost:5001/api/target/set \
  -H "x-user-id: SALES001" \
  -d '{"employeeId":"GB2026001","targetType":"converted","targetAmount":75000}'

Response: targetTypeName: "Deals Converted" ✅
```

### Get Target Types
```bash
curl http://localhost:5001/api/target/types/list

Returns:
- 📍 Client Visits
- ✅ Deals Converted
- 📞 Follow-up Calls
- 📄 Proposals Sent
- 💰 Revenue Generated
- 🎯 Leads Qualified
- 👥 New Customers
- 🔄 Customer Retention
```

### Manager Dashboard
```bash
curl "http://localhost:5001/api/target/manager/dashboard?month=June%202026" \
  -H "x-user-id: SALES001"

Shows all employee targets with automatic English names
```

---

## 📊 Target Types Available

| Type | English Name |
|------|--------------|
| `visits` | Client Visits |
| `converted` | Deals Converted |
| `followups` | Follow-up Calls |
| `proposals` | Proposals Sent |
| `revenue` | Revenue Generated |
| `leads_qualified` | Leads Qualified |
| `customer_acquisition` | New Customers |
| `retention` | Customer Retention |

---

## ✨ Key Features

✅ **Automatic English names** - No hardcoding in database
✅ **Configuration-based** - Easy to add new types
✅ **Progress tracking** - Achievement vs target
✅ **Manager dashboard** - See all employee targets
✅ **Flexible** - Add new types without migrations

---

## 🔧 How Configuration Works

**File:** `Backend/utils/targetTypeConfig.js`

```javascript
TARGET_TYPES = {
  converted: {
    id: "converted",
    englishName: "Deals Converted",  // ← Automatic display
    description: "...",
    category: "conversion",
    unit: "deals",
    icon: "✅",
  }
}
```

When you set `targetType: "converted"`:
- Database stores ID: `"converted"`
- API returns: `"Deals Converted"` (from config)
- User sees: `"Deals Converted"` on frontend

**No need to update the model or database!**

---

## 📁 Files

- **Config:** `Backend/utils/targetTypeConfig.js`
- **Routes:** `Backend/routes/targetManagement.js`
- **Docs:** `ADVANCED_TARGET_SYSTEM.md` (full details)

---

## 🚀 Adding New Target Type

Just edit the config:

```javascript
// Before
const TARGET_TYPES = {
  visits: { ... },
  converted: { ... },
  // 8 types
};

// After
const TARGET_TYPES = {
  visits: { ... },
  converted: { ... },
  new_type: {
    id: "new_type",
    englishName: "New Type Name",
    description: "Description",
    category: "category",
    unit: "unit",
    icon: "📌",
  },
};
```

That's it! No database changes needed. ✅

---

## 📈 Example Workflow

### Morning: Manager sets target
```
POST /api/target/set
{
  "employeeId": "GB2026001",
  "targetType": "converted",      // Just the ID
  "targetAmount": 75000
}
↓
Response: "targetTypeName": "Deals Converted" ✅
Stored in DB: targetType = "converted"
```

### Afternoon: Update achievement
```
PATCH /api/target/achievement/123
{
  "achievedAmount": 32500
}
↓
Progress: 43.3% (32500/75000)
Status: in_progress
```

### Evening: Manager reviews
```
GET /api/target/manager/dashboard
↓
Shows:
  - GB2026001 | ✅ Deals Converted | 75000 | 32500 | 43.3%
  - GB2026002 | 📍 Client Visits | 50 | 18 | 36.0%
  - ...
```

All with automatic English names! ✅

---

## 🎓 Key Concept

**Configuration Over Hardcoding**

Instead of:
```javascript
// ❌ WRONG - Hardcoded in model
enum: ["Visits", "Converted", "Follow-ups", ...]
name = "Converted"  // Has to match enum exactly
```

We use:
```javascript
// ✅ RIGHT - Configuration file
TARGET_TYPES = {
  converted: {
    englishName: "Deals Converted"  // Automatic
  }
}
```

**Benefits:**
- Add types without database migration
- Easy to change display names
- Flexible, maintainable code
- Configuration drives behavior

---

## 📚 Full Details

See: `ADVANCED_TARGET_SYSTEM.md`

---

**Status:** ✅ Complete & Ready
**Approach:** Advanced (Configuration-based, not model-based)
