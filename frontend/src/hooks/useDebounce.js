import { useState, useEffect } from "react";

/**
 * Custom hook untuk menunda pembaruan nilai input (debouncing)
 * agar operasi filter/pencarian tidak berjalan di setiap ketikan tombol.
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
