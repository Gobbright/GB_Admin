import { useState } from "react";
import MyAttendancePage from "./MyAttendance/MyAttendancePage";
import TeamAttendancePage from "./TeamAttendancePage";

export default function ManagerAttendancePage() {
  const [activeTab, setActiveTab] = useState("team");

  return (
    <div>
      <div className="flex gap-4 mb-6 border-b">
        <button
          onClick={() => setActiveTab("team")}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === "team"
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Team Attendance
        </button>
        <button
          onClick={() => setActiveTab("my")}
          className={`px-6 py-3 font-semibold transition-colors ${
            activeTab === "my"
              ? "text-blue-600 border-b-2 border-blue-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          My Attendance
        </button>
      </div>

      {activeTab === "team" && <TeamAttendancePage />}
      {activeTab === "my" && <MyAttendancePage />}
    </div>
  );
}
