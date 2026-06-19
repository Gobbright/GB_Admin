import RoleWorkspace from "../../../components/Shared/Layout/RoleWorkspace/RoleWorkspace";
import { superAdminConfig } from "./config";

export default function SuperAdminWorkspace() {
  return <RoleWorkspace config={superAdminConfig} />;
}
