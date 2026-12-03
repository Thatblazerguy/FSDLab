// After npm install: let node-pty start terminals on macOS (its spawn-helper must be executable).
// Does nothing on Windows.
'use strict';
const fs = require('fs');
const path = require('path');
if (process.platform !== 'win32') {
  const dir = path.join(__dirname, 'node_modules', 'node-pty', 'prebuilds');
  try { for (const d of fs.readdirSync(dir)) { const f = path.join(dir, d, 'spawn-helper'); if (fs.existsSync(f)) fs.chmodSync(f, 0o755); } } catch { /* not there */ }
}
