// ./test in a lab folder: runs setup.sh once, then every test (visible and hidden), like the lab.
'use strict';
const { MongoMemoryServer } = require('mongodb-memory-server');
const { runSuite } = require('./runner');
const { byId } = require('./workspace');

const [id, dir] = process.argv.slice(2);
const onlyVisible = process.argv.includes('--visible');
const q = byId(id);
if (!q || !dir) { console.error('usage: ./test  (run it inside an exercise folder)'); process.exit(2); }

const C = process.stdout.isTTY ? { g: s => `\x1b[32m${s}\x1b[0m`, r: s => `\x1b[31m${s}\x1b[0m`, y: s => `\x1b[33m${s}\x1b[0m`, d: s => `\x1b[2m${s}\x1b[0m`, b: s => `\x1b[1m${s}\x1b[0m` } : { g: s => s, r: s => s, y: s => s, d: s => s, b: s => s };

(async () => {
  console.log(C.b(`${q.code} ${q.title}`) + C.d('  (practice tests)'));
  const mongo = q.kind === 'crud' ? await MongoMemoryServer.create() : null;
  const base = mongo ? mongo.getUri() : 'mongodb://127.0.0.1:1/';
  let setupShown = false;
  const out = await runSuite(q, dir, base, {
    all: !onlyVisible,
    onEvent: ev => {
      if (ev.type === 'setup') process.stdout.write(C.d('Running sh setup.sh …\n'));
      if (ev.type === 'setup-log' && ev.text.trim()) { setupShown = true; process.stdout.write(C.d(ev.text)); }
      if (ev.type === 'start') console.log((setupShown ? '\n' : '') + `Running ${ev.total} tests\n`);
      if (ev.type === 'result') {
        const tag = ev.hidden ? C.d(' [hidden]') : '';
        console.log(`  ${ev.pass ? C.g('✓ PASS') : C.r('✗ FAIL')}  ${ev.name}${tag}`);
        if (!ev.pass) {
          console.log('          ' + ev.msg);
          if (ev.hint) console.log('          ' + C.y('Hint: ' + ev.hint));
        }
      }
    },
  });
  const passed = out.filter(r => r.pass).length;
  console.log('\n' + (passed === out.length ? C.g(`All ${out.length} tests passed.`) : C.r(`${passed} of ${out.length} tests passed.`)));
  if (mongo) await mongo.stop();
  process.exit(passed === out.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
