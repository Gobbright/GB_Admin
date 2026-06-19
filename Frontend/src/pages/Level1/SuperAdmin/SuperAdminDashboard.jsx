import UnifiedDashboard from "../../../components/Shared/Dashboard/UnifiedDashboard";

/**
 * Super Admin Dashboard Page
 * Shows company-wide overview with attendance, work, and leave management
 */
export default function SuperAdminDashboard() {
  return <UnifiedDashboard userRole="super_admin" />;
}
