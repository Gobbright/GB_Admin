# Standard Lead Format - Complete Reference

## 20-Column Standard Format

The system uses a standardized 20-column format across ALL features:
- **Add Lead Form**
- **Import Excel**
- **Export Excel**
- **Lead Database**

### Column Order (Exactly as shown everywhere)

| # | Column Name | Input Type | Example |
|---|---|---|---|
| 1 | **S.No** | Auto | 1, 2, 3... |
| 2 | **Date** | Calendar | 2026-06-12 |
| 3 | **Sales Executive** | Text | Thanga Durai |
| 4 | **Client Name** | Text | Meera Iyer |
| 5 | **Contact Person** | Text | Meera |
| 6 | **Contact Number** | Phone | 9876543210 |
| 7 | **Business Type** | Text | IT |
| 8 | **Business Name** | Text | Tech Solutions |
| 9 | **City** | Text | Chennai |
| 10 | **Address** | Text | 123 Anna Road |
| 11 | **Requirement** | Text | Website Development |
| 12 | **Meeting Date** | Calendar | 2026-06-10 |
| 13 | **Meeting Notes** | Text | Good response |
| 14 | **Next Meeting Date** | Calendar | 2026-06-20 |
| 15 | **Next Meeting Notes** | Text | Follow up on budget |
| 16 | **Lead Status** | Dropdown | new/contacted/qualified/negotiation/closed/lost |
| 17 | **Source By** | Text | LinkedIn |
| 18 | **Mail** | Email | meera@tech.com |
| 19 | **Google Map** | URL | https://maps.google.com/... |
| 20 | **Photo** | URL | https://example.com/photo.jpg |

---

## Add Lead Form Layout

### Form Display:
**Title:** "Add Lead" or "Edit Lead"

**Main Section - 20 Fields (5-column grid):**
```
Row 1: [Date] [Sales Executive] [Client Name] [Contact Person] [Contact Number]
Row 2: [Business Type] [Business Name] [City] [Address] [Requirement]
Row 3: [Meeting Date] [Meeting Notes] [Next Meeting Date] [Next Meeting Notes] [Lead Status]
Row 4: [Source By] [Mail] [Google Map] [Photo]
```

**Additional Section (4-column grid):**
```
Row 5: [State] [Area/Locality] [Contact Number 2] [Google Map URL 2] [Lead Value] [Assign Employee]
```

**Bottom Sections:**
- Custom Input (optional)
- Meetings (optional)

**Action Buttons:**
- Save Lead / Update Lead
- Cancel

---

## Import Excel Format

### File Requirements:
- Format: `.xlsx` (Excel)
- Columns: Exactly 20 columns in this order
- Header Row: Column names must match

### Column Headers (Exact names):
```
S.No | Date | Sales Executive | Client Name | Contact Person | Contact Number | Business Type | Business Name | City | Address | Requirement | Meeting Date | Meeting Notes | Next Meeting Date | Next Meeting Notes | Lead Status | Source By | Mail | Google Map | Photo
```

### Data Row Example:
```
1 | 2026-06-12 | Thanga Durai | Meera Iyer | Meera | 9876543210 | IT | Tech Solutions | Chennai | 123 Anna Road | Website Development | 2026-06-10 | Good response | 2026-06-20 | Follow up on budget | qualified | LinkedIn | meera@tech.com | https://maps.google.com/... | https://example.com/photo.jpg
```

### Import Steps:
1. Click "Import Excel" button
2. Select your .xlsx file
3. **Preview Table Shows:**
   - S.No (auto-numbered)
   - All 20 columns displayed horizontally
   - Each cell is editable
   - Dropdowns for Lead Status
   - Date pickers for date fields
   
4. Edit any data in preview if needed
5. Click "Save All" or "Save" per row
6. Confirmation message shows saved count

---

## Export Excel Format

### When You Export:
- All existing leads downloaded as `.xlsx`
- Format: Exactly 20 columns
- S.No: Auto-generated (1, 2, 3...)
- All dates: YYYY-MM-DD format
- Header row: Bold with dark background
- Frozen header row (sticky)
- Auto-filter enabled

### Exported File Preview:
```
| S.No | Date | Sales Executive | Client Name | Contact Person | ... |
|------|------|-----------------|------------|-----------------|-----|
| 1 | 2026-06-12 | Thanga Durai | Meera Iyer | Meera | ... |
| 2 | 2026-06-11 | Vignesh | John Smith | John | ... |
```

### You can:
- Edit the exported file
- Re-import it
- Share with team
- Archive for records

---

## Database Storage

### All 20 Fields Stored:
```
{
  sno: number,
  leadDate: "YYYY-MM-DD",
  assignedToName: string,
  leadName: string,
  contactPerson: string,
  phone: string,
  businessType: string,
  companyName: string,
  city: string,
  address: string,
  requirementDetails: string,
  nextMeetingDate: "YYYY-MM-DD",
  meetingNotes: string,
  lastFollowUpNote: string,
  status: string,
  sourceBy: string,
  email: string,
  googleMapUrl: string,
  profilePhoto: string,
  // Additional optional fields
  state: string,
  areaLocality: string,
  contactNumber2: string,
  googleMapUrl2: string,
  value: number
}
```

---

## Data Validation

### Required Fields:
- ✅ Client Name (must not be empty)

### Optional Fields:
- All other 19 fields are optional (can be empty)

### Format Rules:

| Field | Format | Notes |
|-------|--------|-------|
| Date fields | YYYY-MM-DD | 2026-06-12 |
| Phone fields | Digits | 9876543210 |
| Email | Valid email | user@example.com |
| URLs | Valid URL | https://... |
| Lead Status | Dropdown | Must be one of 6 options |
| Number | Numeric | 10000 |

### Allowed Lead Status Values:
1. **new** - Newly added lead
2. **contacted** - Already contacted
3. **qualified** - Lead is qualified
4. **negotiation** - In negotiation phase
5. **closed** - Deal closed
6. **lost** - Lost opportunity

---

## Workflow Example

### Adding a New Lead:

1. Click "New Lead" button
2. Fill form with 20 fields in order:
   - Date: 2026-06-12
   - Sales Executive: Thanga Durai
   - Client Name: Meera Iyer
   - Contact Person: Meera
   - Contact Number: 9876543210
   - ... (continue for all 20)
3. Click "Create" button
4. Lead saved to database
5. Can edit anytime with all 20 fields

### Importing Multiple Leads:

1. Prepare Excel with 20 columns
2. Click "Import Excel"
3. Select file
4. Review preview table (all 20 columns shown)
5. Edit data if needed
6. Click "Save All"
7. All leads import to database

### Exporting for Backup/Share:

1. Click "Export Leads"
2. Excel downloads (20 columns)
3. All leads included
4. Format ready for re-import
5. Share with team or archive

---

## Summary

✅ **Consistent Format** - Same 20 columns everywhere
✅ **Simple Fields** - Text, date, email, phone, dropdown
✅ **Add, Edit, Delete** - Full CRUD operations
✅ **Import/Export** - Excel compatible
✅ **Database Backed** - All data persisted
✅ **Flexible** - Most fields optional
✅ **Professional** - Formatted output for sharing

---

**Last Updated:** June 2026  
**Format Version:** 2.0  
**Status:** Production Ready
