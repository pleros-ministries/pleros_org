import { useCallback, useEffect, useRef } from "react";

/**
 * Holds one object URL at a time: making a new one revokes the last, and the
 * last is revoked on unmount, so a recording or card never leaks.
 */
export function useObjectUrl() {
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const revoke = useCallback(() => {
    if (!urlRef.current) return;
    URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  const create = useCallback(
    (blob: Blob) => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      return url;
    },
    [],
  );

  return { create, revoke };
}
