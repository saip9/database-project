"use client";

import { useRecords } from "@/lib/useRecords";
import RecordTable from "@/components/RecordTable";

export default function BrowseRecords({ entityName, playerTag }: { entityName: string; playerTag?: string }) {
    const { records, loading, error, reload } = useRecords(entityName);
    const visible = playerTag ? records.filter(record => record.Player_tag === playerTag) : records;

    return (
        <>
            <button type="button" disabled={loading} onClick={() => void reload()}>Refresh</button>
            {error && <p role="alert">{error}</p>}
            {loading ? <p role="status">Loading records...</p> : (
                <RecordTable entityName={entityName} records={visible} />
            )}
        </>
    );
}
