# 🚀 Quick Reference - Notifications & Saves

## One-Liners

### Show Success Toast
```jsx
import { showSuccessToast } from "components/Shared/UI/Toast";
showSuccessToast("✓ Done!");
```

### Use Notification Hook
```jsx
import { useNotification } from "hooks/useNotification";
const notify = useNotification();
notify.success("✓ Success!");
```

### Save Button
```jsx
<SaveButton onClick={yourAsyncFunction} label="Save" />
```

### File Uploader
```jsx
<FileUploader leadId={id} category="lead" onFileUploaded={handler} />
```

### Avatar
```jsx
<Avatar3D name="John Doe" size="lg" />
```

---

## Common Patterns

### Form Save
```jsx
const notify = useNotification();

async function submitForm() {
  try {
    const res = await fetch("/api/form", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const result = await res.json();
    
    if (result.success) {
      notify.success("✓ Saved successfully!");
    } else {
      notify.error("✕ " + result.message);
    }
  } catch (e) {
    notify.error("✕ " + e.message);
  }
}
```

### File Upload + Notification
```jsx
<FileUploader 
  leadId={lead._id}
  category="lead"
  onFileUploaded={(file) => {
    // File uploaded, notification auto-shown
  }}
/>
```

### Delete with Confirm
```jsx
if (!confirm("Delete?")) return;
try {
  await fetch(`/api/item/${id}`, { method: "DELETE" });
  notify.success("✓ Deleted!");
} catch (e) {
  notify.error("✕ " + e.message);
}
```

---

## Toast Types

| Type | Method | Color | Icon | Duration |
|------|--------|-------|------|----------|
| Success | `notify.success()` | 🟢 Green | ✓ | 3s |
| Error | `notify.error()` | 🔴 Red | ✕ | 3s |
| Warning | `notify.warning()` | 🟡 Yellow | ⚠ | 3s |
| Info | `notify.info()` | 🔵 Blue | ℹ | 3s |

---

## Icons to Use

**Success**: ✓ 💾 ✅ 🎉
**Error**: ✕ ✖️ ❌ 💥
**Warning**: ⚠ ⚡ 🔔
**Info**: ℹ 💡 📢
**Action**: 📤 📥 🔄 ⏳ 🔍

---

## All Imports

```jsx
// Notifications
import { 
  showSuccessToast, 
  showErrorToast, 
  showWarningToast, 
  showInfoToast 
} from "components/Shared/UI/Toast";

// Hook (preferred)
import { useNotification } from "hooks/useNotification";

// Components
import SaveButton from "components/Shared/UI/SaveButton";
import FileUploader from "components/Shared/UI/FileUploader";
import Avatar3D from "components/Shared/UI/Avatar3D";
import ToastContainer from "components/Shared/UI/Toast";
```

---

## Manual Sound

```jsx
// Play sound without toast
window.playNotificationSound("success");  // Chime
window.playNotificationSound("error");    // Buzzer
window.playNotificationSound("warning");  // Beep
```

---

## Keyboard Shortcuts (Future)

Future enhancement ideas:
- `Ctrl+S` / `Cmd+S` - Quick save
- `Escape` - Close toast
- `Enter` - Confirm action

---

**Status**: Ready to integrate everywhere! 🎉
