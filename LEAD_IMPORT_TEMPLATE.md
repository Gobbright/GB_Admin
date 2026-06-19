# Lead Import Template & Format Guide

## Standardized Lead Import/Export Format

The system now uses a standardized format for importing and exporting leads. All leads added through the UI or imported via Excel must follow this format.

### Column Structure (20 Columns)

| S.No | Column Name | Format | Required | Description |
|------|-------------|--------|----------|-------------|
| 1 | **S.No** | Number | No | Serial number (auto-generated on import) |
| 2 | **Date** | YYYY-MM-DD | Yes | Lead creation date |
| 3 | **Sales Executive** | Text | No | Employee name (must match system users) |
| 4 | **Client Name** | Text | Yes | Name of the client/lead |
| 5 | **Contact Person** | Text | No | Person's name to contact |
| 6 | **Contact Number** | Text | No | Primary phone number |
| 7 | **Business Type** | Text | No | Type of business (e.g., IT, Retail) |
| 8 | **Business Name** | Text | No | Company/organization name |
| 9 | **City** | Text | No | City where client is located |
| 10 | **Address** | Text | No | Full address of the client |
| 11 | **Requirement** | Text | No | Client's requirement details |
| 12 | **Meeting Date** | YYYY-MM-DD | No | Date of meeting |
| 13 | **Meeting Notes** | Text | No | Notes from the meeting |
| 14 | **Next Meeting Date** | YYYY-MM-DD | No | Scheduled next meeting date |
| 15 | **Next Meeting Notes** | Text | No | Notes for next meeting |
| 16 | **Lead Status** | Text | No | Lead status (new, contacted, qualified, negotiation, closed, lost) |
| 17 | **Source By** | Text | No | How the lead was sourced |
| 18 | **Mail** | Email | No | Email address of contact |
| 19 | **Google Map** | URL | No | Google Maps link to location |
| 20 | **Photo** | URL/Path | No | Profile photo URL or file path |

### Example Excel Row

```
S.No | Date       | Sales Executive | Client Name  | Contact Person | Contact Number | Business Type | Business Name      | City    | Address           | Requirement           | Meeting Date | Meeting Notes | Next Meeting Date | Next Meeting Notes | Lead Status | Source By  | Mail              | Google Map              | Photo
1    | 2026-06-12 | Thanga Durai    | Meera Iyer   | Meera          | 9876543210    | IT            | Tech Solutions     | Chennai | 123 Anna Road     | Website Development   | 2026-06-10   | Good response | 2026-06-20       | Follow up on budget   | qualified   | LinkedIn   | meera@tech.com    | https://maps.google... | photo_url
```

### UI Form Layout

#### "Add Lead" Form (New Lead Modal)

The form displays all 20 fields in a responsive 4-column grid:

**Row 1 - Basic Info:**
- Date (Calendar picker)
- Sales Executive (Text field)
- Client Name (Text field)
- Contact Person (Text field)

**Row 2 - Contact Details:**
- Contact Number (Phone field)
- Business Type (Text field)
- Business Name (Text field)
- City (Text field)

**Row 3 - Location:**
- Full Address (Text field)
- Area/Locality (Text field)
- State (Text field)
- Requirement (Text field)

**Row 4 - Meeting:**
- Meeting Date (Calendar picker)
- Meeting Notes (Text field)
- Next Meeting Notes (Text field)
- Source By (Text field)

**Row 5 - Digital:**
- Mail (Email field)
- Google Map URL (URL field)
- Google Map URL 2 (URL field)
- Photo URL (URL field)

**Row 6 - Additional:**
- Contact Number 2 (Phone field)
- Lead Value (Number field)
- Lead Status (Dropdown: new, contacted, qualified, negotiation, closed, lost)
- Assign Employee (Dropdown: Select employee or leave unassigned)

**Advanced Sections (if needed):**
- Custom Input (Title & Value pairs)
- Meetings (Title, Date, Notes)

### Import Instructions

