import type { DatabaseSync } from 'node:sqlite';
import { queueMigration } from './queue-migration.js';
import { orderMigration } from './order-migration.js';

export interface Migration {
  version: number;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    version: 1,
    sql: `CREATE TABLE application_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    ) STRICT;
    INSERT INTO application_metadata (key, value) VALUES ('foundation', '1');`,
  },
  {
    version: 2,
    sql: `CREATE TABLE clients (
      id TEXT PRIMARY KEY, extension_id TEXT NOT NULL, public_key TEXT NOT NULL,
      fingerprint TEXT NOT NULL, authorized_at INTEGER, revoked_at INTEGER,
      UNIQUE(extension_id, fingerprint)
    ) STRICT;
    CREATE TABLE pairing_requests (
      id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
      code TEXT NOT NULL, expires_at INTEGER NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('pending','approved','cancelled'))
    ) STRICT;
    CREATE TABLE challenges (
      id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
      payload TEXT NOT NULL, expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE simulations (
      id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
      connection_id TEXT NOT NULL, request_id TEXT NOT NULL,
      duration_ms INTEGER NOT NULL, state TEXT NOT NULL
      CHECK(state IN ('sent','running','completed','interrupted')),
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
      UNIQUE(client_id, request_id)
    ) STRICT;
    CREATE TABLE simulation_events (
      id INTEGER PRIMARY KEY, simulation_id TEXT NOT NULL REFERENCES simulations(id),
      state TEXT NOT NULL, at INTEGER NOT NULL, reason TEXT NOT NULL
    ) STRICT;
    CREATE INDEX pairing_expiry ON pairing_requests(expires_at);
    CREATE INDEX challenge_expiry ON challenges(expires_at);`,
  },
  { version: 3, sql: queueMigration },
  {
    version: 4,
    sql: `CREATE TABLE queue_checkpoints (
    sequence INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id TEXT NOT NULL REFERENCES queue_tasks(id),
    attempt_id TEXT NOT NULL REFERENCES queue_attempts(id),
    stage TEXT NOT NULL, at INTEGER NOT NULL, payload TEXT NOT NULL,
    UNIQUE(attempt_id,stage)
  ) STRICT;`,
  },
  {
    version: 5,
    sql: `CREATE TABLE flow_batches (
      id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
      name TEXT NOT NULL, mode TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('draft','creating','ready','uncertain')),
      project_id TEXT, project_title TEXT, creation_attempt_id TEXT,
      revision INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX batches_client ON flow_batches(client_id);
    ALTER TABLE queue_tasks ADD COLUMN batch_id TEXT REFERENCES flow_batches(id);`,
  },
  {
    version: 6,
    sql: `CREATE TABLE dispatch_commands (
      id TEXT PRIMARY KEY,client_id TEXT NOT NULL REFERENCES clients(id),
      body TEXT NOT NULL,body_hash TEXT NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('pending','queued','blocked')),
      message TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX dispatch_client ON dispatch_commands(client_id,created_at);
    CREATE INDEX dispatch_manifest ON dispatch_commands(client_id,json_extract(body,'$.manifest.id'));`,
  },
  { version: 7, sql: orderMigration },
  {
    version: 8,
    sql: `CREATE TABLE order_library_bindings (
    order_id TEXT NOT NULL REFERENCES production_orders(id),
    lease_id TEXT NOT NULL, revision TEXT NOT NULL,
    PRIMARY KEY(order_id,lease_id)
  ) STRICT;`,
  },
  {
    version: 9,
    sql: `ALTER TABLE dispatch_commands ADD COLUMN failure TEXT;
    CREATE TABLE dispatch_recoveries (
      sequence INTEGER PRIMARY KEY, dispatch_id TEXT NOT NULL REFERENCES dispatch_commands(id),
      review_hash TEXT NOT NULL, previous_body TEXT NOT NULL, previous_message TEXT NOT NULL,
      previous_failure TEXT, authorized_at INTEGER NOT NULL, UNIQUE(dispatch_id,review_hash)
    ) STRICT;`,
  },
  {
    version: 10,
    sql: `CREATE TABLE dispatch_closures (
      dispatch_id TEXT PRIMARY KEY REFERENCES dispatch_commands(id),
      review_hash TEXT NOT NULL, preparation_hash TEXT NOT NULL,
      note TEXT NOT NULL, closed_at INTEGER NOT NULL
    ) STRICT;`,
  },
  {
    version: 11,
    sql: `ALTER TABLE production_orders ADD COLUMN public_number INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE production_orders ADD COLUMN number_cycle INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE production_orders ADD COLUMN archived_at INTEGER;
    UPDATE production_orders SET public_number=number;
    CREATE UNIQUE INDEX order_public_number ON production_orders(number_cycle,public_number);
    INSERT INTO application_metadata(key,value) VALUES ('orders_cycle','0');
    CREATE TABLE queue_visibility (
      task_id TEXT PRIMARY KEY REFERENCES queue_tasks(id), revision INTEGER NOT NULL, cleared_at INTEGER NOT NULL
    ) STRICT;`,
  },
  {
    version: 12,
    sql: `CREATE TABLE queue_flow_retry_authorizations (
      task_id TEXT NOT NULL REFERENCES queue_tasks(id), attempt_number INTEGER NOT NULL CHECK(attempt_number>1),
      input_hash TEXT NOT NULL, request_id TEXT NOT NULL, approved_at INTEGER NOT NULL,
      origin TEXT NOT NULL CHECK(origin IN ('orders','extension')),
      PRIMARY KEY(task_id,attempt_number)
    ) STRICT;`,
  },
  {
    version: 13,
    sql: `CREATE TABLE order_auto_retry_authorizations (
      id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES production_orders(id),
      authorized_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER
    ) STRICT;
    CREATE INDEX order_auto_retry_active ON order_auto_retry_authorizations(order_id,expires_at) WHERE revoked_at IS NULL;
    ALTER TABLE queue_flow_retry_authorizations ADD COLUMN policy_id TEXT REFERENCES order_auto_retry_authorizations(id);`,
  },
  {
    version: 14,
    sql: `CREATE TABLE queue_flow_revisions (
      id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES queue_tasks(id),
      base_attempt_id TEXT NOT NULL REFERENCES queue_attempts(id), task_revision INTEGER NOT NULL,
      input_hash TEXT NOT NULL, content TEXT NOT NULL, content_hash TEXT NOT NULL,
      source_image TEXT NOT NULL, created_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX flow_revisions_task ON queue_flow_revisions(task_id,created_at);
    ALTER TABLE queue_flow_retry_authorizations ADD COLUMN revision_id TEXT REFERENCES queue_flow_revisions(id);`,
  },
  {
    version: 15,
    sql: `ALTER TABLE queue_controls ADD COLUMN operator_paused INTEGER NOT NULL DEFAULT 0 CHECK(operator_paused IN (0,1));
    UPDATE queue_controls SET operator_paused=1 WHERE running=0;`,
  },
  {
    version: 16,
    sql: `CREATE TABLE queue_download_recoveries (
      id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id),
      task_id TEXT NOT NULL REFERENCES queue_tasks(id), attempt_id TEXT NOT NULL REFERENCES queue_attempts(id),
      task_revision INTEGER NOT NULL, command TEXT NOT NULL, body_hash TEXT NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('authorized','claimed','completed','failed')),
      authorized_at INTEGER NOT NULL, claimed_at INTEGER, finished_at INTEGER,
      video_media_id TEXT, download_id TEXT, result TEXT, error_code TEXT
    ) STRICT;
    CREATE UNIQUE INDEX download_recovery_active ON queue_download_recoveries(task_id)
      WHERE state IN ('authorized','claimed');`,
  },
  {
    version: 17,
    sql: `CREATE TABLE queue_task_substitutions (
      original_task_id TEXT PRIMARY KEY REFERENCES queue_tasks(id),
      replacement_task_id TEXT NOT NULL UNIQUE REFERENCES queue_tasks(id),
      request_id TEXT NOT NULL, authorized_at INTEGER NOT NULL,
      original_input_hash TEXT NOT NULL, replacement_input_hash TEXT NOT NULL,
      evidence TEXT NOT NULL,
      CHECK(original_task_id<>replacement_task_id)
    ) STRICT;`,
  },
  {
    version: 18,
    sql: `CREATE TABLE order_model_replacements (
      id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES production_orders(id),
      client_id TEXT NOT NULL REFERENCES clients(id), preparation_hash TEXT NOT NULL,
      image_model TEXT NOT NULL, authorized_at INTEGER NOT NULL, result TEXT NOT NULL
    ) STRICT;
    CREATE TABLE dispatch_model_revisions (
      dispatch_id TEXT PRIMARY KEY REFERENCES dispatch_commands(id),
      request_id TEXT NOT NULL REFERENCES order_model_replacements(id),
      previous_body_hash TEXT NOT NULL, body TEXT NOT NULL, body_hash TEXT NOT NULL
    ) STRICT;`,
  },
];

export function migrate(
  database: DatabaseSync,
  steps: readonly Migration[] = migrations,
): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ) STRICT`);
    const applied = database
      .prepare('SELECT version FROM schema_migrations ORDER BY version')
      .all();
    const expectedPrefix = steps
      .slice(0, applied.length)
      .map((step) => step.version);
    if (applied.some((row, index) => row.version !== expectedPrefix[index])) {
      throw new Error('Unsupported database migration history');
    }
    const record = database.prepare(
      'INSERT INTO schema_migrations (version) VALUES (?)',
    );
    for (const step of steps.slice(applied.length)) {
      database.exec(step.sql);
      record.run(step.version);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
