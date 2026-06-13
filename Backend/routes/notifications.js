const router = require("express").Router();
const SalesNotification = require("../models/SalesNotification");
const { readAuthToken } = require("../utils/authToken");

function getEmployeeId(req) {
  const actor = readAuthToken(req);
  return String(actor?.employeeId || actor?.userId || req.headers["x-user-id"] || "").trim().toUpperCase();
}

function getEmployeeName(req) {
  const actor = readAuthToken(req);
  return String(actor?.name || req.headers["x-user-name"] || "").trim();
}

function getUserRole(req) {
  const actor = readAuthToken(req);
  return String(actor?.role || req.headers["x-user-role"] || "").trim().toLowerCase();
}

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function notificationScope(req) {
  const employeeId = getEmployeeId(req);
  const employeeName = getEmployeeName(req);
  const role = getUserRole(req);
  return {
    $or: [
      ...(employeeId ? [{ recipientId: employeeId }] : []),
      ...(role ? [{ recipientRole: role, recipientId: "" }] : []),
      ...(employeeName ? [{ executive: { $regex: escapeRegex(employeeName), $options: "i" } }] : []),
    ],
  };
}

// Get all notifications for the logged-in user
router.get("/", async (req, res) => {
  try {
    const employeeId = getEmployeeId(req);
    if (!employeeId) {
      return res.status(400).json({ success: false, message: "User not identified" });
    }

    const notifications = await SalesNotification.find(notificationScope(req))
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mark a single notification as read
router.patch("/:id/read", async (req, res) => {
  try {
    const notification = await SalesNotification.findOneAndUpdate(
      { _id: req.params.id, ...notificationScope(req) },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.json({ success: true, notification });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mark all notifications as read
router.patch("/read-all", async (req, res) => {
  try {
    if (!getEmployeeId(req)) {
      return res.status(400).json({ success: false, message: "User not identified" });
    }

    await SalesNotification.updateMany(
      { ...notificationScope(req), read: false },
      { read: true }
    );

    res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete a notification
router.delete("/:id", async (req, res) => {
  try {
    const notification = await SalesNotification.findOneAndDelete({
      _id: req.params.id,
      ...notificationScope(req),
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.json({ success: true, message: "Notification deleted" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create a notification (used internally when work is assigned)
router.post("/", async (req, res) => {
  try {
    const { executive, recipientId, recipientRole, title, message, clientName, areaLocality, visitId, type, link } = req.body;

    if ((!executive && !recipientId && !recipientRole) || !title) {
      return res.status(400).json({ success: false, message: "Recipient and title are required" });
    }

    const notification = new SalesNotification({
      executive,
      recipientId,
      recipientRole,
      senderId: getEmployeeId(req),
      type: type || "general",
      link: link || "",
      title,
      message: message || "",
      clientName: clientName || "",
      areaLocality: areaLocality || "",
      visitId: visitId || "",
      read: false,
      date: new Date().toISOString().slice(0, 10),
    });

    await notification.save();
    res.status(201).json({ success: true, notification });
  } catch (error) {
    console.error("Error creating notification:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
