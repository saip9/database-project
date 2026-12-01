import { type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import { type Entity, type Field, type RecordData, getEntity } from "@/lib/entities";

class InputError extends Error {}

function parseDate(value: string, label: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value);
    if (!match) {
        throw new InputError(`${label} must be a valid date and time.`);
    }
    const [, year, month, day, hour, minute, second = "00", fraction = ""] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (Number(year) < 1000 || date.getUTCFullYear() !== Number(year)
        || date.getUTCMonth() + 1 !== Number(month) || date.getUTCDate() !== Number(day)
        || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) {
        throw new InputError(`${label} must be a valid date and time.`);
    }
    return `${year}-${month}-${day} ${hour}:${minute}:${second}.${fraction.padEnd(3, "0")}`;
}

function parseValue(field: Field, input: unknown): string | number | null {
    if (field.nullable && (input === null || input === undefined || input === "")) {
        return null;
    }
    if (typeof input !== "string" && typeof input !== "number") {
        throw new InputError(`${field.label} is required.`);
    }
    const value = String(input).trim();
    if (field.nullable && value === "") {
        return null;
    }
    if (!value) {
        throw new InputError(`${field.label} is required.`);
    }
    if (field.type === "text") {
        if (typeof input !== "string" || Array.from(value).length > field.maxLength!) {
            throw new InputError(`${field.label} must be text of at most ${field.maxLength} characters.`);
        }
        return value;
    }
    if (field.type === "datetime") {
        return parseDate(value, field.label);
    }
    const numeric = Number(value);
    const pattern = field.type === "integer" ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
    if (!pattern.test(value) || !Number.isFinite(numeric) || numeric > field.max!) {
        const precision = field.type === "integer" ? "a whole number" : "a number with at most two decimal places";
        throw new InputError(`${field.label} must be ${precision} from 0 to ${field.max}.`);
    }
    return numeric;
}

function parseRecord(fields: Field[], input: unknown): RecordData {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        throw new InputError("Expected a record.");
    }
    const body = input as Record<string, unknown>;
    return Object.fromEntries(fields.map(field => [field.name, parseValue(field, body[field.name])]));
}

function errorResponse(error: unknown) {
    if (error instanceof InputError) {
        return Response.json({ error: error.message }, { status: 400 });
    }
    const code = (error as { code?: string } | null)?.code;
    if (code === "ER_DUP_ENTRY") {
        return Response.json({ error: "That record key or unique card name already exists." }, { status: 409 });
    }
    if (code === "ER_NO_REFERENCED_ROW_2") {
        return Response.json({ error: "A referenced clan, player, or card does not exist." }, { status: 400 });
    }
    return Response.json({
        error: "Unable to access MySQL. Check the server and the settings in .env.local.",
    }, { status: 503 });
}

async function modifyRecord(request: Request, entity: Entity) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        throw new InputError("Invalid request data.");
    }

    const keys = entity.fields.filter(field => field.key);
    const values = parseRecord(request.method === "DELETE" ? keys : entity.fields, body);
    const columns = entity.fields.map(field => field.column);

    if (request.method === "POST") {
        await db.execute(
            `INSERT INTO ${entity.table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
            entity.fields.map(field => values[field.name])
        );
        return Response.json({ message: `${entity.singular} added.` }, { status: 201 });
    }

    const originalInput = (body as Record<string, unknown>).original ?? body;
    const original = parseRecord(keys, originalInput);
    const keyValues = keys.map(field => original[field.name]);
    const where = keys.map(field => `${field.column} = ?`).join(" AND ");
    let result: ResultSetHeader;

    if (request.method === "DELETE") {
        [result] = await db.execute<ResultSetHeader>(
            `DELETE FROM ${entity.table} WHERE ${where}`, keyValues
        );
    } else {
        if (!entity.editableKeys && keys.some(field => values[field.name] !== original[field.name])) {
            throw new InputError("Record keys cannot be changed in this form.");
        }
        const editable = entity.fields.filter(field => entity.editableKeys || !field.key);
        [result] = await db.execute<ResultSetHeader>(
            `UPDATE ${entity.table} SET ${editable.map(field => `${field.column} = ?`).join(", ")} WHERE ${where}`,
            [...editable.map(field => values[field.name]), ...keyValues]
        );
    }

    if (result.affectedRows === 0) {
        if (request.method === "DELETE") {
            return Response.json({ error: "Record no longer exists. Refresh the list." }, { status: 404 });
        }
        const [rows] = await db.execute<RowDataPacket[]>(
            `SELECT 1 FROM ${entity.table} WHERE ${where}`, keyValues
        );
        if (rows.length === 0) {
            return Response.json({ error: "Record no longer exists. Refresh the list." }, { status: 404 });
        }
    }
    const action = request.method === "DELETE" ? "deleted" : "updated";
    return Response.json({ message: `${entity.singular} ${action}.` });
}

export async function handleRecordRequest(request: Request, entityName: string) {
    const entity = getEntity(entityName);
    if (!entity) {
        return Response.json({ error: "Unknown table." }, { status: 404 });
    }
    try {
        if (request.method === "GET") {
            const columns = entity.fields.map(field => field.column).join(", ");
            const keys = entity.fields.filter(field => field.key).map(field => field.column).join(", ");
            const [rows] = await db.execute<RowDataPacket[]>(
                `SELECT ${columns} FROM ${entity.table} ORDER BY ${keys}`
            );
            return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
        }
        return await modifyRecord(request, entity);
    } catch (error) {
        return errorResponse(error);
    }
}
