import Link from "next/link";
import { type RecordData, entities, recordKey } from "@/lib/entities";

type Props = {
    entityName: string;
    records: RecordData[];
    disabled?: boolean;
    emptyMessage?: string;
    onEdit?: (record: RecordData) => void;
    onDelete?: (record: RecordData) => void;
};

export default function RecordTable({ entityName, records, disabled, onEdit, onDelete, emptyMessage = "No records found." }: Props) {
    const entity = entities[entityName];
    const actions = Boolean(onEdit || onDelete);

    return (
        <div className="table-scroll">
            <table>
                <thead>
                    <tr>
                        {entity.fields.map(field => <th key={field.name}>{field.label}</th>)}
                        {actions && <th>Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {records.map(record => (
                        <tr key={recordKey(entity, record)}>
                            {entity.fields.map(field => (
                                <td key={field.name}>
                                    {entityName === "players" && field.name === "tag" ? (
                                        <Link href={`/player_to_card?tag=${encodeURIComponent(String(record[field.column]))}`}>
                                            {record[field.column]}
                                        </Link>
                                    ) : record[field.column] ?? "None"}
                                </td>
                            ))}
                            {actions && (
                                <td>
                                    {onEdit && <button type="button" disabled={disabled}
                                        onClick={() => onEdit(record)}>Edit</button>}{" "}
                                    {onDelete && <button type="button" disabled={disabled}
                                        onClick={() => onDelete(record)}>Delete</button>}
                                </td>
                            )}
                        </tr>
                    ))}
                    {records.length === 0 && (
                        <tr><td colSpan={entity.fields.length + Number(actions)} className="empty">
                            {emptyMessage}
                        </td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
