// Python in the browser for DevOps Launchpad.
//  - PyRunner: starts Python (Pyodide, in assets/js/pyworker.js) on first use and runs code there.
//  - "▶ Run" on ```python / ```pyrun code blocks: runs the block, shows the output under it, lets you edit it.
//  - PyTerm.element(): the Python terminal in the Practice lab (editor + >>> prompt).
// The code runs inside the reader's browser tab. Nothing is sent to a server.
(function () {
  'use strict';
  const WORKER = 'assets/js/pyworker.js';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- runner ----------
  const R = { worker: null, ready: null, python: '', seq: 0, runs: new Map(), listeners: new Set() };
  const notify = (state, text) => R.listeners.forEach((fn) => fn(state, text));

  function start() {
    if (R.ready) return R.ready;
    notify('busy', 'Starting Python… about 11 MB the first time, then it is cached');
    R.worker = new Worker(WORKER);
    R.ready = new Promise((resolve, reject) => {
      R.worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'ready') { R.python = m.python; notify('ready', `Python ${m.python} ready · runs in this tab`); resolve(); return; }
        if (m.type === 'fail') { notify('error', 'Python could not start: ' + m.text); reject(new Error(m.text)); return; }
        const run = R.runs.get(m.id);
        if (!run) return;
        if (m.type === 'done') { R.runs.delete(m.id); run.resolve({ ok: m.ok }); } else run.on(m.type, m.text);
      };
      R.worker.onerror = (e) => {
        const text = e.message || 'the Python worker could not load (check your connection)';
        notify('error', 'Python could not start: ' + text);
        reject(new Error(text));
      };
    });
    R.ready.catch(() => { R.worker && R.worker.terminate(); R.worker = null; R.ready = null; });
    return R.ready;
  }

  // run(code, { session, fresh, repl, stdin, on(type, text) }) -> Promise<{ ok, stopped }>
  async function run(code, opts = {}) {
    await start();
    const id = ++R.seq;
    return new Promise((resolve) => {
      R.runs.set(id, { resolve, on: opts.on || (() => {}) });
      R.worker.postMessage({ type: 'run', id, code, session: opts.session ?? null, fresh: !!opts.fresh,
        repl: !!opts.repl, stdin: opts.stdin || [] });
    });
  }

  // Stop = end the worker (the only way to stop an endless loop). The next run starts Python again.
  function stop() {
    if (R.worker) R.worker.terminate();
    R.worker = null; R.ready = null;
    R.runs.forEach((r) => r.resolve({ ok: false, stopped: true }));
    R.runs.clear();
    notify('idle', 'Python stopped · it starts again on the next run');
  }

  const busy = () => R.runs.size > 0;
  window.PyRunner = { start, run, stop, busy, onStatus: (fn) => R.listeners.add(fn), get python() { return R.python; } };

  // ---------- shared editing keys (Tab, Enter with indent, Ctrl+Enter) ----------
  // Works on a <textarea> and on a contenteditable="plaintext-only" <code>.
  function insertText(text) { document.execCommand('insertText', false, text); }
  function currentLine(el) {
    if (el.tagName === 'TEXTAREA') {
      const before = el.value.slice(0, el.selectionStart);
      return before.slice(before.lastIndexOf('\n') + 1);
    }
    const sel = getSelection();
    if (!sel.rangeCount) return '';
    const r = sel.getRangeAt(0).cloneRange();
    r.setStart(el, 0);
    const before = r.toString();
    return before.slice(before.lastIndexOf('\n') + 1);
  }
  function editKeys(el, onRun) {
    let escaped = false;
    el.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun(); return; }
      if (e.key === 'Escape') { escaped = true; return; }               // then Tab leaves the editor
      if (e.key === 'Tab' && !e.shiftKey && !escaped && !e.ctrlKey && !e.altKey) { e.preventDefault(); insertText('    '); return; }
      if (e.key === 'Enter' && !e.shiftKey) {
        const line = currentLine(el);
        const indent = (line.match(/^[ \t]*/) || [''])[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
        e.preventDefault();
        insertText('\n' + indent);
      }
      escaped = false;
    });
  }

  // ---------- output panel under a code block ----------
  const STATUS = { busy: 'busy', ready: 'ok', error: 'error', idle: 'idle' };
  function outPanel(block) {
    let out = block.querySelector('.py-out');
    if (out) return out;
    out = document.createElement('div');
    out.className = 'py-out';
    out.innerHTML =
      '<div class="py-out-bar"><span class="py-dot" aria-hidden="true"></span><span class="py-msg" role="status"></span>' +
      '<button type="button" class="py-btn py-stop">■ Stop</button>' +
      '<button type="button" class="py-btn py-edit">✎ Edit code</button>' +
      '<button type="button" class="py-btn py-reset" hidden>↺ Reset code</button>' +
      '<button type="button" class="py-btn py-close" aria-label="Close the output">✕</button></div>' +
      '<label class="py-stdin" hidden><span>Input for <code>input()</code>, one line each:</span><textarea rows="2" spellcheck="false"></textarea></label>' +
      '<pre class="py-term" aria-live="polite"></pre>';
    block.appendChild(out);
    out.querySelector('.py-stdin textarea').addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runBlock(block); }
    });
    return out;
  }
  function write(term, type, text) {
    const span = document.createElement('span');
    span.className = 't-' + type;          // t-out, t-err, t-in, t-echo, t-info
    span.textContent = text;
    term.appendChild(span);
    term.scrollTop = term.scrollHeight;
  }
  function setOut(out, state, msg) { out.dataset.state = state; out.querySelector('.py-msg').textContent = msg; }

  function makeEditable(block) {
    const code = block.querySelector('pre code');
    if (code.isContentEditable) return code;
    if (!block.dataset.orig) block.dataset.orig = code.innerHTML;
    code.setAttribute('contenteditable', 'plaintext-only');
    if (!code.isContentEditable) code.setAttribute('contenteditable', 'true');   // older browsers
    code.spellcheck = false;
    if (!code.dataset.keys) { code.dataset.keys = '1'; editKeys(code, () => runBlock(block)); }
    block.classList.add('is-editing');
    const out = block.querySelector('.py-out');
    if (out) { out.querySelector('.py-edit').hidden = true; out.querySelector('.py-reset').hidden = false; }
    return code;
  }

  async function runBlock(block) {
    if (block.dataset.running) return;
    block.classList.add('is-open');
    const t = block.querySelector('.code-toggle');
    if (t) t.setAttribute('aria-expanded', 'true');
    const codeEl = block.querySelector('pre code');
    const code = (codeEl.innerText || codeEl.textContent).replace(/ /g, ' ');   // innerText keeps typed line breaks
    const out = outPanel(block);
    const term = out.querySelector('.py-term');
    const stdinBox = out.querySelector('.py-stdin');
    const wantsInput = /\binput\s*\(/.test(code);
    const stdinText = stdinBox.querySelector('textarea');
    const firstAsk = wantsInput && stdinBox.hidden;
    stdinBox.hidden = !wantsInput;
    out.querySelector('.py-edit').hidden = block.classList.contains('is-editing');
    out.querySelector('.py-reset').hidden = !block.classList.contains('is-editing');
    if (firstAsk && !stdinText.value.trim()) {       // ask for the input before the first run
      term.textContent = '';
      setOut(out, 'idle', 'This code reads input(): type the answer in the box (one line per input()), then click ▶ Run again');
      stdinText.focus();
      return;
    }
    const stdin = wantsInput ? stdinText.value.split('\n').filter((l, i, a) => l || i < a.length - 1) : [];
    term.textContent = '';
    block.dataset.running = '1';
    setOut(out, 'busy', R.ready ? 'Running…' : 'Starting Python… about 11 MB the first time, then it is cached');
    const t0 = performance.now();
    let sawEOF = false;
    let exitCode = null;
    try {
      const res = await run(code, {
        stdin,
        on: (type, text) => {
          if (type === 'status') { setOut(out, 'busy', text); return; }
          if (type === 'err' && /EOFError/.test(text)) sawEOF = true;
          if (type === 'err' && /exit code (\d+)\)/.test(text)) exitCode = RegExp.$1;
          if (out.dataset.state === 'busy') setOut(out, 'busy', 'Running…');
          write(term, type, text);
        }
      });
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      if (res.stopped) setOut(out, 'idle', 'Stopped');
      else if (res.ok) setOut(out, 'ok', `Done in ${secs} s` + (term.textContent ? '' : ' · no output'));
      else if (exitCode) setOut(out, 'error', `Exit code ${exitCode}: the script reports a failure (a pipeline step would fail)`);
      else setOut(out, 'error', sawEOF ? 'input() had no line to read: type it in the box above and run again' : 'Error: see the message below');
    } catch (e) {
      setOut(out, 'error', e.message);
    }
    delete block.dataset.running;
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.py-run, .py-stop, .py-edit, .py-reset, .py-close');
    if (!b) return;
    const block = b.closest('.code');
    if (!block || block.closest('.pyterm')) return;
    if (b.classList.contains('py-run')) runBlock(block);
    else if (b.classList.contains('py-stop')) stop();
    else if (b.classList.contains('py-edit')) { makeEditable(block).focus(); }
    else if (b.classList.contains('py-reset')) {
      const code = block.querySelector('pre code');
      if (block.dataset.orig) code.innerHTML = block.dataset.orig;
    } else if (b.classList.contains('py-close')) { const o = block.querySelector('.py-out'); if (o) o.remove(); }
  });
  // ```pyrun blocks are editable from the start
  const markEditable = (root) => root.querySelectorAll('.code[data-edit]').forEach((b) => makeEditable(b));
  const mainEl = document.getElementById('main') || document.body;
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && !n.closest('.py-out, .pyterm') && markEditable(n))))
    .observe(mainEl, { childList: true, subtree: true });
  markEditable(document);

  // ---------- the Python terminal (Practice lab) ----------
  const EXAMPLES = [
    ['Hello', `import sys, platform

print("Hello from Python", sys.version.split()[0])
print("Running on:", platform.system(), platform.machine())
print("Files you can read:")
print(open("data/README.txt").read())`],
    ['Count log levels', `from collections import Counter

levels = Counter()
with open("data/app.log") as f:
    for line in f:
        level = line.split()[2]          # date, time, LEVEL, service, message
        levels[level] += 1

for level, count in levels.most_common():
    print(f"{level:<6} {count}")`],
    ['Unhealthy servers', `import json

with open("data/servers.json") as f:
    servers = json.load(f)

for s in servers:
    problems = []
    if s["status"] != "running":
        problems.append("stopped")
    if s["cpu_pct"] > 80:
        problems.append(f"CPU {s['cpu_pct']}%")
    if s["disk_pct"] > 85:
        problems.append(f"disk {s['disk_pct']}%")
    if problems:
        print(f"{s['name']:<11} {s['env']:<5} " + ", ".join(problems))`],
    ['Check a YAML config', `import yaml   # PyYAML loads by itself the first time

with open("data/config.yaml") as f:
    cfg = yaml.safe_load(f)

for name, env in cfg["environments"].items():
    note = ""
    if name == "prod" and env["replicas"] < 2:
        note = "  <- prod should run at least 2 replicas"
    print(f"{name:<8} tag {env['tag']:<6} replicas {env['replicas']}{note}")`],
    ['CPU report from CSV', `import csv
from collections import defaultdict

cpu = defaultdict(list)
with open("data/metrics.csv") as f:
    for row in csv.DictReader(f):
        cpu[row["host"]].append(int(row["cpu_pct"]))

for host, values in sorted(cpu.items()):
    avg = sum(values) / len(values)
    flag = "  ALERT" if max(values) > 80 else ""
    print(f"{host:<7} avg {avg:5.1f}%  max {max(values)}%{flag}")`],
    ['Find IPs and errors', `import re
from collections import Counter

pattern = re.compile(r'^(\\S+) .*?"(\\w+) (\\S+) [^"]*" (\\d{3})')
errors = Counter()
for line in open("data/access.log"):
    m = pattern.match(line)
    if m and m.group(4).startswith(("4", "5")):
        ip, method, path, status = m.groups()
        errors[(ip, status)] += 1

for (ip, status), n in errors.most_common():
    print(f"{ip:<15} {status}  x{n}")`],
    ['Retry with backoff', `import random, time

random.seed(7)

def call_api():
    """Pretend API: fails about half the time."""
    if random.random() < 0.5:
        raise ConnectionError("timeout")
    return "200 OK"

for attempt in range(1, 6):
    try:
        print("attempt", attempt, "->", call_api())
        break
    except ConnectionError as e:
        wait = 0.2 * 2 ** (attempt - 1)
        print(f"attempt {attempt} failed ({e}), waiting {wait:.1f}s")
        time.sleep(wait)
else:
    print("giving up")`],
    ['Cert expiry', `import json
from datetime import date

certs = json.load(open("data/certs.json"))
for c in sorted(certs, key=lambda c: c["expires"]):
    days = (date.fromisoformat(c["expires"]) - date.today()).days
    state = "EXPIRED" if days < 0 else "renew soon" if days < 30 else "ok"
    print(f"{c['domain']:<20} {days:>4} days  {state}")`]
  ];
  const STORE = 'dl-pyterm-code';
  const load = () => { try { return localStorage.getItem(STORE); } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(STORE, v); } catch (e) { /* private mode */ } };

  let termEl = null;
  function build() {
    const el = document.createElement('div');
    el.className = 'vm pyterm';
    el.dataset.state = R.ready ? 'ready' : 'idle';
    el.innerHTML = `
      <div class="vm-bar">
        <span class="vm-dot"></span><span class="vm-status">${R.python ? `Python ${esc(R.python)} ready` : 'Not started · starts on the first run'}</span>
        <span class="vm-actions">
          <button class="btn primary pt-run" type="button" title="Run main.py (Ctrl+Enter)">▶ Run</button>
          <button class="btn pt-stop" type="button" title="Stop a long or endless run">■ Stop</button>
        </span>
      </div>
      <div class="pt-grid">
        <div class="pt-pane"><div class="pt-label">main.py <span>Tab indents · Ctrl+Enter runs</span></div>
          <textarea class="pt-editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code to run"></textarea></div>
        <div class="pt-pane pt-console"><div class="pt-label">Terminal <button type="button" class="pt-clear">Clear</button></div>
          <pre class="py-term pt-out" aria-live="polite"></pre>
          <div class="pt-prompt"><span class="pt-ps">&gt;&gt;&gt;</span><input type="text" spellcheck="false" autocapitalize="off" autocomplete="off"
            aria-label="Python prompt: type a line and press Enter" placeholder="Type Python here and press Enter, e.g. 2 ** 10"></div></div>
      </div>
      <details class="pt-stdin"><summary>Input for <code>input()</code></summary>
        <textarea rows="2" spellcheck="false" placeholder="One line for each input() call"></textarea></details>
      <div class="vm-try"><span>Try:</span>${EXAMPLES.map(([label], i) => `<button type="button" class="chip" data-i="${i}">${esc(label)}</button>`).join('')}</div>`;

    const editor = el.querySelector('.pt-editor');
    const term = el.querySelector('.pt-out');
    const prompt = el.querySelector('.pt-prompt input');
    const ps = el.querySelector('.pt-ps');
    const status = el.querySelector('.vm-status');
    editor.value = load() || EXAMPLES[1][1];
    editor.addEventListener('input', () => save(editor.value));
    const setState = (state, text) => { el.dataset.state = state; status.textContent = text; };
    R.listeners.add((state, text) => setState(state, text));

    const lines = (text) => text.split('\n').filter((l, i, a) => l || i < a.length - 1);
    async function runCode(code, opts, echo) {
      if (echo) write(term, 'echo', echo);
      const t0 = performance.now();
      let exitCode = null;
      if (R.ready) setState('busy', 'Running…');
      const res = await run(code, Object.assign({
        session: 'term',
        stdin: lines(el.querySelector('.pt-stdin textarea').value),
        on: (type, text) => {
          if (type === 'status') { setState('busy', text); return; }
          if (type === 'err' && /exit code (\d+)\)/.test(text)) exitCode = RegExp.$1;
          write(term, type, text);
        }
      }, opts));
      if (res.stopped) return;
      setState(res.ok ? 'ready' : 'error', res.ok ? `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s · Python ${R.python}`
        : exitCode ? `Exit code ${exitCode}: the script reports a failure` : 'Finished with an error: see the terminal');
    }
    const runMain = () => {
      write(term, 'echo', `$ python main.py\n`);
      runCode(editor.value, { fresh: true });
    };
    editKeys(editor, runMain);
    el.querySelector('.pt-run').addEventListener('click', runMain);
    el.querySelector('.pt-stop').addEventListener('click', () => { stop(); write(term, 'err', '■ Stopped\n'); });
    el.querySelector('.pt-clear').addEventListener('click', () => { term.textContent = ''; prompt.focus(); });
    el.querySelector('.vm-try').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      editor.value = EXAMPLES[chip.dataset.i][1];
      save(editor.value);
      runMain();
    });

    // the >>> prompt: one line runs at once; a line ending with ":" starts a block, an empty line runs it
    const hist = []; let hi = 0; let buf = [];
    prompt.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && hist.length) { hi = Math.max(0, hi - 1); prompt.value = hist[hi]; e.preventDefault(); return; }
      if (e.key === 'ArrowDown' && hist.length) { hi = Math.min(hist.length, hi + 1); prompt.value = hist[hi] || ''; e.preventDefault(); return; }
      if (e.key === 'Tab' && buf.length) { e.preventDefault(); prompt.value += '    '; return; }
      if (e.key !== 'Enter') return;
      const line = prompt.value;
      prompt.value = '';
      if (line.trim()) { hist.push(line); }
      hi = hist.length;
      if (buf.length || /:\s*$/.test(line)) {
        write(term, 'echo', (buf.length ? '... ' : '>>> ') + line + '\n');
        if (line.trim()) { buf.push(line); ps.textContent = '...'; return; }
        const code = buf.join('\n'); buf = []; ps.textContent = '>>>';
        runCode(code, { repl: true });
        return;
      }
      if (!line.trim()) { write(term, 'echo', '>>>\n'); return; }
      runCode(line, { repl: true }, '>>> ' + line + '\n');
    });
    write(term, 'info', 'Python runs right here in your browser. Click ▶ Run (or a Try button), or type at >>> below.\n' +
      'Your script and the >>> prompt share variables, so you can inspect them after a run.\n\n');
    return el;
  }

  // one terminal for the whole visit: the lab page re-attaches it, so code and variables survive navigation
  window.PyTerm = { element: () => termEl || (termEl = build()) };
})();
