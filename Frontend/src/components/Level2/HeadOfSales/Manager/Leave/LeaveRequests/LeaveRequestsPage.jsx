import LeaveRequestsReviewPage from "../../../../../Shared/Features/Leave/LeaveRequestsReviewPage";

export default function LeaveRequestsPage({ history = false, filterType = "all" }) {
  return (
    <LeaveRequestsReviewPage
      scope="manager"
      filterStatus={history ? "all" : "pending"}
      filterType={filterType}
      viewMode={history ? "history" : "review"}
    />
  );
}
