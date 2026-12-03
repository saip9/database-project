import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name") ?? "";
  const tag  = req.nextUrl.searchParams.get("tag") ?? "";

  // uses prepared statements to prevent SQL injection attacks
  const sql = "SELECT * FROM PLAYER WHERE Player_name = ? AND Player_tag = ?";

  try {
    const [rows] = await db.execute(sql, [name, tag]);
    return NextResponse.json({ query: sql, rows });
  } catch (err: any) {
    return NextResponse.json({ query: sql, error: err.message, rows: [] });
  }
}