import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { CourseAccessStore } from './courseAccessStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveDbPath(): string {
  return (
    process.env.COURSE_ACCESS_DB_PATH?.trim() ||
    path.resolve(__dirname, '../../.data/course-access.sqlite')
  );
}

function runBackup(destinationArg?: string) {
  const dbPath = resolveDbPath();
  if (!fs.existsSync(dbPath)) {
    console.error(`No course-access SQLite database found at: ${dbPath}`);
    process.exit(1);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const destinationPath = path.resolve(
    destinationArg?.trim() ||
      path.join(path.dirname(dbPath), `course-access-backup-${timestamp}.sqlite`)
  );

  const store = new CourseAccessStore(dbPath);
  try {
    if (!store.verifyIntegrity()) {
      console.error('Source database failed PRAGMA integrity_check; aborting backup.');
      process.exit(1);
    }
    store.backupToFile(destinationPath);
    const verifiedBackup = new CourseAccessStore(destinationPath);
    try {
      const ok = verifiedBackup.verifyIntegrity();
      const count = verifiedBackup.countAccessRecords();
      if (!ok) {
        console.error('Created backup failed integrity verification.');
        process.exit(1);
      }
      console.log(
        `Backup complete: ${destinationPath} (integrity=ok, course_access_records=${count})`
      );
    } finally {
      verifiedBackup.close();
    }
  } finally {
    store.close();
  }
}

function runRestore(sourceArg?: string) {
  if (!sourceArg?.trim()) {
    console.error('Usage: tsx src/server/dbMaintenance.ts restore <path-to-backup.sqlite>');
    process.exit(1);
  }

  const sourcePath = path.resolve(sourceArg.trim());
  if (!fs.existsSync(sourcePath)) {
    console.error(`Backup file not found: ${sourcePath}`);
    process.exit(1);
  }

  const candidateStore = new CourseAccessStore(sourcePath);
  let backupCount = 0;
  try {
    if (!candidateStore.verifyIntegrity()) {
      console.error('Backup file failed PRAGMA integrity_check; restore aborted.');
      process.exit(1);
    }
    backupCount = candidateStore.countAccessRecords();
  } finally {
    candidateStore.close();
  }

  const targetDbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(targetDbPath), { recursive: true });
  for (const suffix of ['', '-wal', '-shm']) {
    const fileToClean = `${targetDbPath}${suffix}`;
    if (fs.existsSync(fileToClean)) {
      fs.unlinkSync(fileToClean);
    }
  }

  const sourceStore = new CourseAccessStore(sourcePath);
  try {
    sourceStore.backupToFile(targetDbPath);
  } finally {
    sourceStore.close();
  }

  const restoredStore = new CourseAccessStore(targetDbPath);
  try {
    if (!restoredStore.verifyIntegrity()) {
      console.error('Restored database failed integrity check.');
      process.exit(1);
    }
    console.log(
      `Restore complete: ${targetDbPath} (integrity=ok, course_access_records=${backupCount})`
    );
  } finally {
    restoredStore.close();
  }
}

function runVerify() {
  const dbPath = resolveDbPath();
  if (!fs.existsSync(dbPath)) {
    console.log(`Database does not exist yet at ${dbPath} (0 records).`);
    return;
  }
  const store = new CourseAccessStore(dbPath);
  try {
    const ok = store.verifyIntegrity();
    const count = store.countAccessRecords();
    if (!ok) {
      console.error(`Database integrity check failed at ${dbPath}`);
      process.exit(1);
    }
    console.log(`Database verified: ${dbPath} (integrity=ok, course_access_records=${count})`);
  } finally {
    store.close();
  }
}

const [command, arg] = process.argv.slice(2);
if (command === 'backup') {
  runBackup(arg);
} else if (command === 'restore') {
  runRestore(arg);
} else if (command === 'verify') {
  runVerify();
} else {
  console.error('Usage: tsx src/server/dbMaintenance.ts <backup|restore|verify> [path]');
  process.exit(1);
}
