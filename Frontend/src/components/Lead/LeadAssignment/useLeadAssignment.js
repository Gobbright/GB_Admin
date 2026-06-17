import { useState, useEffect } from "react";
import { fetchLeads, fetchManagerWork, assignLead } from "../utils/leadApi";
import { filterLeads, getAssignmentStatus } from "../utils/leadFilters";

export function useLeadAssignment() {
  const [leads, setLeads] = useState([]);
  const [workItems, setWorkItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [leadsData, workData] = await Promise.all([
        fetchLeads(),
        fetchManagerWork(),
      ]);
      setLeads(leadsData.leads || []);
      setWorkItems(workData.workItems || []);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  }

  const getFilteredLeads = () => {
    const filtered = filterLeads(leads, activeNav === "won" ? "won" : activeNav === "lost" ? "lost" : "all");

    if (activeNav === "assigned") {
      return filtered.filter(l => workItems.find(w => w.leadId === l._id && w.status === "assigned"));
    } else if (activeNav === "unassigned") {
      return filtered.filter(l => !workItems.find(w => w.leadId === l._id));
    } else if (activeNav === "completed") {
      return filtered.filter(l => workItems.find(w => w.leadId === l._id && w.status === "completed"));
    }

    return filtered;
  };

  const getLeadCounts = () => {
    const allLeads = filterLeads(leads, "all");
    return {
      all: allLeads.length,
      assigned: allLeads.filter(l => workItems.find(w => w.leadId === l._id && w.status === "assigned")).length,
      unassigned: allLeads.filter(l => !workItems.find(w => w.leadId === l._id)).length,
      completed: allLeads.filter(l => workItems.find(w => w.leadId === l._id && w.status === "completed")).length,
      lost: leads.filter(l => l.status === "lost").length,
      won: leads.filter(l => l.status === "closed").length,
    };
  };

  const handleAssignLead = async (lead, employeeId, notes) => {
    try {
      const result = await assignLead(lead, employeeId, notes);
      if (result.success) {
        await loadData();
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error assigning lead:", error);
      return false;
    }
  };

  return {
    leads: getFilteredLeads(),
    workItems,
    loading,
    activeNav,
    setActiveNav,
    leadCounts: getLeadCounts(),
    assignLead: handleAssignLead,
    reload: loadData,
    getAssignmentStatus: (leadId) => getAssignmentStatus(leadId, workItems),
  };
}
