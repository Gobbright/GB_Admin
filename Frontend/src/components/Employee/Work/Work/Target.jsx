import { useEffect, useState } from "react";
import {
  CURRENT_EXECUTIVE,
  formatDisplayDate,
  getExecutiveTargets,
  getExecutiveVisits,
} from "../salesVisitStore";

function countTargetProgress(target, visits) {
  const targetVisits = visits.filter(
    (visit) =>
      visit.date >= target.fromDate &&
      visit.date <= target.toDate
  );

  if (target.targetType === "Converted") {
    return targetVisits.filter((visit) => ["Converted", "Closed Won"].includes(visit.leadStatus)).length;
  }
  if (target.targetType === "Follow-ups") {
    return targetVisits.filter((visit) => visit.leadStatus === "Follow-up").length;
  }
  if (target.targetType === "Proposal Sent") {
    return targetVisits.filter((visit) => visit.leadStatus === "Proposal Sent").length;
  }

  return targetVisits.length;
}

export default function EmployeeTarget() {
  const [targets, setTargets] = useState([]);
  const [visits, setVisits] = useState([]);

  function loadData() {
    setTargets(getExecutiveTargets(CURRENT_EXECUTIVE));
    setVisits(getExecutiveVisits(CURRENT_EXECUTIVE));
  }

  useEffect(() => {
    loadData();
    window.addEventListener("sales-targets-updated", loadData);
    window.addEventListener("sales-visits-updated", loadData);
    return () => {
      window.removeEventListener("sales-targets-updated", loadData);
      window.removeEventListener("sales-visits-updated", loadData);
    };
  }, []);

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <span className="text-base">T</span>
        <h2 className="text-[#5c1f1f] font-bold text-lg">My Targets</h2>
      </div>

      <section className="bg-white rounded-2xl shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div>
            <h3 className="text-[#7a1f1f] font-bold text-sm">Assigned Targets</h3>
            <p className="text-[#a56f6f] text-xs mt-1">Targets assigned to {CURRENT_EXECUTIVE} by admin.</p>
          </div>
          <span className="rounded-full bg-[#f3ece6] px-3 py-1 text-xs font-bold text-[#7a1f1f]">
            {targets.length} active
          </span>
        </div>

        {targets.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <div className="w-12 h-12 rounded-xl bg-[#f3ece6] flex items-center justify-center text-[#7a1f1f] text-xl font-bold">T</div>
            <p className="text-[#a99a93] text-sm">No targets assigned yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {targets.map((target) => {
              const progress = countTargetProgress(target, visits);
              const targetValue = Number(target.targetValue) || 0;
              const percent = targetValue ? Math.min(100, Math.round((progress / targetValue) * 100)) : 0;

              return (
                <article key={target.id} className="rounded-xl border border-[#eee2db] bg-[#fffaf7] p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-[#3a2c2c] text-sm font-bold">{target.targetValue} {target.targetType}</p>
                      <p className="text-[#7a3b3b] text-xs mt-1">
                        {formatDisplayDate(target.fromDate)} - {formatDisplayDate(target.toDate)}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#f3ece6] px-3 py-1 text-xs font-bold text-[#7a1f1f]">
                      {percent}%
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs font-bold text-[#5d4650]">
                      <span>{progress}/{target.targetValue} completed</span>
                      <span>{target.targetType}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#f0eaeb]">
                      <div className="h-full rounded-full bg-[#7a1f1f]" style={{ width: `${percent}%` }} />
                    </div>
                  </div>

                  {target.notes && (
                    <p className="mt-3 text-xs text-[#5d4650]">
                      <span className="font-semibold text-[#7a3b3b]">Notes:</span> {target.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
