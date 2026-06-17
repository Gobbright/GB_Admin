const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function getAuthHeaders() {
  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  return {
    "Content-Type": "application/json",
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export async function bulkUpdateLeadsStatus(status, leadIds) {
  try {
    if (!status || !leadIds || leadIds.length === 0) {
      throw new Error("Status and lead IDs are required");
    }

    const response = await fetch(`${API}/leads/bulk/update-status`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, leadIds }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to update leads");
    }

    return data;
  } catch (error) {
    console.error("Bulk update error:", error);
    throw error;
  }
}

export async function bulkDeleteLeads(leadIds) {
  try {
    if (!leadIds || leadIds.length === 0) {
      throw new Error("Lead IDs are required");
    }

    const response = await fetch(`${API}/leads/bulk/delete-old`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ leadIds }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to delete leads");
    }

    return data;
  } catch (error) {
    console.error("Bulk delete error:", error);
    throw error;
  }
}

export async function deleteOldLeads(daysOld = 30) {
  try {
    const response = await fetch(`${API}/leads/bulk/delete-old`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ daysOld }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to delete old leads");
    }

    return data;
  } catch (error) {
    console.error("Delete old leads error:", error);
    throw error;
  }
}
