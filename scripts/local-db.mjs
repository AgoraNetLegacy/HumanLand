import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
const dir = "./.data/postgres";
const fresh = !existsSync(dir + "/PG_VERSION");
const pg = new EmbeddedPostgres({databaseDir:dir,user:"humanland",password:"humanland",port:55432,persistent:true,postgresFlags:["-h","127.0.0.1","-c","unix_socket_directories="],onLog:console.log,onError:console.error});
try {
  if (fresh) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", ["humanland"]);
  await client.end();
  if (!result.rowCount) await pg.createDatabase("humanland");
  console.log("Local PostgreSQL is ready on 127.0.0.1:55432. Press Ctrl+C to stop.");
  const stop=async()=>{await pg.stop();process.exit(0)};
  process.once("SIGINT",stop); process.once("SIGTERM",stop);
} catch(e) {console.error(e); process.exit(1)}
