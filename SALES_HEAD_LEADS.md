# 💼 Sales Head Dashboard - All Leads Feature

## ✅ What Was Implemented

### **Sales Head → All Leads Page**
A complete lead management dashboard with:

✅ **View All Leads**
- List of all customer leads
- Search by lead name, company, contact person, or email
- Filter by status (new, contacted, qualified, negotiation, closed, lost)
- Click any lead to view details

✅ **Lead Details Panel**
- Lead name with 3D avatar
- Company name
- Contact person
- Email address
- Phone number
- Lead value (potential deal value)
- Lead ID
- Status badge (color-coded)
- Created date

✅ **Excel/PDF File Upload**
- Upload documents to each lead
- 5MB file size limit
- Supports PDF and Excel files
- Progress bar during upload
- Auto-notification + sound on success

✅ **File Management**
- View all files attached to a lead
- See file name, size, and type
- Download files anytime
- Files stored in database with URLs

✅ **Search & Filter**
- Real-time search across lead name, company, contact, email
- Filter by lead status
- Shows matching lead count

✅ **Statistics Dashboard**
- Total leads count
- New leads
- Contacted leads
- Qualified leads
- Closed deals

---

## 📍 Navigation Path

**Super Admin Dashboard** → **Sales Leads** → **All Leads**

Or directly: `/super-admin/workspace/sales-leads`

---

