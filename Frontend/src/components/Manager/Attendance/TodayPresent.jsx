import { useOutletContext, useNavigate } from "react-router-dom";
import { exportCSV, fT, fM, workMins, statusLabel } from "../Common/attendanceHelpers";
import { PHOTOS } from "../Common/photos";
import { ViewHeader } from "../Common/AttendanceComponents";

export default function TodayPresent() {
  const { allRecords, todayStr, employees } = useOutletContext();
  const navigate = useNavigate();
  const recs = allRecords.filter(r => r.date === todayStr && !r.isAbsent && !r.isLeave && r.inTime);

  return (
    <div className="p-4 md:p-6">
      <ViewHeader
        title="Today Present"
        count={recs.length}
        color="text-green-600"
        onExport={() => exportCSV(recs, `today_present_${todayStr}`)}
      />
      {recs.length === 0
        ? <p className="text-[#555] text-center py-12">No present records for today.</p>
        : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recs.map((rec, i) => {
              const emp = employees.find(e => e.employeeId === rec.employeeId);
              const wm  = workMins(rec);
              const st  = statusLabel(rec);
              return (
                <div key={i}
                  onClick={() => emp && navigate(`/admin/dashboard/employee/${emp.employeeId}`, { state: { emp } })}
                  className="bg-white rounded-2xl overflow-hidden border-2 border-[#e32028] shadow-lg cursor-pointer transition-transform hover:-translate-y-0.5">
                  {/* Red header strip */}
                  <div className="bg-[#e32028] px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      {emp && <img src={PHOTOS[emp.employeeId]} alt="" className="w-7 h-7 rounded-lg object-cover object-top flex-shrink-0 border border-white/40" />}
                      <span className="text-white text-xs font-bold truncate">{rec.employeeName}</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${st.text === "Active" ? "bg-white text-[#e32028]" : "bg-white/20 text-white"}`}>{st.text}</span>
                  </div>
                  {/* White body — In / Break / Out / Hours */}
                  <div className="p-4">
                    <div className="grid grid-cols-3 gap-2 text-center mb-3">
                      <div className="bg-[#fdeceb] rounded-xl p-2">
                        <p className="text-[#e32028]/70 text-[9px] uppercase tracking-wider mb-1">In</p>
                        <p className="text-[#1a1a1a] text-xs font-bold">{fT(rec.inTime)}</p>
                      </div>
                      <div className="bg-[#fdeceb] rounded-xl p-2">
                        <p className="text-[#e32028]/70 text-[9px] uppercase tracking-wider mb-1">Break</p>
                        <p className="text-[#1a1a1a] text-xs font-bold">{fM(rec.totalBreakMinutes)}</p>
                      </div>
                      <div className="bg-[#fdeceb] rounded-xl p-2">
                        <p className="text-[#e32028]/70 text-[9px] uppercase tracking-wider mb-1">Out</p>
                        <p className="text-[#1a1a1a] text-xs font-bold">{rec.outTime ? fT(rec.outTime) : "Active"}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-[#e32028] rounded-xl px-4 py-2.5">
                      <span className="text-white/80 text-xs font-semibold">Work Hours</span>
                      <span className="text-white text-sm font-black">{wm > 0 ? fM(wm) : "--"}</span>
                    </div>
                    <p className="text-[#999] text-[11px] font-mono mt-3 truncate">{rec.employeeId} · {emp?.position || "--"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
}
