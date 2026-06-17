import { useEffect, useState } from "react";
import { assignLead, fetchLeads } from "../utils/leadApi";
import { filterLeads, getAssignmentStatus } from "../utils/leadFilters";

export function useLeadAssignment() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const leadsData = await fetchLeads();
      setLeads(leadsData.leads || []);
    } catch (error) {
      console.error("Error loading lead assignment data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignLead(lead, employeeId, notes) {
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
  }

  return {
    leads: filterLeads(leads, "assignable"),
    loading,
    assignLead: handleAssignLead,
    reload: loadData,
    getAssignmentStatus,
    filterLeads,
  };
}
