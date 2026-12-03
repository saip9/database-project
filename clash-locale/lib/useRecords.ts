"use client";

import { useCallback, useEffect, useState } from "react";
import { type RecordData } from "@/lib/entities";

async function fetchRecords(entityName: string, signal?: AbortSignal): Promise<RecordData[]> {
    const response = await fetch(`/api/${entityName}`, { cache: "no-store", signal });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error);
    }
    return data;
}

export function useRecords(entityName: string) {
    const [records, setRecords] = useState<RecordData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            setRecords(await fetchRecords(entityName));
            setError("");
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to load records.");
        } finally {
            setLoading(false);
        }
    }, [entityName]);

    useEffect(() => {
        const controller = new AbortController();
        fetchRecords(entityName, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setRecords(data);
                    setError("");
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error ? error.message : "Unable to load records.");
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });
        return () => controller.abort();
    }, [entityName]);

    return { records, loading, error, setError, reload };
}
