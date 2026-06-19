import { useState, useEffect, useRef, useCallback } from "react";

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const cache = new Map();

const useFastDataFetch = (url, options = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const cacheRef = useRef(null);
  const { skipCache = false, refreshInterval = null } = options;

  const getCachedData = useCallback(() => {
    if (skipCache) return null;
    const cached = cache.get(url);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    cache.delete(url);
    return null;
  }, [url, skipCache]);

  const fetchData = useCallback(async () => {
    const cachedData = getCachedData();
    if (cachedData) {
      setData(cachedData);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const result = await response.json();
      cache.set(url, { data: result, timestamp: Date.now() });
      setData(result);
    } catch (err) {
      setError(err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [url, getCachedData]);

  useEffect(() => {
    fetchData();

    if (refreshInterval) {
      const timer = setInterval(fetchData, refreshInterval);
      return () => clearInterval(timer);
    }
  }, [fetchData, refreshInterval]);

  const refetch = useCallback(() => {
    cache.delete(url);
    fetchData();
  }, [url, fetchData]);

  return { data, loading, error, refetch };
};

export default useFastDataFetch;
