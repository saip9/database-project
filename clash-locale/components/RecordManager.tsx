"use client";

import { useState, type FormEvent } from "react";
import { type RecordData, entities, recordKey, recordValues } from "@/lib/entities";
import { useRecords } from "@/lib/useRecords";
import RecordTable from "@/components/RecordTable";

export default function RecordManager({ entityName }: { entityName: string }) {
    const entity = entities[entityName];
    const { records, loading, error, setError, reload } = useRecords(entityName);
    const [editing, setEditing] = useState<RecordData | null>(null);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    async function mutate(method: string, body: Record<string, unknown>) {
        const response = await fetch(`/api/${entityName}`, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error);
        }
        return data.message as string;
    }

    async function saveRecord(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const body: Record<string, unknown> = Object.fromEntries(new FormData(form));
        if (editing) {
            body.original = recordValues(entity, editing);
        }
        setSaving(true);
        setError("");
        setMessage("");
        try {
            const message = await mutate(editing ? "PUT" : "POST", body);
            form.reset();
            setEditing(null);
            setMessage(message);
            await reload();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to save record.");
        } finally {
            setSaving(false);
        }
    }

    async function deleteRecord(record: RecordData) {
        if (!window.confirm(`Delete this ${entity.singular.toLowerCase()}? ${entity.deleteMessage}`.trim())) {
            return;
        }
        setSaving(true);
        setError("");
        setMessage("");
        try {
            const message = await mutate("DELETE", recordValues(entity, record));
            if (editing && recordKey(entity, editing) === recordKey(entity, record)) {
                setEditing(null);
            }
            setMessage(message);
            await reload();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Unable to delete record.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
            <section className="card">
                <h3>Manage {entity.title}</h3>
                {error && <p role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}
                <form key={editing ? recordKey(entity, editing) : "new"}
                    className="admin-form" onSubmit={saveRecord}>
                    {entity.fields.map(field => {
                        let value = editing?.[field.column] ?? "";
                        if (field.type === "datetime") {
                            value = String(value).replace(" ", "T");
                        }
                        const numeric = field.type === "integer" || field.type === "decimal";
                        let step: number | undefined;
                        if (field.type === "integer") step = 1;
                        if (field.type === "decimal") step = 0.01;
                        if (field.type === "datetime") step = 0.001;

                        return (
                            <div className="admin-field" key={field.name}>
                                <label htmlFor={field.name} className="admin-label">
                                    {field.label}{field.nullable ? " (optional)" : ""}
                                </label>
                                <input id={field.name} name={field.name} className="admin-input"
                                    type={numeric ? "number" : field.type === "datetime" ? "datetime-local" : "text"}
                                    defaultValue={value} required={!field.nullable}
                                    min={numeric ? 0 : undefined}
                                    max={field.max} step={step} disabled={saving}
                                    readOnly={Boolean(editing && field.key && !entity.editableKeys)} />
                            </div>
                        );
                    })}
                    <button type="submit" disabled={saving || loading}>
                        {saving ? "Saving..." : editing ? "Save Changes" : `Add ${entity.singular}`}
                    </button>
                    {editing && <button type="button" disabled={saving} onClick={() => {
                        setEditing(null);
                        setError("");
                    }}>Cancel</button>}
                </form>
            </section>

            <section className="card">
                <h3>{entity.title}</h3>
                <button type="button" disabled={loading || saving} onClick={() => void reload()}>Refresh</button>
                {loading ? <p role="status">Loading records...</p> : (
                    <RecordTable entityName={entityName} records={records} disabled={saving}
                        onEdit={record => {
                            setEditing(record);
                            setError("");
                            setMessage("");
                        }}
                        onDelete={record => void deleteRecord(record)} />
                )}
            </section>
        </>
    );
}