1. **Download Template:** Export any existing leads to get the current format
2. **Fill Data:** Follow the column structure above
3. **Save Format:** Save as **.xlsx** (Excel) file
4. **Upload:** Use the "Import Excel" button in the Leads section
5. **Review:** Check the preview before saving individual rows

### Key Rules

✅ **Required Fields:**
- Date (YYYY-MM-DD format)
- Client Name

✅ **Optional Fields:**
- All other columns are optional
- Empty cells are allowed and will be saved as blank

✅ **Date Format:**
- Always use YYYY-MM-DD (ISO format)
- Example: 2026-06-12 (not 06/12/2026)

✅ **Sales Executive Matching:**
- Must match exact names in the system
- Current valid names: "Thanga Durai", "Vignesh"
- If not found, will be saved as unassigned

✅ **Status Values:**
- Valid options: new, contacted, qualified, negotiation, closed, lost
- Default: new (if left blank)

### Export Format

When you export leads from the system:
- All 20 columns will be included
- S.No will be auto-generated
- All existing data will be populated
- Date fields will be in YYYY-MM-DD format
- You can edit and re-import the exported file

### Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| "Lead Name Required" error | Check that column 4 (Client Name) has values |
| Date format error | Use YYYY-MM-DD format only |
| Unassigned leads | Sales Executive name doesn't match system |
| Missing columns | Ensure all 20 columns are present (empty is OK) |

### System Mapping

**Imported Excel Column → System Database Field**
- S.No → sno (auto-generated)
- Date → leadDate
- Sales Executive → assignedToName
- Client Name → leadName
- Contact Person → contactPerson
- Contact Number → phone
- Business Type → businessType
- Business Name → companyName
- City → city
- Address → address
- Requirement → requirementDetails
- Meeting Date → nextMeetingDate
- Meeting Notes → meetingNotes
- Next Meeting Date → nextMeetingDate
- Next Meeting Notes → lastFollowUpNote
- Lead Status → status
- Source By → sourceBy
- Mail → email
- Google Map → googleMapUrl
- Photo → profilePhoto

### Batch Import Process

1. **Prepare File** - Create Excel with all 20 columns (or as many as needed)
2. **Click Import** - "Import Excel" button in Leads section
3. **Select File** - Choose your .xlsx file
4. **Preview** - System shows table with all 20 columns editable
5. **Edit if Needed** - Modify data directly in preview table:
   - Click any cell to edit
   - Use dropdowns for Lead Status
   - Auto-calculate fields when needed
6. **Save Rows**:
   - **Option A:** "Save All" - Import all rows at once
   - **Option B:** "Save" - Import row by row to verify each
7. **Confirmation** - Visual feedback (green background for saved rows)
8. **Complete** - Success toast with count of imported leads

### Import Preview Table

The import preview shows a scrollable table with all 20 columns:

| Column | Editable | Input Type | Notes |
|--------|----------|-----------|-------|
| S.No | No | Auto | Automatically generated |
| Date | Yes | Date picker | Format: YYYY-MM-DD |
| Sales Executive | Yes | Text | Must match system employee name |
| Client Name | Yes | Text | Required field |
| Contact Person | Yes | Text | - |
| Contact Number | Yes | Phone | - |
| Business Type | Yes | Text | - |
| Business Name | Yes | Text | - |
| City | Yes | Text | - |
| Address | Yes | Text | - |
| Requirement | Yes | Text | - |
| Meeting Date | Yes | Date | Format: YYYY-MM-DD |
| Meeting Notes | Yes | Text | - |
| Next Meeting Notes | Yes | Text | - |
| Lead Status | Yes | Dropdown | new/contacted/qualified/negotiation/closed/lost |
| Source By | Yes | Text | - |
| Mail | Yes | Email | Must be valid email format |
| Google Map | Yes | URL | - |
| Photo | Yes | URL | - |
| Contact Number 2 | Yes | Phone | - |
| Lead Value | Yes | Number | Numeric value only |

### Support

For questions about the format, check the example row above or contact your administrator.

---
**Last Updated:** June 2026  
**Format Version:** 2.0  
**Compatible with:** GoBright Admin v1.0+
