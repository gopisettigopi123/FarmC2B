import { useState, useCallback, useRef } from 'react';

/**
 * Custom hook for standard API call handling
 * Features: Concurrent request prevention, loading/error state management
 */
function useApi(apiFunc) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isPending = useRef(false);

  const execute = useCallback(async (...args) => {
    // Prevent concurrent duplicate calls
    if (isPending.current) return;

    setLoading(true);
    setError(null);
    isPending.current = true;

    try {
      const response = await apiFunc(...args);
      setData(response.data);
      return response.data;
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Something went wrong';
      setError(errMsg);
      throw err;
    } finally {
      setLoading(false);
      isPending.current = false;
    }
  }, [apiFunc]);

  return { data, loading, error, execute };
}

export default useApi;
