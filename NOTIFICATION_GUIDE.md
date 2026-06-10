# 🔔 Notification System Guide

The GoBright app now includes a comprehensive notification system with visual toasts and sound alerts.

## Features

✅ **Toast Notifications** - Bottom-right corner notifications
✅ **Sound Effects** - Auto-play notification sounds
✅ **Multiple Types** - Success, Error, Warning, Info
✅ **Easy Integration** - Simple hooks and utilities
✅ **Customizable** - Control duration, message, type

---

## 1. Using the Hook (Recommended)

```jsx
import { useNotification } from "../hooks/useNotification";

export default function MyComponent() {
  const notify = useNotification();

  function handleSave() {
    try {
      // Your save logic
      notify.success("✓ Saved successfully!");
    } catch (error) {
      notify.error("✕ Failed to save");
    }
  }

  return <button onClick={handleSave}>Save</button>;
}
```

### Methods:
- `notify.success(message, duration?)` - Green success toast
- `notify.error(message, duration?)` - Red error toast
- `notify.warning(message, duration?)` - Yellow warning toast
- `notify.info(message, duration?)` - Blue info toast

---

## 2. Using Direct Functions

```jsx
import { 
  showSuccessToast, 
  showErrorToast, 
  showWarningToast, 
  showInfoToast 
} from "../components/Shared/UI/Toast";

// Show success with auto sound
showSuccessToast("✓ Operation successful!");

// Show error with custom duration (0 = no auto-close)
showErrorToast("✕ Something went wrong", 5000);

// Show warning
showWarningToast("⚠ Please review before saving");

// Show info
showInfoToast("ℹ This action is permanent");
```

---

## 3. Using SaveButton Component

Pre-built button with built-in notifications and sound:

```jsx
import SaveButton from "../components/Shared/UI/SaveButton";

export default function MyForm() {
  async function handleSave() {
    const res = await fetch("/api/save", {
      method: "POST",
      body: JSON.stringify({ /* data */ }),
    });
    if (!res.ok) throw new Error("Save failed");
  }

  return (
    <>
      <SaveButton 
        onClick={handleSave}
        label="Save Changes"
        successMessage="✓ Changes saved!"
        errorMessage="✕ Failed to save"
      />
    </>
  );
}
```

### SaveButton Props:
- `onClick` - Async function to execute on click
- `label` - Button label (default: "Save")
- `disabled` - Disable the button
- `variant` - "primary" | "success" | "secondary" (default: "primary")
- `size` - "sm" | "md" | "lg" (default: "md")
- `showNotification` - Show toast on success/error (default: true)
- `successMessage` - Success toast message
- `errorMessage` - Error toast message

---

## 4. Sound Effects

Sounds are auto-played with notifications. Types:
- **Success** - Pleasant 3-note chime (C-E-G)
- **Error** - Low buzzer tone
- **Warning** - Rising pitch beep

Manual sound play:
```jsx
window.playNotificationSound("success");  // Chime
window.playNotificationSound("error");    // Buzzer
window.playNotificationSound("warning");  // Beep
```

---

## 5. Customization

### Change Default Durations
In Toast.jsx, modify the duration parameter (in milliseconds):

```jsx
showSuccessToast("message", 5000);  // 5 seconds
showErrorToast("message", 0);       // Never auto-close
```

### Custom Toast Colors
Edit the `getColors()` function in Toast.jsx to change appearance.

### Disable Sound
Set audio context to null or check browser AudioContext support.

---

## 6. Real-World Examples

### Form Submission
```jsx
async function submitForm(data) {
  try {
    const res = await fetch("/api/form", { method: "POST", body: JSON.stringify(data) });
    const result = await res.json();
    
    if (result.success) {
      notify.success("✓ Form submitted successfully!");
      // Reset form
    } else {
      notify.error("✕ " + result.message);
    }
  } catch (e) {
    notify.error("✕ Network error");
  }
}
```

### File Upload
```jsx
async function uploadFile(file) {
  try {
    notify.info("Uploading file...");
    const formData = new FormData();
    formData.append("file", file);
    
    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    
    if (res.ok) {
      notify.success("✓ File uploaded successfully!");
    } else {
      notify.error("✕ Upload failed");
    }
  } catch (e) {
    notify.error("✕ " + e.message);
  }
}
```

### Data Delete
```jsx
function deleteItem(id) {
  if (!confirm("Are you sure?")) return;
  
  try {
    await fetch(`/api/items/${id}`, { method: "DELETE" });
    notify.success("✓ Item deleted successfully!");
    // Remove from list
  } catch (e) {
    notify.error("✕ Failed to delete");
  }
}
```

---

## 7. Emojis to Use in Messages

- ✓ Success/Checkmark
- ✕ Error/Close
- ⚠ Warning
- ℹ Info
- 💾 Save
- 📤 Upload
- 📥 Download
- 🔄 Sync/Refresh
- ⏳ Wait
- 🎉 Celebration

---

## 8. Browser Compatibility

✅ Chrome/Edge 14+
✅ Firefox 25+
✅ Safari 6+
✅ Opera 15+

Audio playback requires user interaction (click). If sound doesn't play initially, it will work after first user interaction with the page.

---

## 9. Integration Checklist

- [x] Toast container added to App.jsx
- [x] useNotification hook created
- [x] SaveButton component created
- [x] FileUploader integrated
- [x] AllLeads page uses notifications
- [x] Sound effects implemented

Ready to use! 🎉
