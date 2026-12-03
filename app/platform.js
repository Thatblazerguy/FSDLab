// What differs between macOS / Linux and Windows: which shell runs setup.sh / start.sh and the
// terminal, and how a started server is stopped with everything it started.
// On Windows, Git Bash (from Git for Windows) is used when it is installed, so `sh setup.sh`,
// `./test` and the lab's shell lines work as they do on a Mac. Without it the terminal is
// PowerShell, and setup.sh / start.sh are run line by line with cmd.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const IS_WIN = process.platform === 'win32';

let bashPath;
function findBash() {
  if (bashPath !== undefined) return bashPath;
  bashPath = null;
  if (!IS_WIN) { bashPath = fs.existsSync('/bin/bash') ? '/bin/bash' : 'bash'; return bashPath; }
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.ProgramW6432, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean);
  for (const r of roots) { const p = path.join(r, 'Git', 'bin', 'bash.exe'); if (fs.existsSync(p)) return (bashPath = p); }
  // git.exe on the PATH lives in <Git>\cmd: bash is in <Git>\bin (never use System32\bash.exe: that is WSL)
  const w = spawnSync('where', ['git'], { encoding: 'utf8', windowsHide: true });
  for (const line of (w.stdout || '').split(/\r?\n/).filter(Boolean)) {
    const p = path.join(path.dirname(path.dirname(line.trim())), 'bin', 'bash.exe');
    if (fs.existsSync(p)) return (bashPath = p);
  }
  return bashPath;
}

// run `sh <file>` in dir, like the lab does
function runShFile(file, { cwd, env, detached } = {}) {
  const opts = { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true };
  if (!IS_WIN) return spawn('sh', [file], { ...opts, detached: !!detached });
  const bash = findBash();
  if (bash) return spawn(bash, [file], opts);
  // no Git Bash: the lab's scripts are plain command lines (npm install, node server.js), so cmd can run them
  const lines = fs.readFileSync(path.join(cwd, file), 'utf8').split(/\r?\n/).map(l => l.trim())
    .filter(l => l && !l.startsWith('#')).map(l => l.replace(/^exec\s+/, '').replace(/\$\{?(\w+)\}?/g, '%$1%'));
  const cmd = lines.length ? lines.join(' && ') : 'exit 0';
  return spawn(cmd, { ...opts, shell: true });
}

// stop a started process and everything it started (npm → node, sh → node …)
function killTree(child) {
  if (!child || !child.pid) return;
  if (IS_WIN) { spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }); return; }
  try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch { /* gone */ } }
}

// the shell for the integrated terminal
function terminalShell() {
  if (!IS_WIN) return { file: '/bin/bash', args: ['--norc', '--noprofile'], name: 'bash' };
  const bash = findBash();
  if (bash) return { file: bash, args: ['--norc', '--noprofile', '-i'], name: 'bash' };
  return { file: 'powershell.exe', args: ['-NoLogo'], name: 'powershell' };
}

module.exports = { IS_WIN, findBash, runShFile, killTree, terminalShell };
