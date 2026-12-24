import pg from "pg";

/** The small slice of pg.Pool the app uses, so tests can pass an in-memory database. */
export type Db = {
  query<R extends pg.QueryResultRow = any>(text: string, params?: unknown[]): Promise<pg.QueryResult<R>>;
};

// Return DATE columns as "YYYY-MM-DD" strings instead of JS Dates (avoids time-zone shifts).
pg.types.setTypeParser(1082, (v) => v);

export function createPool(connectionString: string): pg.Pool {
  return new pg.Pool({ connectionString, max: 10 });
}

/** Normalise a DATE value from the driver to "YYYY-MM-DD". */
export function dateKey(v: string | Date): string {
  return typeof v === "string" ? v.slice(0, 10) : v.toISOString().slice(0, 10);
}
