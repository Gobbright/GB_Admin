import { API_BASE } from "./constants";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export async function fetchLeads(options = {}) {
  try {
    const params = new URLSearchParams();
    if (options.compact) params.set("compact", "true");
    const query = params.toString();
    const res = await fetch(`${API_BASE}/leads${query ? `?${query}` : ""}`, { headers: authHeaders() });
    return await res.json();
  } catch (error) {
    console.error("Error fetching leads:", error);
    throw error;
  }
}

export async function fetchLeadAssignees() {
  try {
    const res = await fetch(`${API_BASE}/leads/assignees/list`, { headers: authHeaders() });
    return await res.json();
  } catch (error) {
    console.error("Error fetching lead assignees:", error);
    throw error;
  }
}

export async function assignLead(lead, employeeId, notes) {
  try {
    const res = await fetch(`${API_BASE}/leads/assign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        leadIds: [lead._id],
        assignedTo: employeeId,
        notes,
      }),
    });
    return await res.json();
  } catch (error) {
    console.error("Error assigning lead:", error);
    throw error;
  }
}

export async function getTodaysAssignedLeads() {
  try {
    const res = await fetch(`${API_BASE}/leads/assigned-today`, {
      headers: authHeaders()
    });
    return await res.json();
  } catch (error) {
    console.error("Error fetching today's assignments:", error);
    throw error;
  }
}
