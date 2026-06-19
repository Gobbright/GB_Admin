/**
 * Leave Counter Widget Component
 * Displays pending leave requests count
 */
export default function LeaveCounterWidget({
  pendingLeaveCount = 0,
  onViewLeaves = null,
  loading = false,
}) {
  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-700 flex items-center gap-1">
            <i className="fas fa-calendar-times"></i> Pending Leaves
          </p>
          <h2 className="mt-1 text-lg font-black text-[#171717]">
            {loading ? "-" : pendingLeaveCount}
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#666]">
            {pendingLeaveCount === 0
              ? "No pending leave requests"
              : `${pendingLeaveCount} request${pendingLeaveCount !== 1 ? "s" : ""} pending approval`}
          </p>
        </div>

        {onViewLeaves && (
          <button
            type="button"
            onClick={onViewLeaves}
            disabled={loading}
            className="min-h-11 rounded-lg bg-orange-600 px-6 text-sm font-black text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2 justify-center"
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i> Loading...
              </>
            ) : (
              <>
                <i className="fas fa-eye"></i> View Leaves
              </>
            )}
          </button>
        )}
      </div>

      {pendingLeaveCount > 0 && (
        <div className="mt-4 pt-4 border-t border-orange-200 flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-orange-500 animate-pulse"></div>
          <p className="text-xs font-semibold text-[#666]">
            Action needed: {pendingLeaveCount} leave request{pendingLeaveCount !== 1 ? "s" : ""} waiting
          </p>
        </div>
      )}
    </div>
  );
}
