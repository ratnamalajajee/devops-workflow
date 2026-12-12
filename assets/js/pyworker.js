// Python in the browser: Pyodide (CPython compiled to WebAssembly) running in a Web Worker,
// so a long or endless loop never freezes the page; the page stops it by ending the worker.
// Used by assets/js/python.js. Nothing is sent to a server: the code runs in the reader's browser.
//
// Messages in:  { type: 'run', id, code, session, fresh, repl, stdin: [lines] }
// Messages out: { type: 'ready', python } | { type: 'fail', text } | { type: 'status', id, text }
//               { type: 'out' | 'err' | 'in', id, text } | { type: 'done', id, ok }
'use strict';

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
importScripts(PYODIDE + 'pyodide.js');

// ---------- sample files in data/ (the lessons read these, like a script on a real server would) ----------
const day = (offset) => {
  const d = new Date(Date.now() + offset * 86400000);
  return d.toISOString().slice(0, 10);
};

const APP_LOG = `2026-12-01 09:58:12 INFO  web  Server started on port 8080
2026-12-01 09:58:13 INFO  api  Connected to database orders-db
2026-12-01 10:00:01 INFO  api  GET /health 200 4ms
2026-12-01 10:00:07 INFO  api  GET /orders 200 38ms
2026-12-01 10:00:09 WARN  api  Slow query on orders table: 1250ms
2026-12-01 10:00:15 INFO  web  GET / 200 12ms
2026-12-01 10:01:02 ERROR api  Database connection timeout after 5000ms
2026-12-01 10:01:03 INFO  api  Retrying database connection (1/3)
2026-12-01 10:01:08 ERROR api  Database connection timeout after 5000ms
2026-12-01 10:01:09 INFO  api  Retrying database connection (2/3)
2026-12-01 10:01:11 INFO  api  Connected to database orders-db
2026-12-01 10:02:30 WARN  web  Disk usage 85% on /var/log
2026-12-01 10:03:00 INFO  api  GET /orders/1042 200 21ms
2026-12-01 10:03:05 ERROR web  Upstream api returned 502
2026-12-01 10:03:06 INFO  api  POST /orders 201 64ms
2026-12-01 10:04:44 WARN  api  Memory usage 78% (limit 80%)
2026-12-01 10:05:00 INFO  cron Backup job started
2026-12-01 10:05:41 INFO  cron Backup job finished in 41s
2026-12-01 10:06:12 ERROR api  Payment service unavailable: HTTP 503
2026-12-01 10:06:13 ERROR api  Payment service unavailable: HTTP 503
2026-12-01 10:06:20 INFO  api  GET /health 200 5ms
2026-12-01 10:07:01 WARN  web  Certificate for shop.example.com expires in 9 days
2026-12-01 10:08:15 INFO  web  GET /cart 200 18ms
2026-12-01 10:09:59 ERROR api  Database connection timeout after 5000ms
2026-12-01 10:10:00 INFO  api  GET /health 200 6ms
`;

