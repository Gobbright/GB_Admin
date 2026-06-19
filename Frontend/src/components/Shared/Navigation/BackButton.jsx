import { useNavigate } from "react-router-dom";

export default function BackButton({ to, className = "" }) {
  const navigate = useNavigate();

  function handleClick() {
    if (to) {
      navigate(to);
    } else {
      navigate(-1);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e8e8e8] bg-white px-3.5 text-xs font-black text-[#171717] transition hover:border-red-200 hover:bg-red-50 hover:text-[#e32028] ${className}`}
      aria-label="Go back"
    >
      <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
      </svg>
      Back
    </button>
  );
}