## 🎨 UI Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ 💼 All Sales Leads                                              │
│ Manage all customer leads and track their progress              │
├─────────────────────────────────────────────────────────────────┤
│ Total: 15 | New: 5 | Contacted: 4 | Qualified: 3 | Closed: 3   │
├─────────────────────────────────────────────────────────────────┤
│ Search: [Lead name, company...] [Status Filter ▼]              │
├──────────────────────────────┬─────────────────────────────────┤
│                              │                                 │
│ 📋 Leads (3)                 │ Lead Details                    │
│                              │ ─────────────────────────       │
│ ┌──────────────────────────┐ │ Company XYZ                    │
│ │ [Avatar] Acme Corp       │ │ John Doe (contact)             │
│ │ John Smith, 98765-43210  │ │ john@acme.com                  │
│ │ Status: Qualified        │ │ ₹500,000                       │
│ └──────────────────────────┘ │ Status: Qualified ✓            │
│                              │                                 │
│ ┌──────────────────────────┐ │ 📤 Upload Files               │
│ │ [Avatar] Tech Solutions  │ │ [Choose File Button]           │
│ │ Alice Brown, 87654-32109 │ │                                │
│ │ Status: New              │ │ 📁 Files (2)                  │
│ └──────────────────────────┘ │ • proposal.pdf (2.3 MB) 📥    │
│                              │ • clients.xlsx (1.1 MB) 📥    │
│ ┌──────────────────────────┐ │                                 │
│ │ [Avatar] Global Inc.     │ │                                 │
│ │ Bob Wilson, 76543-21098  │ │                                 │
│ │ Status: Contacted        │ │                                 │
│ └──────────────────────────┘ │                                 │
└──────────────────────────────┴─────────────────────────────────┘
```

---

## 💡 Key Features

### 1. **Search Functionality**
- Real-time search as you type
- Search across multiple fields:
  - Lead name
  - Company name
  - Contact person
  - Email address
- Shows filtered count

### 2. **Status Filter**
- All Status (show everything)
- New (not yet contacted)
- Contacted (initial contact made)
- Qualified (meets criteria)
- Negotiation (deal in progress)
- Closed (won the deal)
- Lost (deal lost)

### 3. **File Upload & Management**
- Upload multiple files per lead
- File types: PDF, Excel (xlsx, xls, csv)
- Max 5MB per file
- Files stored with:
  - File name
  - File size
  - Upload date
  - File URL in database
  - File type indicator

### 4. **Lead Statistics**
- Total leads count
- Breakdown by status
- Quick overview cards

### 5. **Visual Design**
- 3D colorful avatars for each lead
- Color-coded status badges
- Clean, modern interface
- Responsive on mobile
- Smooth animations

---

## 🚀 How to Use

### **View All Leads**
1. Go to Super Admin Dashboard
2. Click "Sales Leads" in sidebar
3. Click "All Leads"
4. See list of all leads with status

### **Search for a Lead**
1. Type in search box: "lead name, company, contact, or email"
2. List updates in real-time
3. Shows matching leads count

### **Filter by Status**
1. Click "All Status" dropdown
2. Select desired status
3. List shows only leads with that status
4. Combine with search for power filtering

### **View Lead Details**
1. Click any lead in the list
2. Details panel appears on right
3. Shows all lead information
4. Shows attached files

### **Upload Files to a Lead**
1. Click on lead to view details
2. Scroll to "📤 Upload Files" section
3. Click "Upload File" button
4. Select PDF or Excel file (max 5MB)
5. File uploads automatically
6. Green notification shows success
7. File appears in "📁 Files" section

### **Download Files**
1. In lead details, scroll to "📁 Files"
2. Click "📥" icon next to file
3. File downloads automatically

### **Mobile Usage**
1. Search/filter at top
2. Leads list scrolls horizontally
3. Click lead to see details below
4. Details panel scrollable

---

## 📁 Files Created/Modified

### Created:
**`Frontend/src/components/Shared/Features/Sales/SalesHeadLeads.jsx`**
- Complete Sales Head leads dashboard
- Search functionality
- Status filtering
- File upload integration
- Responsive design

### Modified:
**`Frontend/src/components/SuperAdmin/config.js`**
- Added "Sales Leads" section
- Added "All Leads" menu item
- Linked to sales-head-leads page

**`Frontend/src/App.jsx`**
- Added SalesHeadLeadsPage import
- Added route handler for sales-head-leads

---

## 📊 Data Structure

### Lead Fields Displayed:
```javascript
{
  _id: "mongo_id",
  leadId: "LEAD123456",        // Unique ID
  leadName: "Company XYZ",      // Lead name
  companyName: "ABC Corp",      // Company
  contactPerson: "John Doe",    // Contact name
  email: "john@abc.com",        // Email address
  phone: "+91 98765 43210",     // Phone
  status: "qualified",          // Lead status
  value: 50000,                 // Deal value
  files: [{ _id, fileName, fileUrl }],  // Attached files
  createdAt: "2026-06-10"       // Creation date
}
```

### File Fields:
```javascript
{
  _id: "file_id",
  fileName: "proposal.pdf",     // Name with extension
  fileType: "pdf",              // pdf, excel, image
  fileSize: 2400000,            // Bytes (for KB/MB conversion)
  fileUrl: "/api/uploads/download/filename",  // DB stored URL
  uploadedAt: "2026-06-10"      // Upload date
}
```

---

## 🔧 Technical Details

### API Endpoints Used:
```
GET    /api/leads                    - Get all leads
GET    /api/leads/:id                - Get lead details
POST   /api/uploads                  - Upload file
GET    /api/uploads/download/:file   - Download file
```

### Component Features:
- **useState**: leads, selectedLead, searchQuery, filterStatus, loading
- **useMemo**: filteredLeads (filters by search + status)
- **useEffect**: Fetch leads on mount, update selected when list changes
- **FileUploader**: Child component for file handling
- **Avatar3D**: Colorful lead avatars

### Search Implementation:
- Real-time filtering
- Case-insensitive
- Searches: leadName, companyName, contactPerson, email
- Shows count of matching leads

### Status Filter:
- Dropdown select
- Combined with search
- Color-coded display

---

## 🎨 Color Coding

### Status Colors:
| Status | Color | Use |
|--------|-------|-----|
| New | Blue | Not yet contacted |
| Contacted | Purple | Initial contact made |
| Qualified | Amber | Meets criteria |
| Negotiation | Orange | Deal in progress |
| Closed | Green | Deal won |
| Lost | Red | Deal lost |

### File Icons:
- 📄 **PDF**: Red text
- 📊 **Excel**: Green text
- 📎 **Other**: Gray text

---

## ⚙️ Configuration

### Change Default Filter:
In component, modify:
```jsx
const [filterStatus, setFilterStatus] = useState("all");
```

### Change File Size Limit:
In `FileUploader.jsx`, line ~16:
```jsx
if (file.size > 5 * 1024 * 1024) {  // Change 5MB limit
```

### Add More Status Options:
In component, modify statusColors object:
```jsx
const statusColors = {
  new: "...",
  contacted: "...",
  // Add more statuses here
};
```

---

## 📱 Mobile Responsive

✅ **Mobile (< 640px)**
- Single column layout
- Search/filter stacked
- Leads list full width
- Details scroll below leads
- Touchable buttons

✅ **Tablet (640px - 1024px)**
- Two column layout begins
- Search/filter side by side
- Proportional widths

✅ **Desktop (> 1024px)**
- Full two-column layout
- Leads sidebar (350px)
- Details panel (400px)
- Content flexible

---

## 🧪 Testing Checklist

- [ ] Load page - see all leads list
- [ ] See stats (Total, New, Contacted, etc.)
- [ ] Search by lead name - updates in real-time
- [ ] Search by company - filters correctly
- [ ] Search by contact person - works
- [ ] Search by email - works
- [ ] Filter by status - shows only that status
- [ ] Combine search + filter - both work together
- [ ] Click lead - details appear on right
- [ ] Upload PDF file - progress shows, success notification
- [ ] Upload Excel file - works, shows in files list
- [ ] Try file > 5MB - error notification
- [ ] Download file - opens/downloads correctly
- [ ] Mobile view - responsive layout
- [ ] Scroll leads - all appear
- [ ] Empty state - shows message when no leads match

---

## 🔄 Data Flow

```
1. Page loads → fetchLeads()
           ↓
2. GET /api/leads → Response with all leads
           ↓
3. setLeads(data) → Store in state
           ↓
4. filteredLeads useMemo → Filter by search + status
           ↓
5. Render filtered leads in list
           ↓
6. User clicks lead → setSelectedLead()
           ↓
7. Show lead details on right panel
           ↓
8. User uploads file → FileUploader component
           ↓
9. POST /api/uploads → File stored
           ↓
10. File added to lead.files array
           ↓
11. Refresh selectedLead → Show new file in list
```

---

## 🎯 Next Steps (Optional)

- [ ] Add "Create New Lead" button
- [ ] Edit lead details
- [ ] Change lead status
- [ ] Add notes/comments to lead
- [ ] Set follow-up reminders
- [ ] Export leads as CSV
- [ ] Email lead details
- [ ] Activity timeline per lead
- [ ] Lead priority levels
- [ ] Multiple file upload

---

## ✨ What Makes This Special

1. **Smart Search** - Search across 4 fields simultaneously
2. **Status Filtering** - Color-coded, easy to identify
3. **File Management** - Upload, download, organize per lead
4. **Real-time Updates** - See changes instantly
5. **Mobile Friendly** - Works great on phones/tablets
6. **Visual Avatars** - Easy to recognize leads at a glance
7. **Statistics** - Quick overview of pipeline
8. **Database URLs** - Files stored securely with URLs in DB

---

## ✅ Status: COMPLETE & READY

The Sales Head dashboard is fully implemented with:
- ✓ All leads viewing
- ✓ Search & filter functionality
- ✓ Lead details display
- ✓ File upload (PDF & Excel)
- ✓ File management
- ✓ Responsive design
- ✓ Notification feedback
- ✓ Database integration

**Ready to use immediately!** 🎉

Navigate to: **Super Admin → Sales Leads → All Leads**
