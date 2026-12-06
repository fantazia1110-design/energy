const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const net = require('net');
const { pathToFileURL } = require('url');

const DB_PORT_PREFERRED = 55432;
const DB_PORT_SCAN_LAST = 55532;
let activeDbPort = DB_PORT_PREFERRED;
const DB_NAME = 'app_db';
const DB_USER = 'postgres';
const DB_PASSWORD = 'postgres';

let pgInstance = null;

function getPgResourcesDir() {
  const packaged = path.join(process.resourcesPath, 'pg', 'node_modules');
  if (fs.existsSync(packaged)) return packaged;
  return path.join(__dirname, '..', 'desktop-resources', 'pg', 'node_modules');
}

function getDbResourcesDir() {
  const packaged = path.join(process.resourcesPath, 'db');
  if (fs.existsSync(packaged)) return packaged;
  return path.join(__dirname, '..', 'desktop-resources', 'db');
}

function userDataLog(tag, message) {
  try {
    const logPath = path.join(app.getPath('userData'), 'db.log');
    const line = `${new Date().toISOString()} [${tag}] ${message}\n`;
    fs.appendFileSync(logPath, line);
  } catch {}
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => resolve(false));
    srv.listen(port, '127.0.0.1', () => {
      srv.close(() => resolve(true));
    });
  });
}

async function runSqlFile(client, filePath, tag) {
  const sql = fs.readFileSync(filePath, 'utf8');
  userDataLog('info', `${tag}: applying ${path.basename(filePath)} (${sql.length} bytes)`);
  await client.query(sql);
  await client.query('SET search_path TO public');
  userDataLog('info', `${tag}: applied ${path.basename(filePath)} OK`);
}

async function findFreeDbPort() {
  for (let port = DB_PORT_PREFERRED; port <= DB_PORT_SCAN_LAST; port += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (await isPortFree(port)) {
      activeDbPort = port;
      return port;
    }
  }
  throw new Error(`No free database port in range ${DB_PORT_PREFERRED}-${DB_PORT_SCAN_LAST}`);
}

async function startDatabase() {
  await findFreeDbPort();
  userDataLog('info', `starting embedded postgres on port ${activeDbPort}`);

  const pgModulesDir = getPgResourcesDir();
  const dbDir = getDbResourcesDir();
  const entry = path.join(pgModulesDir, 'embedded-postgres', 'dist', 'index.js');
  if (!fs.existsSync(entry)) {
    throw new Error(`embedded-postgres not found at ${entry}`);
  }

  const { default: EmbeddedPostgres } = await import(pathToFileURL(entry).href);
  const dataDir = path.join(app.getPath('userData'), 'pgdata');
  fs.mkdirSync(dataDir, { recursive: true });

  const freshCluster = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));

  pgInstance = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: DB_USER,
    password: DB_PASSWORD,
    port: activeDbPort,
    authMethod: 'password',
    persistent: true,
    onLog: (msg) => userDataLog('pg', String(msg).trim()),
    onError: (err) => userDataLog('pg-error', String(err && (err.stack || err.message || err))),
  });

  if (freshCluster) {
    userDataLog('info', 'first run: initialising cluster');
    await pgInstance.initialise();
  }

  userDataLog('info', 'starting postgres server');
  await pgInstance.start();
  userDataLog('info', 'postgres is ready to accept connections');

  const adminClient = pgInstance.getPgClient('postgres', '127.0.0.1');
  await adminClient.connect();

  const dbExists = await adminClient
    .query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME])
    .then((r) => r.rowCount > 0);

  const dbClient = pgInstance.getPgClient(DB_NAME, '127.0.0.1');

  if (!dbExists) {
    userDataLog('info', `creating database ${DB_NAME}`);
    await adminClient.query(`CREATE DATABASE ${adminClient.escapeIdentifier(DB_NAME)}`);
    await dbClient.connect();
    await runSqlFile(dbClient, path.join(dbDir, 'schema.sql'), 'init');
  } else {
    await dbClient.connect();
    userDataLog('info', `database ${DB_NAME} already exists`);
  }

  // Always run idempotent migrations (safe on existing DBs) so upgrades add new tables/columns (e.g., product_type) without losing data.
  // Seed is also idempotent (WHERE NOT EXISTS). The bravo.schema.ok flag is kept for diagnostics only.
  const migrationsDir = path.join(dbDir, 'migrations');
  if (fs.existsSync(migrationsDir)) {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    for (const f of files) {
      await runSqlFile(dbClient, path.join(migrationsDir, f), 'migrate');
    }
  }
  const seedFile = path.join(dbDir, 'seed.sql');
  if (fs.existsSync(seedFile)) {
    await runSqlFile(dbClient, seedFile, 'seed');
  }
  try {
    fs.writeFileSync(path.join(dataDir, 'bravo.schema.ok'), new Date().toISOString());
  } catch {}

  await adminClient.end();
  await dbClient.end();

  const connectionString = `postgresql://${DB_USER}:${DB_PASSWORD}@127.0.0.1:${activeDbPort}/${DB_NAME}`;
  userDataLog('info', 'database ready');
  return connectionString;
}

async function stopDatabase() {
  if (pgInstance) {
    userDataLog('info', 'stopping postgres');
    try {
      await pgInstance.stop();
    } catch (err) {
      userDataLog('stop-error', String(err && (err.stack || err.message || err)));
    }
    pgInstance = null;
  }
}

module.exports = { startDatabase, stopDatabase, getPort: () => activeDbPort };