const ACCESS_LOG = `203.0.113.10 - - [01/Dec/2026:10:00:01 +0000] "GET /health HTTP/1.1" 200 2 "-" "kube-probe/1.31"
198.51.100.23 - - [01/Dec/2026:10:00:07 +0000] "GET /orders HTTP/1.1" 200 5120 "-" "Mozilla/5.0"
203.0.113.10 - - [01/Dec/2026:10:00:31 +0000] "GET /health HTTP/1.1" 200 2 "-" "kube-probe/1.31"
192.0.2.55 - - [01/Dec/2026:10:01:02 +0000] "GET /admin HTTP/1.1" 404 153 "-" "curl/8.5.0"
198.51.100.23 - - [01/Dec/2026:10:01:15 +0000] "POST /orders HTTP/1.1" 201 312 "-" "Mozilla/5.0"
192.0.2.55 - - [01/Dec/2026:10:01:16 +0000] "GET /wp-login.php HTTP/1.1" 404 153 "-" "curl/8.5.0"
192.0.2.55 - - [01/Dec/2026:10:01:17 +0000] "GET /.env HTTP/1.1" 404 153 "-" "curl/8.5.0"
198.51.100.40 - - [01/Dec/2026:10:02:44 +0000] "GET /cart HTTP/1.1" 200 2048 "-" "Mozilla/5.0"
198.51.100.40 - - [01/Dec/2026:10:03:05 +0000] "GET /checkout HTTP/1.1" 502 166 "-" "Mozilla/5.0"
203.0.113.10 - - [01/Dec/2026:10:03:31 +0000] "GET /health HTTP/1.1" 200 2 "-" "kube-probe/1.31"
198.51.100.23 - - [01/Dec/2026:10:04:12 +0000] "GET /orders/1042 HTTP/1.1" 200 734 "-" "Mozilla/5.0"
198.51.100.77 - - [01/Dec/2026:10:06:12 +0000] "POST /pay HTTP/1.1" 503 190 "-" "Mozilla/5.0"
198.51.100.77 - - [01/Dec/2026:10:06:13 +0000] "POST /pay HTTP/1.1" 503 190 "-" "Mozilla/5.0"
192.0.2.55 - - [01/Dec/2026:10:07:40 +0000] "GET /admin HTTP/1.1" 404 153 "-" "curl/8.5.0"
198.51.100.40 - - [01/Dec/2026:10:08:15 +0000] "GET /cart HTTP/1.1" 200 2048 "-" "Mozilla/5.0"
203.0.113.10 - - [01/Dec/2026:10:09:31 +0000] "GET /health HTTP/1.1" 200 2 "-" "kube-probe/1.31"
198.51.100.23 - - [01/Dec/2026:10:09:50 +0000] "GET /orders HTTP/1.1" 500 98 "-" "Mozilla/5.0"
`;

const SERVERS = [
  { name: 'web-01', env: 'prod', role: 'web', ip: '10.0.1.11', cpu_pct: 42, disk_pct: 61, status: 'running' },
  { name: 'web-02', env: 'prod', role: 'web', ip: '10.0.2.12', cpu_pct: 91, disk_pct: 58, status: 'running' },
  { name: 'api-01', env: 'prod', role: 'api', ip: '10.0.1.21', cpu_pct: 67, disk_pct: 88, status: 'running' },
  { name: 'db-01', env: 'prod', role: 'db', ip: '10.0.3.31', cpu_pct: 35, disk_pct: 93, status: 'running' },
  { name: 'web-dev-01', env: 'dev', role: 'web', ip: '10.1.1.11', cpu_pct: 5, disk_pct: 22, status: 'stopped' },
  { name: 'api-dev-01', env: 'dev', role: 'api', ip: '10.1.1.21', cpu_pct: 12, disk_pct: 30, status: 'running' }
];

const CONFIG_YAML = `# Deployment settings for the shop app, one block per environment
app: shop
image: registry.example.com/shop/api
environments:
  dev:
    tag: "1.8.0"
    replicas: 1
    cpu: 250m
    memory: 256Mi
    debug: true
  staging:
    tag: "1.8.0"
    replicas: 2
    cpu: 500m
    memory: 512Mi
    debug: false
  prod:
    tag: "1.7.3"
    replicas: 1
    cpu: 1000m
    memory: 1Gi
    debug: false
alerts:
  cpu_pct: 80
  disk_pct: 85
  email: oncall@example.com
`;

const hosts = ['web-01', 'web-02', 'api-01', 'db-01'];
const base = { 'web-01': [40, 55, 61], 'web-02': [78, 60, 58], 'api-01': [55, 70, 88], 'db-01': [30, 82, 93] };
const bump = [[0, 0], [6, 1], [12, 2], [21, 2], [9, 3], [3, 3]];
const METRICS_CSV = 'timestamp,host,cpu_pct,mem_pct,disk_pct\n' + bump.map(([c, d], i) =>
  hosts.map((h) => {
    const [cpu, mem, disk] = base[h];
    return `2026-12-01T10:0${i}:00Z,${h},${Math.min(99, cpu + c)},${mem + (i % 3)},${Math.min(99, disk + d * (h === 'db-01' ? 2 : 1))}`;
  }).join('\n')).join('\n') + '\n';

// certificate expiry dates are relative to today, so the lesson always shows a mix
const CERTS = [
  { domain: 'shop.example.com', expires: day(9) },
  { domain: 'api.example.com', expires: day(64) },
  { domain: 'admin.example.com', expires: day(-2) },
  { domain: 'status.example.com', expires: day(27) }
];

