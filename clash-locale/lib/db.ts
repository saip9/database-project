import mysql, { type Pool } from "mysql2/promise";

const globalForDb = globalThis as typeof globalThis & {
    mysqlPool?: Pool;
};

export const db = globalForDb.mysqlPool ?? mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 5,
});

globalForDb.mysqlPool = db;
