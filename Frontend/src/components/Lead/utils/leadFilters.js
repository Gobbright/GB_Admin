// Filter logic for leads
export function filterLeads(leads, statusFilter) {
  if (statusFilter === "all") {
    return leads.filter(l => l.status !== "lost" && l.status !== "closed");
  } else if (statusFilter === "lost") {
    return leads.filter(l => l.status === "lost");
  } else if (statusFilter === "won") {
    return leads.filter(l => l.status === "closed");
  }
  return leads;
}

export function getAssignmentStatus(leadId, workItems) {
  const work = workItems.find(w => w.leadId === leadId);
  if (!work) return { status: "Unassigned", assignedTo: "-" };
  return {
    status: work.status === "completed" ? "✅ Completed" : "⏳ Assigned",
    assignedTo: work.assignedTo,
  };
}
