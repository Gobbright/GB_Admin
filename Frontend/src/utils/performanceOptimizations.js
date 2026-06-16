// Performance optimization utilities

// Debounce function for search/filter
export function debounce(func, delay = 300) {
  let timeout;
  return function debounced(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), delay);
  };
}

// Throttle function for scroll/resize events
export function throttle(func, limit = 1000) {
  let inThrottle;
  return function throttled(...args) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Memoize function for expensive computations
export function memoize(func) {
  const cache = new Map();
  return function memoized(...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = func(...args);
    cache.set(key, result);
    return result;
  };
}

// Batch update state changes
export function useBatchState(initialState) {
  const [state, setState] = React.useState(initialState);
  const batchUpdate = React.useCallback((updates) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);
  return [state, batchUpdate];
}

// Lazy load images
export function useIntersectionObserver(ref, options = {}) {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, {
      threshold: 0.1,
      ...options,
    });

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, options]);

  return isVisible;
}

// Pagination utility for large lists
export function usePagination(items, itemsPerPage = 50) {
  const [currentPage, setCurrentPage] = React.useState(1);

  const pageCount = Math.ceil(items.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = items.slice(startIndex, endIndex);

  const goToPage = React.useCallback((page) => {
    const pageNumber = Math.max(1, Math.min(page, pageCount));
    setCurrentPage(pageNumber);
  }, [pageCount]);

  return {
    currentItems,
    currentPage,
    pageCount,
    goToPage,
    hasNextPage: currentPage < pageCount,
    hasPreviousPage: currentPage > 1,
  };
}

// Virtual scrolling for very large lists
export function useVirtualScroll(items, itemHeight = 50, visibleItems = 10) {
  const [scrollOffset, setScrollOffset] = React.useState(0);
  const containerHeight = itemHeight * visibleItems;

  const startIndex = Math.max(0, Math.floor(scrollOffset / itemHeight) - 1);
  const endIndex = Math.min(items.length, Math.ceil((scrollOffset + containerHeight) / itemHeight) + 1);
  const visibleRange = items.slice(startIndex, endIndex);

  const offsetY = startIndex * itemHeight;

  const handleScroll = React.useCallback((e) => {
    setScrollOffset(e.target.scrollTop);
  }, []);

  return {
    visibleRange,
    offsetY,
    containerHeight,
    handleScroll,
    totalHeight: items.length * itemHeight,
  };
}

// Cache API responses locally
export const apiCache = {
  cache: new Map(),

  set(key, value, ttl = 5 * 60 * 1000) {
    const expires = Date.now() + ttl;
    this.cache.set(key, { value, expires });
  },

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (item.expires < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  },

  clear() {
    this.cache.clear();
  },
};

// Network request optimization
export async function fetchWithCache(url, options = {}, cacheTtl = 5 * 60 * 1000) {
  const cacheKey = `${url}:${JSON.stringify(options)}`;
  const cached = apiCache.get(cacheKey);
  if (cached) return cached;

  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();
  apiCache.set(cacheKey, data, cacheTtl);
  return data;
}

export default {
  debounce,
  throttle,
  memoize,
  useIntersectionObserver,
  usePagination,
  useVirtualScroll,
  fetchWithCache,
  apiCache,
};
