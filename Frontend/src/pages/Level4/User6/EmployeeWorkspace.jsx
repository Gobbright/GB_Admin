import RoleWorkspace from "../../../components/Shared/Layout/RoleWorkspace/RoleWorkspace";
import { employeeConfig } from "./config";

export default function EmployeeWorkspace() {
  return <RoleWorkspace config={employeeConfig} />;
}
