import {
  useCallback,
  useEffect,
  useState,
} from "react";

export default function useApiResource(loader) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const result = await loader(controller.signal);

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setError(
            err.message || "Unable to load data."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loader, revision]);

  return {
    data,
    loading,
    error,
    refresh,
  };
}