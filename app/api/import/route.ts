import { NextResponse } from "next/server";
import { getDbConnection } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { data, truncate } = body;

    if (!data || !Array.isArray(data) || data.length === 0) {
      return NextResponse.json(
        { message: "No data provided" },
        { status: 400 }
      );
    }

    const pool = getDbConnection();

    // Clear existing data only if truncate is requested (for the first chunk)
    if (truncate) {
      await pool.query('TRUNCATE TABLE rbh_bank_omsin');
    }

    // The order of fields must match the values array mapping
    const query = `
      INSERT INTO rbh_bank_omsin (
        staff_id, pname, fname, lname, cid, 
        startdate, per_status, emp_type, enddate, 
        per_age, group_id, groupname
      ) VALUES ?
    `;

    // Map the incoming JSON data to an array of arrays for bulk insertion
    // Assuming the JSON keys match the column names or are mapped by the client.
    const values = data.map((row: Record<string, unknown>) => [
      row.staff_id || null,
      row.pname || null,
      row.fname || null,
      row.lname || null,
      row.cid || null,
      row.startdate ? new Date(row.startdate as string) : null,
      row.per_status || null,
      row.emp_type || null,
      row.enddate ? new Date(row.enddate as string) : null,
      row.per_age || null,
      row.group_id || null,
      row.groupname || null,
    ]);

    const [result] = await pool.query(query, [values]);

    return NextResponse.json(
      { message: "Data imported successfully", affectedRows: (result as { affectedRows?: number }).affectedRows },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Database import error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { message: "Error importing data", error: errorMessage },
      { status: 500 }
    );
  }
}
