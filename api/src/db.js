import pg from "pg";

/** A small database handle: query, exec (several statements), tx (a transaction). Tests use the same shape over pglite. */
export function createPool(url) {
  const pool = new pg.Pool({ connectionString: url, max: 8 });
  return {
    query: (text, params) => pool.query(text, params),
    exec: (text) => pool.query(text),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const out = await fn({ query: (t, p) => client.query(t, p) });
        await client.query("COMMIT");
        return out;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    end: () => pool.end(),
  };
}
