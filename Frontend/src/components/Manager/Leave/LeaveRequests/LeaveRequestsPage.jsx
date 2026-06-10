import LeaveRequestsReviewPage from "../../../Shared/Features/Leave/LeaveRequestsReviewPage";

export default function LeaveRequestsPage({ history = false }) {
  return (
    <LeaveRequestsReviewPage
      scope="manager"
      viewMode={history ? "history" : "review"}
    />
  );
}
