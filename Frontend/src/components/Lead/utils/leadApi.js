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

export async function fetchLeads() {
  try {
    const res = await fetch(`${API_BASE}/leads`, { headers: authHeaders() });
    return await res.json();
  } catch (error) {
    console.error("Error fetching leads:", error);
    throw error;
  }
}

export async function fetchManagerWork() {
  try {
    const res = await fetch(`${API_BASE}/work/manager/assigned`, { headers: authHeaders() });
    return await res.json();
  } catch (error) {
    console.error("Error fetching manager work:", error);
    throw error;
  }
}

export async function assignLead(lead, employeeId, notes) {
  try {
    const res = await fetch(`${API_BASE}/work/assign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        title: `Lead: ${lead.companyName || lead.leadName}`,
        description: `Lead Assignment\n\nCompany: ${lead.companyName}\nContact: ${lead.phone}\nLocation: ${lead.city || "-"}\nRequirements: ${lead.requirementDetails || "-"}\nMeeting Date: ${lead.requiredMeetingDate || "-"}\nFollowUp: ${lead.lastFollowUpNote || "-"}\n\nManager Notes: ${notes}`,
        assignedTo: employeeId,
        priority: "high",
        dueDate: new Date().toISOString().split("T")[0],
        leadId: lead._id,
      }),
    });
    return await res.json();
  } catch (error) {
    console.error("Error assigning lead:", error);
    throw error;
  }
}
