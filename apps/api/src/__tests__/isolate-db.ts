// Per-file test database isolation.
//
// `node --test` spawns each test file in its own subprocess. Pointing each
// subprocess at a unique DB file makes the suite independent of run order,
// parallelism, and any stale shared consul-test.db left by earlier runs —
// the `npm test` rm -f preamble only guards that one invocation path, and
// runners that invoke test files directly (gstack pregate lanes, CI shards,
// editors) do not perform it.
//
// Import this module FIRST in every test file, before '../db/sqlite.js', so
// CONSUL_DB_PATH is set before the consulDb singleton reads it.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dbName = `consul-test-${process.pid}-${crypto.randomBytes(4).toString('hex')}.db`;
process.env.CONSUL_DB_PATH = dbName;

const root = process.cwd().includes(path.join('apps', 'api'))
  ? path.resolve(process.cwd(), '../..')
  : process.cwd();
const dataDir = path.resolve(root, 'data');

process.on('exit', () => {
  for (const suffix of ['', '-shm', '-wal']) {
    try {
      fs.unlinkSync(path.join(dataDir, dbName + suffix));
    } catch {
      // Best effort — the file may never have been created.
    }
  }
});
