import EmbeddedPostgres from "embedded-postgres";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = fileURLToPath(new URL("../", import.meta.url));
const databaseDir = join(root, ".data", "postgres");
const url = "http://localhost:3000";
const env = {
  ...process.env,
  // Never apply the fictional seed or migrations to an external DATABASE_URL.
  DATABASE_URL: "postgresql://humanland:humanland@127.0.0.1:55432/humanland?schema=public",
  DEMO_MODE: "true",
  NODE_ENV: "development",
  NEXT_TELEMETRY_DISABLED: "1",
  CHECKPOINT_DISABLE: "1",
  HUMANLAND_PASSKEY_LAB_ORIGIN: url,
};

let stopping = false;
let child;
let childDone;
let pgStarted = false;
const pg = new EmbeddedPostgres({
  databaseDir,
  user: "humanland",
  password: "humanland",
  port: 55432,
  persistent: true,
  postgresFlags: ["-h", "127.0.0.1", "-c", "unix_socket_directories="],
  onLog: console.log,
  onError: console.error,
});

function stop() {
  stopping = true;
  child?.kill("SIGTERM");
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function checkPort(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  }).catch((error) => {
    throw new Error(`Local port ${port} is unavailable. Stop any earlier demo or other service using it, then retry.`, { cause: error });
  });
}

function launch(args) {
  if (stopping) throw new Error("Demo startup cancelled.");
  const running = spawn(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  child = running;
  const done = new Promise((resolve) => {
    running.once("error", (error) => resolve({ error }));
    running.once("close", (code, signal) => resolve({ code, signal }));
  }).then((result) => {
    if (child === running) child = undefined;
    return result;
  });
  childDone = done;
  return done;
}

async function run(args) {
  const result = await launch(args);
  if (result.code !== 0) {
    throw result.error ?? new Error(`Setup step exited with ${result.code ?? result.signal}.`);
  }
}

async function waitForPage(path, marker) {
  const deadline = Date.now() + 120_000;
  while (!stopping && child && Date.now() < deadline) {
    let html;
    try {
      // The passkey page requires the same localhost Host header as the browser.
      const response = await fetch(url+path, { redirect:"error", signal: AbortSignal.timeout(30_000) });
      if (response.ok) {
        html = await response.text();
      }
    } catch {
      // The first development render can take several seconds.
    }
    if (html?.includes(marker)) return;
    if (html?.includes('data-projects="restart"')) {
      throw new Error("The running app could not load Projects. Run npm ci && npm run demo. Keep .data intact.");
    }
    if (html?.includes('data-membership="restart"')) {
      throw new Error("The running app could not load Membership. Run npm ci && npm run demo. Keep .data intact.");
    }
    if (html?.includes('data-community="restart"')) {
      throw new Error("The running app could not load Circles. Run npm ci && npm run demo. Keep .data intact.");
    }
    await delay(500);
  }
  throw new Error("HumanLand could not verify "+path+". Check the startup output above.");
}

try {
  console.log("Preparing the local HumanLand demonstration...");
  await checkPort(3000);
  await checkPort(55432);
  const prisma = join(root, "node_modules", "prisma", "build", "index.js");
  await run([prisma, "generate", "--schema", "prisma/schema.prisma"]);
  await run([join(root, "scripts", "check-demo-client.mjs")]);
  if (!existsSync(join(databaseDir, "PG_VERSION"))) await pg.initialise();
  if (stopping) throw new Error("Demo startup cancelled.");
  await pg.start();
  pgStarted = true;
  const client = pg.getPgClient();
  await client.connect();
  try {
    const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", ["humanland"]);
    if (!result.rowCount) await pg.createDatabase("humanland");
  } finally {
    await client.end();
  }
  await run([prisma, "migrate", "deploy"]);
  await run([join(root,"scripts","project-reports.mjs"),"purge"]);
  await run(["--experimental-strip-types", join(root, "prisma", "seed.ts")]);
  const appDone = launch([join(root, "node_modules", "next", "dist", "bin", "next"), "dev", "--hostname", "127.0.0.1", "--port", "3000"]);
  await waitForPage("/", "HumanLand");
  await waitForPage("/circles?c=water", 'data-circle-id="water"');
  console.log("Circles check passed.");
  await waitForPage("/passkeys", 'data-membership="ready"');
  console.log("Membership check passed.");
  await waitForPage("/inbox", 'data-inbox="ready"');
  console.log("Inbox check passed.");
  await waitForPage("/contribute", 'data-contribute="ready"');
  console.log("Contribution discovery check passed.");
  await waitForPage("/projects", 'data-projects="ready"');
  console.log("Projects check passed.");
  await waitForPage("/challenges/HL-WATER-0001", 'data-issue="HL-WATER-0001"');
  console.log("World challenges check passed.");
  console.log(`\nHumanLand is ready: ${url}\nFictional local demo only. Leave this terminal open; Ctrl+C stops the app and database.\n`);
  if (process.platform === "darwin" && process.env.HUMANLAND_DEMO_NO_OPEN !== "1") {
    const opener = spawn("open", [url], { stdio: "ignore" });
    opener.once("error", () => console.log(`Open ${url} in your browser.`));
    opener.once("close", (code) => {
      if (code !== 0) console.log(`Open ${url} in your browser.`);
    });
  }
  const result = await appDone;
  if (!stopping) throw result.error ?? new Error(`HumanLand exited with ${result.code ?? result.signal}.`);
} catch (error) {
  if (!stopping) {
    console.error(error);
    process.exitCode = 1;
  }
} finally {
  stop();
  if (childDone) await childDone;
  if (pgStarted) {
    try {
      await pg.stop();
    } catch (error) {
      console.error("Could not stop the local database cleanly:", error);
      process.exitCode = 1;
    }
  }
}
