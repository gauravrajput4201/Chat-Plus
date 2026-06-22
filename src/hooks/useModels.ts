"use client";

import { useEffect, useState } from "react";
import type { Model, Provider } from "@/types";

export function useModels(provider: Provider) {
  const [models, setModels] = useState<Model[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchModels() {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/models?provider=${provider}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch models: ${response.status}`);
        }
        const data = await response.json();
        if (!cancelled) {
          setModels(data.models ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load models");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchModels();
    return () => {
      cancelled = true;
    };
  }, [provider]);

  return { models, isLoading, error };
}
