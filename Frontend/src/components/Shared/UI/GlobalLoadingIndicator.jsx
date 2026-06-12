import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export default function GlobalLoadingIndicator() {
  const location = useLocation();
  const [routeLoading, setRouteLoading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);
  const routeTimerRef = useRef(null);

  useEffect(() => {
    setRouteLoading(true);
    clearTimeout(routeTimerRef.current);
    routeTimerRef.current = setTimeout(() => setRouteLoading(false), 350);
    return () => clearTimeout(routeTimerRef.current);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    let active = 0;
    let showTimer;
    window.fetch = async (...args) => {
      const requestUrl = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
      if (requestUrl.includes("/notifications")) return originalFetch(...args);
      active += 1;
      clearTimeout(showTimer);
      showTimer = setTimeout(() => setPendingRequests(active), 180);
      try {
        return await originalFetch(...args);
      } finally {
        active = Math.max(0, active - 1);
        clearTimeout(showTimer);
        setPendingRequests(active);
      }
    };
    return () => {
      clearTimeout(showTimer);
      window.fetch = originalFetch;
    };
  }, []);

  if (!routeLoading && pendingRequests === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[10000]">
      <div className="h-1 overflow-hidden bg-red-100">
        <div className="h-full w-2/3 animate-pulse rounded-r-full bg-[#e32028]" />
      </div>
      <div className="mx-auto mt-2 flex w-fit max-w-[calc(100vw-1rem)] items-center gap-2 rounded-full border border-red-100 bg-white/95 px-3 py-2 text-xs font-black text-[#333] shadow-lg backdrop-blur">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-red-100 border-t-[#e32028]" />
        <span>Loading...</span>
      </div>
    </div>
  );
}
