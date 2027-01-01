'use strict';
const fs = require('fs');

const BACKUP_EVERY_MS = 60 * 60 * 1000;

/** Writes to a new file first and then swaps it in, so a crash can never leave half a file behind. */
function writeFileSafely(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  const fd = fs.openSync(tmp, 'w', 0o600);
  try {
    fs.writeFileSync(fd, text, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}

function parse(file) {
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not a data file');
  return value;
}

/**
 * The site's data in one JSON file. A damaged file is never taken for an empty one:
 * the last good copy is used, and without one reading fails instead of losing everything.
 */
function createJsonStore(file) {
  const backup = `${file}.last-good`;

  function read() {
    try {
      return parse(file);
    } catch (err) {
      if (!fs.existsSync(file) && !fs.existsSync(backup)) return null; // first start
      let saved;
      try {
        saved = parse(backup);
      } catch {
        throw new Error(`Data file is damaged and there is no good copy: ${err.message}`);
      }
      console.error('Data file was damaged; continuing with the last good copy.');
      if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.damaged-${Date.now()}`);
      writeFileSafely(file, JSON.stringify(saved, null, 2));
      return saved;
    }
  }

  function write(value) {
    const age = fs.existsSync(backup) ? Date.now() - fs.statSync(backup).mtimeMs : Infinity;
    if (age > BACKUP_EVERY_MS && fs.existsSync(file)) {
      try {
        writeFileSafely(backup, JSON.stringify(parse(file), null, 2));
      } catch (err) {
        console.error('Could not refresh the last good copy:', err.message);
      }
    }
    // Without indentation: it is written on every login, and a third smaller that way
    writeFileSafely(file, JSON.stringify(value));
  }

  return { read, write };
}

module.exports = { createJsonStore };
