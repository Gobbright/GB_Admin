import { useEffect, useState } from "react";
import { showErrorToast } from "../UI/Toast";

/**
 * Work Widget Component
 * Displays today's assigned work with status badges and color coding
 */
export default function WorkWidget({
  todayWork = [],
  onViewWork = null,
  loading = false,
  maxItems = 4,
}) {
  function getStatusColor(status) {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-emerald-100 text-emerald-700";
      case "in_progress":
      case "in-progress":
        return "bg-amber-100 text-amber-700";
      case "pending":
      case "assigned":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  function getStatusIcon(status) {
    switch (status?.toLowerCase()) {
      case "completed":
        return "fa-check-circle";
      case "in_progress":
      case "in-progress":
        return "fa-hourglass-half";
      case "pending":
      case "assigned":
        return "fa-tasks";
      default:
        return "fa-circle";
    }
  }

  const displayItems = todayWork.slice(0, maxItems);
  const hasMore = todayWork.length > maxItems;

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028] flex items-center gap-1">
            <i className="fas fa-briefcase"></i> Today's Work
          </p>
          <h2 className="mt-1 text-lg font-black text-[#171717]">
            {todayWork.length === 0 ? "No Work Assigned" : `${todayWork.length} Task${todayWork.length !== 1 ? "s" : ""}`}
          </h2>
        </div>
        {onViewWork && (
          <button
            type="button"
            onClick={onViewWork}
            className="min-h-10 rounded-lg border border-[#dddddd] bg-white px-4 text-sm font-black text-[#555] hover:bg-[#f7f7f7] transition"
          >
            View All Work
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-6">
          <div className="animate-spin h-6 w-6 border-3 border-[#e32028] border-t-transparent rounded-full"></div>
        </div>
      ) : todayWork.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#dddddd] bg-[#fbfbfb] p-5 text-center">
          <p className="text-sm font-bold text-[#777]">No work assigned for today</p>
          <p className="mt-1 text-xs text-[#999]">Check back later for new tasks</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayItems.map((work, idx) => {
            const statusColor = getStatusColor(work.status);
            const statusIcon = getStatusIcon(work.status);
            const isOverdue = work.dueDate && new Date(work.dueDate) < new Date() && work.status !== "completed";

            return (
              <div
                key={idx}
                className={`rounded-lg border-2 p-4 transition ${
                  work.status === "completed"
                    ? "border-emerald-200 bg-emerald-50"
                    : isOverdue
                      ? "border-red-200 bg-red-50"
                      : "border-[#e8e8e8] bg-white hover:border-[#d0d0d0]"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-black text-[#171717] text-sm">{work.title}</p>
                    {work.description && (
                      <p className="mt-1 text-xs text-[#666] line-clamp-2">{work.description}</p>
                    )}
                  </div>
                  <span className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold whitespace-nowrap ${statusColor}`}>
                    <i className={`fas ${statusIcon}`}></i>
                    {work.status?.replace(/_/g, " ").charAt(0).toUpperCase() + work.status?.replace(/_/g, " ").slice(1).toLowerCase()}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[#e8e8e8]">
                  <div>
                    <p className="text-[10px] text-[#999] font-bold uppercase">Priority</p>
                    <p className="text-xs font-bold text-[#171717] capitalize mt-1">{work.priority || "medium"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#999] font-bold uppercase">Due Date</p>
                    <p className="text-xs font-bold text-[#171717] mt-1">
                      {work.dueDate ? new Date(work.dueDate).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) : "-"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#999] font-bold uppercase">Target</p>
                    <p className="text-xs font-black text-[#e32028] mt-1">
                      {work.targetDetails?.amount ? `₹${work.targetDetails.amount}` : "-"}
                    </p>
                  </div>
                </div>

                {isOverdue && work.status !== "completed" && (
                  <div className="mt-2 pt-2 border-t border-red-200 flex items-center gap-1">
                    <i className="fas fa-exclamation-triangle text-red-600 text-xs"></i>
                    <p className="text-xs font-bold text-red-600">Overdue</p>
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="mt-3 text-center">
              <p className="text-xs text-[#999] font-semibold">
                +{todayWork.length - maxItems} more task{todayWork.length - maxItems !== 1 ? "s" : ""}
              </p>
              {onViewWork && (
                <button
                  onClick={onViewWork}
                  className="mt-2 text-xs font-black text-[#e32028] hover:underline"
                >
                  View All Tasks
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