const README = `Sample files for the Python Lab (DevOps Launchpad). They live only in this browser tab.
  app.log       application log: time, level, service, message
  access.log    web server access log (combined format)
  servers.json  a small server inventory
  config.yaml   deployment settings per environment
  metrics.csv   CPU, memory and disk per host, every minute
  certs.json    TLS certificates and their expiry dates
`;

const SAMPLE = {
  'data/README.txt': README,
  'data/app.log': APP_LOG,
  'data/access.log': ACCESS_LOG,
  'data/servers.json': JSON.stringify(SERVERS, null, 2) + '\n',
  'data/config.yaml': CONFIG_YAML,
  'data/metrics.csv': METRICS_CSV,
  'data/certs.json': JSON.stringify(CERTS, null, 2) + '\n'
};

// ---------- the Python side: run code, keep sessions, show short tracebacks ----------
const HELPER = `
import sys, traceback
from pyodide.code import eval_code_async

_sessions = {}
FILE = "<your code>"

def _clean(te, seen=None):
    seen = seen if seen is not None else set()
    if te is None or id(te) in seen:
        return
    seen.add(id(te))
    te.stack = traceback.StackSummary.from_list([f for f in te.stack if f.filename == FILE])
    _clean(te.__cause__, seen)
    _clean(te.__context__, seen)

async def _run(code, session, fresh, repl):
    if session is None:
        ns = {"__name__": "__main__"}
    else:
        if fresh or session not in _sessions:
            _sessions[session] = {"__name__": "__main__"}
        ns = _sessions[session]
    try:
        result = await eval_code_async(code, ns, filename=FILE, return_mode="last_expr" if repl else "none")
        if repl and result is not None:
            print(repr(result))
        return True
    except SystemExit as e:
        if e.code not in (None, 0):
            print(e.code if isinstance(e.code, str) else f"(the program stopped with exit code {e.code})", file=sys.stderr)
        return e.code in (None, 0)
    except BaseException as e:
        te = traceback.TracebackException.from_exception(e)
        _clean(te)
        print("".join(te.format()), end="", file=sys.stderr)
        return False
    finally:
        sys.stdout.flush(); sys.stderr.flush()
`;

let py = null;
let current = null;     // id of the run in progress
let stdinLines = [];
const send = (type, extra) => postMessage(Object.assign({ type, id: current }, extra || {}));

function stream(kind) {
  const dec = new TextDecoder();
  // isatty: Python then flushes after every line, so output appears while a long script runs
  return { isatty: true, write: (buf) => { send(kind, { text: dec.decode(buf, { stream: true }) }); return buf.length; } };
}

const ready = (async () => {
  py = await loadPyodide({ indexURL: PYODIDE });
  py.setStdout(stream('out'));
  py.setStderr(stream('err'));
  py.setStdin({
    stdin: () => {
      if (!stdinLines.length) return null;     // end of input: input() raises EOFError
      const line = stdinLines.shift();
      send('in', { text: line + '\n' });
      return line;
    }
  });
  py.FS.mkdirTree('/home/pyodide/data');
  for (const [path, text] of Object.entries(SAMPLE)) py.FS.writeFile('/home/pyodide/' + path, text);
  py.FS.chdir('/home/pyodide');
  await py.runPythonAsync(HELPER);
  postMessage({ type: 'ready', python: py.runPython('import sys; sys.version.split()[0]') });
})().catch((e) => postMessage({ type: 'fail', text: String((e && e.message) || e) }));

// one run at a time, in order
let queue = Promise.resolve();
self.onmessage = (e) => {
  const m = e.data;
  if (m.type !== 'run') return;
  queue = queue.then(async () => {
    try { await ready; } catch (err) { return; }
    current = m.id;
    stdinLines = (m.stdin || []).slice();
    let ok = false;
    try {
      await py.loadPackagesFromImports(m.code, { messageCallback: (t) => send('status', { text: t }), errorCallback: () => {} });
    } catch (err) { /* an unknown import is reported by Python itself */ }
    try {
      ok = await py.globals.get('_run')(m.code, m.session ?? null, !!m.fresh, !!m.repl);
    } catch (err) {
      send('err', { text: String((err && err.message) || err) + '\n' });
    }
    send('done', { ok: !!ok });
    current = null;
  });
};
