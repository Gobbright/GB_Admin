import RoleWorkspace from "../../../../components/Shared/Layout/RoleWorkspace/RoleWorkspace";
import { adminConfig as managerConfig } from "./config";

export default function ManagerWorkspace() {
  return <RoleWorkspace config={managerConfig} />;
}
