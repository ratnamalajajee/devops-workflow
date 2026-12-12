# Python Lab for DevOps

Learn Python by running it, right here in the page. Every example has a **▶ Run** button: click it and the output appears under the code. Change the code and run it again; you can't break anything. The lessons use the files a DevOps engineer reads every day (an application log, a server inventory, a YAML config, a metrics CSV) and end with a small health-report project your team could run every morning.

> **Tip:** Want a blank page? The [Practice lab](#/lab) has a Python terminal: an editor for a whole script and a `>>>` prompt for one line at a time. Keep [Python Basics & Modules](#/tool/python-basics) open for syntax, and move on to [Python for DevOps](#/tool/python-devops) for boto3 and real servers.

> **Note:** Python runs inside your browser tab (Pyodide: the real CPython, compiled to WebAssembly). The first run downloads about 11 MB, then your browser keeps it. Nothing you type is sent to a server. There is no network, shell or cloud SDK here, so examples that need them (boto3, subprocess, requests) have no Run button.

## Start here: how this lab works

> **In simple words:** A Python script is a list of instructions that run from top to bottom. Here you write them in the page, click **Run**, and Python answers in the dark box under the code. The same code runs on a Linux server later.

```flow
✍️ | Write or edit | Type in any block marked **try it**, or click **✎ Edit code** under another example after a run
▶️ | Run | Click **▶ Run**, or press **Ctrl + Enter** while you edit. The first run starts Python (a few seconds)
🐍 | Python runs in your tab | Real Python 3.13, with sample DevOps files in the folder `data/`
📄 | Read the output | Normal output is white. Errors are red and name the line that failed
↻ Change one thing and run it again: that's how you learn
```

Run your first script:

```pyrun
print("Hello, DevOps!")
print(2 + 3 * 4)            # Python does maths: 14

import os
print(os.listdir("data"))   # the sample files you will read in these lessons
```

| File in `data/` | What it holds | Used in |
|---|---|---|
| `app.log` | An application log: date, time, level, service, message | Files, regular expressions, project |
| `access.log` | A web server access log | Regular expressions |
| `servers.json` | A small server inventory: name, env, IP, CPU, disk, status | Dictionaries, JSON, project |
| `config.yaml` | Deployment settings for dev, staging and prod | YAML |
| `metrics.csv` | CPU, memory and disk for each host, every minute | CSV, project |
| `certs.json` | TLS certificates and the day each one expires | Dates, project |

| Button or key | What it does |
|---|---|
| **▶ Run** | Runs the block. The output appears under it |
| **✎ Edit code** / **↺ Reset code** | Lets you change an example. Reset puts the original back |
| **■ Stop** | Stops a run that takes too long, such as an endless loop |
| **Tab** / **Enter** | Tab adds 4 spaces. Enter keeps the indent (and adds 4 after a line ending in `:`). Press **Esc** then **Tab** to leave the code |
| **Ctrl + Enter** | Runs the code you are editing |

> **Tip:** Every block starts from a clean slate: variables from one block are not there in the next, so each example is complete on its own. Files you write (like `report.json`) stay until you reload the page.

## Variables and strings: names for your values

> **In simple words:** A variable is a label on a value: `server = "web-01"`. Text goes in quotes (a *string*); numbers don't. An **f-string** (`f"..."`) puts variables inside text, which is how scripts build every message and report line.

```pyrun
server = "web-01"
cpu = 91.456
env = "prod"

print(f"{server} is at {cpu:.1f}% CPU in {env}")   # :.1f = one decimal place
print(f"|{server:<10}|{cpu:>8.1f}|")               # < left, > right: neat columns

url = "https://shop.example.com:8443/health"
print(url.startswith("https://"))     # True
print(url.split("/"))                 # cut the text at every /
print(env.upper(), len(server))       # PROD 6
print("  extra spaces  ".strip() + "!")
```

| You want | Write | You get |
|---|---|---|
| Values inside text | `f"{name} is {pct}%"` | `web-01 is 91%` |
| Upper or lower case | `s.upper()`, `s.lower()` | `PROD`, `prod` |
| Cut into pieces | `"a,b,c".split(",")` | `['a', 'b', 'c']` |
| Glue pieces together | `", ".join(["a", "b"])` | `a, b` |
| Drop spaces and newlines at the ends | `s.strip()` | |
| Swap text | `s.replace("dev", "prod")` | |
| Check the start or end | `s.startswith("web")`, `s.endswith(".log")` | `True` or `False` |
| Text to number and back | `int("42")`, `float("3.5")`, `str(42)` | `42`, `3.5`, `"42"` |

`input()` reads a line that someone types. Scripts in pipelines don't ask questions, but small helper tools do. Click **Run**, type a server name in the box that appears, and run it again:

```pyrun
name = input("Which server? ")
print(f"Checking {name}...")
print(f"{name} is in", "dev" if "-dev-" in name else "prod")
```

**Try it:** split `host_port` into the host and the port, print both, then print the next port number.

```pyrun
host_port = "db-01.internal:5432"
# 1. split host_port at ":" into host and port
# 2. print f"host={host} port={port}"
# 3. turn port into a number with int() and print port + 1
```

**Solution** (open it after you try):

```python run
host_port = "db-01.internal:5432"
host, port = host_port.split(":")
print(f"host={host} port={port}")
print(int(port) + 1)
```

## Lists and loops: do it for every server

> **In simple words:** A **list** holds many values in order: `["web-01", "web-02"]`. A **for loop** runs the same lines once for each value. Together they are most of automation: "for every server, check this".

```pyrun
servers = ["web-01", "web-02", "api-01", "db-01"]
disk = [61, 58, 88, 93]

print(servers[0], servers[-1], len(servers))     # first, last, how many

for name, pct in zip(servers, disk):             # walk two lists side by side
    if pct > 85:
        print(f"{name}: disk {pct}%  <- clean up")
    else:
        print(f"{name}: disk {pct}%")

full = [name for name, pct in zip(servers, disk) if pct > 85]   # a list comprehension
print("Needs attention:", full)

servers.append("cache-01")
print(sorted(servers))
for attempt in range(1, 4):
    print("attempt", attempt)
```

| You want | Write |
|---|---|
| Add to the end | `items.append(x)` |
| How many | `len(items)` |
| First, last | `items[0]`, `items[-1]` |
| A slice (items 1 and 2) | `items[1:3]` |
| A sorted copy | `sorted(items)`, `sorted(items, reverse=True)` |
| Is it there? | `x in items` |
| Number them while you loop | `for i, x in enumerate(items, start=1):` |
| Leave the loop, skip to the next | `break`, `continue` |
| Keep some, change all | `[x for x in items if ...]`, `[x.upper() for x in items]` |

**Try it:** print each required port that is not open, then how many are missing.

```pyrun
open_ports = [22, 80, 443, 8080]
required = [22, 443, 5432, 6379]
# print each port in required that is NOT in open_ports
# then print how many are missing
```

**Solution** (open it after you try):

```python run
open_ports = [22, 80, 443, 8080]
required = [22, 443, 5432, 6379]
missing = [p for p in required if p not in open_ports]
for p in missing:
    print("missing port", p)
print(len(missing), "missing")
```

## Dictionaries: the shape of every API answer

> **In simple words:** A **dict** stores values by name: `{"name": "web-01", "cpu": 91}`. JSON from an API, a YAML file and a boto3 response all become dicts (and lists of dicts) in Python, so this is the type you will use most.

```pyrun
server = {"name": "web-02", "env": "prod", "cpu_pct": 91, "tags": {"team": "shop"}}

print(server["name"])                      # read a key
print(server.get("owner", "unknown"))      # .get gives a default instead of an error
print(server["tags"]["team"])              # a dict inside a dict
server["status"] = "running"               # add or change a key

for key, value in server.items():
    print(f"{key:<8} {value}")

# count things with a dict
levels = ["INFO", "ERROR", "INFO", "WARN", "INFO", "ERROR"]
counts = {}
for level in levels:
    counts[level] = counts.get(level, 0) + 1
print(counts)

from collections import Counter            # the same count in one line
print(Counter(levels).most_common(2))
```

> **Tip:** `server["owner"]` stops the script with a `KeyError` when the key is missing; `server.get("owner")` returns `None` instead. Use `.get` for anything an API might leave out.

**Try it:** group the servers by environment.

```pyrun
servers = [
    {"name": "web-01", "env": "prod"},
    {"name": "web-dev-01", "env": "dev"},
    {"name": "api-01", "env": "prod"},
    {"name": "api-dev-01", "env": "dev"},
]
by_env = {}
# fill by_env so it becomes {"prod": ["web-01", "api-01"], "dev": ["web-dev-01", "api-dev-01"]}
print(by_env)
```

**Solution** (open it after you try):

```python run
servers = [
    {"name": "web-01", "env": "prod"},
    {"name": "web-dev-01", "env": "dev"},
    {"name": "api-01", "env": "prod"},
    {"name": "api-dev-01", "env": "dev"},
]
by_env = {}
for s in servers:
    by_env.setdefault(s["env"], []).append(s["name"])   # make the list the first time
print(by_env)
```

## Functions: write a check once, use it everywhere

> **In simple words:** A **function** is a named piece of code you can reuse. You give it inputs (arguments) and it hands back an answer with `return`. Good scripts are a few small functions, each doing one job you can test on its own.

```pyrun
def disk_status(pct, warn=80, crit=90):
    """Turn a disk percentage into OK, WARN or CRIT."""
    if pct >= crit:
        return "CRIT"
    if pct >= warn:
        return "WARN"
    return "OK"

for pct in [45, 82, 93]:
    print(pct, disk_status(pct))
print(85, disk_status(85, warn=90))       # change a default by name


def parse_line(line: str) -> dict:
    """Split one app.log line into its fields."""
    date, time, level, service, message = line.split(maxsplit=4)
    return {"time": f"{date} {time}", "level": level, "service": service, "message": message}

print(parse_line("2026-12-01 10:01:02 ERROR api  Database connection timeout after 5000ms"))
```

`line: str` and `-> dict` are *type hints*: they tell readers (and editors such as VS Code) what goes in and out. Python doesn't check them.

> **Tip:** Real scripts end with `if __name__ == "__main__": main()`. The script still runs with `python3 script.py`, but other files and tests can `import` its functions without running everything. The project at the end uses it.

**Try it:** write `to_bytes()` for Kubernetes memory sizes such as `512Mi`.

```pyrun
def to_bytes(size):
    # "64Ki" -> 65536, "512Mi" -> 536870912, "1Gi" -> 1073741824
    # hint: the unit is the last 2 characters, size[-2:]; the number is size[:-2]
    ...

for s in ["64Ki", "512Mi", "1Gi"]:
    print(s, to_bytes(s))
```

**Solution** (open it after you try):

```python run
def to_bytes(size):
    units = {"Ki": 1024, "Mi": 1024 ** 2, "Gi": 1024 ** 3}
    number, unit = size[:-2], size[-2:]
    return int(number) * units[unit]

for s in ["64Ki", "512Mi", "1Gi"]:
    print(s, to_bytes(s))
```

## Files and logs: read a log line by line

> **In simple words:** `open()` gives you a file and `with` closes it for you when the block ends. Looping over a file hands you one line at a time, so even a 5 GB log never has to fit in memory. Split each line into fields and keep what you need.

```pyrun
from collections import Counter

errors = Counter()
with open("data/app.log") as f:
    for line in f:
        date, time, level, service, message = line.split(maxsplit=4)
        if level == "ERROR":
            errors[service] += 1
            print(time, service, message.strip())

print("Errors per service:", dict(errors))
```

Write a file, then look at it with `pathlib`:

```pyrun
from pathlib import Path

with open("data/app.log") as log, open("errors.txt", "w") as out:   # "w" replaces the file
    for line in log:
        if " ERROR " in line:
            out.write(line)

p = Path("errors.txt")
print(p.name, p.suffix, p.stat().st_size, "bytes")
print(p.read_text())
print(sorted(f.name for f in Path("data").glob("*.json")))   # find files by pattern
```

| Mode | Meaning |
|---|---|
| `open(p)` or `open(p, "r")` | Read (the default) |
| `open(p, "w")` | Write: creates the file, or empties it first |
| `open(p, "a")` | Append to the end, like `>>` in Bash |
| `encoding="utf-8"` | Add it on real servers so every machine reads the file the same way |

> **Tip:** `json.load(open(path))` without `with` is fine for a quick read in a short script; Python closes the file when the script ends. Use `with` in anything that runs for a long time or opens many files.

**Try it:** find the time of the first and the last `ERROR` line in `data/app.log`.

```pyrun
first_error = None
last_error = None
# loop over data/app.log and remember the time of the first and the last ERROR line
print("first error:", first_error)
print("last error:", last_error)
```

**Solution** (open it after you try):

```python run
first_error = None
last_error = None
with open("data/app.log") as f:
    for line in f:
        date, time, level, rest = line.split(maxsplit=3)
        if level == "ERROR":
            if first_error is None:
                first_error = time
            last_error = time
print("first error:", first_error)
print("last error:", last_error)
```

## JSON: inventories and API answers

> **In simple words:** JSON is the text format that almost every API and cloud CLI speaks. `json.load` turns it into Python lists and dicts; `json.dump` turns them back into text. Read it, filter it, write a report.

```pyrun
import json

with open("data/servers.json") as f:
    servers = json.load(f)                  # a list of dicts

print(len(servers), "servers. The first one:")
print(json.dumps(servers[0], indent=2))

prod = [s for s in servers if s["env"] == "prod"]
busiest = max(prod, key=lambda s: s["cpu_pct"])
print("Busiest prod server:", busiest["name"], f"{busiest['cpu_pct']}%")

report = {"prod_count": len(prod), "stopped": [s["name"] for s in servers if s["status"] != "running"]}
with open("report.json", "w") as f:
    json.dump(report, f, indent=2)
print(open("report.json").read())
```

| Function | From → to |
|---|---|
| `json.load(f)` | A file → Python |
| `json.loads(text)` | A string → Python |
| `json.dump(data, f, indent=2)` | Python → a file |
| `json.dumps(data, indent=2)` | Python → a string |

> **Tip:** `aws ec2 describe-instances`, `kubectl get pods -o json` and `terraform show -json` all print JSON. Save the output to a file and the same `json.load` code reads it.

**Try it:** print the prod servers as a table (name, IP, disk), fullest disk first.

```pyrun
import json

servers = json.load(open("data/servers.json"))
# keep env == "prod", sort by disk_pct (biggest first), print name, ip and disk_pct in columns
```

**Solution** (open it after you try):

```python run
import json

servers = json.load(open("data/servers.json"))
prod = [s for s in servers if s["env"] == "prod"]
for s in sorted(prod, key=lambda s: s["disk_pct"], reverse=True):
    print(f"{s['name']:<8} {s['ip']:<11} {s['disk_pct']}%")
```

## YAML: check a deployment config before it ships

> **In simple words:** YAML is the format of Kubernetes manifests, Helm values, Ansible playbooks and CI pipelines. `yaml.safe_load` turns it into dicts and lists, so a few lines of Python can catch a bad setting before it reaches production.

```pyrun
import yaml          # PyYAML: the lab loads it by itself the first time (a second or two)

with open("data/config.yaml") as f:
    cfg = yaml.safe_load(f)

print(cfg["app"], cfg["image"])
problems = []
for name, env in cfg["environments"].items():
    print(f"{name:<8} {env['tag']:<6} x{env['replicas']}  cpu {env['cpu']:<6} memory {env['memory']}")
    if name == "prod" and env["replicas"] < 2:
        problems.append("prod runs 1 replica: one crash means downtime")
    if name == "prod" and env["debug"]:
        problems.append("debug is on in prod")

tags = {env["tag"] for env in cfg["environments"].values()}    # a set keeps each value once
if len(tags) > 1:
    problems.append(f"environments run different versions: {sorted(tags)}")

print("\n".join(problems) or "config looks good")
```

Change a value and write YAML back out:

```pyrun
import yaml

with open("data/config.yaml") as f:
    cfg = yaml.safe_load(f)
prod = cfg["environments"]["prod"]
prod["replicas"] = 3
prod["tag"] = "1.8.0"
print(yaml.safe_dump({"prod": prod}, sort_keys=False))
```

> **Warning:** Use `yaml.safe_load`. The full loader can create any Python object the file asks for, so a booby-trapped file could run code on your machine.

**Try it:** apply the alert limits from `config.yaml` to the servers in `servers.json`.

```pyrun
import json
import yaml

alerts = yaml.safe_load(open("data/config.yaml"))["alerts"]    # {'cpu_pct': 80, 'disk_pct': 85, ...}
servers = json.load(open("data/servers.json"))
# print every server whose cpu_pct or disk_pct is above the limit in alerts
```

**Solution** (open it after you try):

```python run
import json
import yaml

alerts = yaml.safe_load(open("data/config.yaml"))["alerts"]
servers = json.load(open("data/servers.json"))
for s in servers:
    for metric in ("cpu_pct", "disk_pct"):
        if s[metric] > alerts[metric]:
            print(f"{s['name']}: {metric} {s[metric]} > {alerts[metric]}")
```

## CSV: metrics in, report out

> **In simple words:** CSV is a table in a text file: one row per line, commas between the columns. `csv.DictReader` gives you each row as a dict keyed by the header, so `row["cpu_pct"]` just works. Everything you read is text, so convert numbers with `int()` or `float()`.

```pyrun
import csv
from collections import defaultdict
from statistics import mean

cpu = defaultdict(list)                       # a dict that starts each new key with []
with open("data/metrics.csv", newline="") as f:
    for row in csv.DictReader(f):
        cpu[row["host"]].append(int(row["cpu_pct"]))    # "78" -> 78

with open("cpu_report.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["host", "avg_cpu", "max_cpu", "alert"])
    for host, values in sorted(cpu.items()):
        w.writerow([host, round(mean(values), 1), max(values), max(values) > 80])

print(open("cpu_report.csv").read())
```

> **Tip:** Open CSV files with `newline=""`. The `csv` module handles line endings itself, and without it you get blank rows on Windows.

**Try it:** for each host, print the first and the last `disk_pct` and how much it grew.

```pyrun
import csv

first, last = {}, {}
# read data/metrics.csv; keep the first disk_pct you see for each host, and keep updating the last one
```

**Solution** (open it after you try):

```python run
import csv

first, last = {}, {}
with open("data/metrics.csv", newline="") as f:
    for row in csv.DictReader(f):
        host, disk = row["host"], int(row["disk_pct"])
        first.setdefault(host, disk)      # only set the first time
        last[host] = disk
for host in first:
    print(f"{host:<7} {first[host]}% -> {last[host]}%  (+{last[host] - first[host]})")
```

## Regular expressions: pull facts out of text

> **In simple words:** A regular expression (regex) is a pattern for text, such as "a number followed by ms" or "three digits after the quote". The `re` module finds the pattern in a line and hands back the parts you marked with brackets. Use it when `split()` isn't enough.

```pyrun
import re

line = '192.0.2.55 - - [01/Dec/2026:10:01:17 +0000] "GET /.env HTTP/1.1" 404 153 "-" "curl/8.5.0"'
m = re.search(r'^(\S+) .*?"(\w+) (\S+) [^"]*" (\d{3})', line)
print(m.groups())
ip, method, path, status = m.groups()
print(f"{ip} asked for {path} and got {status}")

text = open("data/app.log").read()
times = [int(ms) for ms in re.findall(r"(\d+)ms", text)]
print("durations:", times)
print("slowest:", max(times), "ms")
```

| Pattern | Matches |
|---|---|
| `\d`, `\d+` | One digit, one or more digits |
| `\w` | A letter, digit or `_` |
| `\s`, `\S` | A space, anything except a space |
| `.*?` | Any text, as little as possible |
| `[^"]*` | Any characters except `"` |
| `( )` | A group: a part you want back |
| `^`, `$` | Start, end of the line |
| `{3}` | Exactly 3 times |

> **Tip:** Write patterns as raw strings, `r"\d+"`, so Python leaves the backslashes alone. Try patterns at [regex101.com](https://regex101.com) with the Python flavour selected.

Find scanners and server errors in a web access log:

```pyrun
import re
from collections import Counter

LOG = re.compile(r'^(\S+) .*?"(\w+) (\S+) [^"]*" (\d{3})')    # compile once, use on every line
not_found = Counter()
server_errors = []
with open("data/access.log") as f:
    for line in f:
        m = LOG.match(line)
        if not m:
            continue
        ip, method, path, status = m.groups()
        if status == "404":
            not_found[ip] += 1
        elif status.startswith("5"):
            server_errors.append(f"{status} {method} {path}")

print("Most 404s (a scanner?):", not_found.most_common(3))
print("5xx errors:", *server_errors, sep="\n  ")
```

**Try it:** print the service and the number for every percentage (such as `85%`) in `data/app.log`.

```pyrun
import re

# loop over data/app.log; use re.findall(r"(\d+)%", line) to get every percentage in a line
# the service is the 4th field: line.split()[3]
```

**Solution** (open it after you try):

```python run
import re

with open("data/app.log") as f:
    for line in f:
        for pct in re.findall(r"(\d+)%", line):
            print(line.split()[3], pct)
```

## Errors, retries and exit codes

> **In simple words:** Things fail: a file is missing, an API times out, a value isn't a number. `try` / `except` catches the failure so your script can retry, skip or explain, instead of crashing. The **exit code** (`sys.exit(1)`) tells cron, Jenkins or GitHub Actions whether the job passed.

```pyrun
import json

def load_inventory(path):
    try:
        with open(path) as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"{path}: file not found, using an empty list")
        return []
    except json.JSONDecodeError as e:
        print(f"{path}: not valid JSON ({e})")
        return []

print(len(load_inventory("data/servers.json")), "servers")
print(len(load_inventory("data/missing.json")), "servers")
print(len(load_inventory("data/app.log")), "servers")
```

Retry a flaky call, waiting longer each time (*exponential backoff*):

```pyrun
import random
import time

random.seed(9)        # makes the "random" failures the same on every run

def call_api():
    """A pretend API that times out about half the time."""
    if random.random() < 0.5:
        raise TimeoutError("no answer in 5 s")
    return {"status": 200}

def with_retries(func, attempts=5, delay=0.2):
    for attempt in range(1, attempts + 1):
        try:
            return func()
        except TimeoutError as e:
            if attempt == attempts:
                raise                            # out of tries: let the error through
            wait = delay * 2 ** (attempt - 1)    # 0.2, 0.4, 0.8 ... seconds
            print(f"attempt {attempt} failed: {e}; retrying in {wait:.1f}s")
            time.sleep(wait)

print(with_retries(call_api))
```

Fail the job on purpose. A non-zero exit code is how a script turns a pipeline step red:

```pyrun
import sys

disk = {"web-01": 61, "api-01": 88, "db-01": 93}
full = [host for host, pct in disk.items() if pct > 90]
if full:
    print("disk almost full on:", ", ".join(full), file=sys.stderr)   # errors go to stderr
    sys.exit(1)                                                        # 0 = passed, anything else = failed
print("all disks OK")
```

The lab shows the exit code above the output. Click **✎ Edit code**, change `90` to `95` and run it again to see it pass.

| Error | Usually means |
|---|---|
| `FileNotFoundError` | The file isn't there (check the path and the working folder) |
| `KeyError` | A dict key is missing: use `.get()` |
| `ValueError` | Right type, wrong value: `int("abc")` |
| `TypeError` | Mixing types: `"5" + 5` |
| `IndexError` | `items[10]` on a shorter list |
| `TimeoutError`, `ConnectionError` | A network call that failed: retry it |
| `json.JSONDecodeError` | The text isn't valid JSON |

> **Warning:** Don't write a bare `except:` or `except Exception: pass`. It hides real bugs and the script "passes" while doing nothing. Catch the errors you expect and let the rest stop the script loudly.

**Try it:** make `safe_int()` return `None` for values that aren't numbers.

```pyrun
values = ["42", "17", "n/a", "88", "", "9x"]

def safe_int(text):
    # return int(text), or None when text is not a number (catch ValueError)
    ...

numbers = [safe_int(v) for v in values]
print(numbers)
```

**Solution** (open it after you try):

```python run
values = ["42", "17", "n/a", "88", "", "9x"]

def safe_int(text):
    try:
        return int(text)
    except ValueError:
        return None

numbers = [safe_int(v) for v in values]
print(numbers)
print("bad values:", numbers.count(None))
```

## Dates and times: expiry, age and time windows

> **In simple words:** `datetime` turns text like `2026-12-01 10:01:02` into a time you can do maths with: how many days until a certificate expires, how old a backup is, what happened in the last 5 minutes. Store and compare times in **UTC** so servers in different time zones agree.

```pyrun
from datetime import datetime, timedelta, timezone

now = datetime.now(timezone.utc)
print("now (UTC):", now.strftime("%Y-%m-%d %H:%M"))
print("in 30 days:", (now + timedelta(days=30)).date())

t = datetime.strptime("01/Dec/2026:10:01:17", "%d/%b/%Y:%H:%M:%S")   # access.log style -> datetime
print(t.isoformat(), t.hour, t.minute)

start = datetime.fromisoformat("2026-12-01 10:05:00")      # the backup lines in app.log
end = datetime.fromisoformat("2026-12-01 10:05:41")
print("backup took", (end - start).total_seconds(), "seconds")
```

| Code | Means | Example |
|---|---|---|
| `%Y-%m-%d` | Year, month, day | `2026-12-01` |
| `%H:%M:%S` | Hours, minutes, seconds | `10:01:17` |
| `%d/%b/%Y` | Day, short month name, year | `01/Dec/2026` |
| `%a`, `%A` | Short or full weekday | `Tue`, `Tuesday` |

Days until each certificate expires (the dates in `certs.json` move with today, so you always see a mix):

```pyrun
import json
from datetime import date

certs = json.load(open("data/certs.json"))
for c in sorted(certs, key=lambda c: c["expires"]):
    days = (date.fromisoformat(c["expires"]) - date.today()).days
    if days < 0:
        state = "EXPIRED"
    elif days < 30:
        state = "renew now"
    else:
        state = "ok"
    print(f"{c['domain']:<20} {c['expires']}  {days:>4} days  {state}")
```

**Try it:** how much time does `data/app.log` cover, and how many `ERROR` lines are in its last 5 minutes?

```pyrun
from datetime import datetime, timedelta

times = []
errors = []
# read data/app.log; turn "date time" into a datetime with datetime.fromisoformat(f"{date} {time}")
# add every time to times, and the ERROR times to errors
# then print max(times) - min(times), and count the errors at or after max(times) - timedelta(minutes=5)
```

**Solution** (open it after you try):

```python run
from datetime import datetime, timedelta

times = []
errors = []
with open("data/app.log") as f:
    for line in f:
        date, time, level, rest = line.split(maxsplit=3)
        t = datetime.fromisoformat(f"{date} {time}")
        times.append(t)
        if level == "ERROR":
            errors.append(t)
print("the log covers", max(times) - min(times))
cutoff = max(times) - timedelta(minutes=5)
print("errors in the last 5 minutes:", sum(1 for t in errors if t >= cutoff))
```

## Project: a daily health report

> **In simple words:** Put the lessons together into one script a team would really run every morning: read the inventory, the metrics, the certificates and the log, list every problem in one short report, and exit with code 1 when something needs a person. Run it here, then on a server with cron or in a pipeline.

```pyrun
"""health_report.py: one short morning report from inventory, metrics, certificates and logs."""
import csv
import json
import sys
from collections import Counter
from datetime import date

CPU_LIMIT = 80      # percent
DISK_LIMIT = 85     # percent
CERT_DAYS = 30      # warn this many days before a certificate expires


def check_servers(path):
    problems = []
    with open(path) as f:
        for s in json.load(f):
            if s["status"] != "running":
                problems.append(f"{s['name']} ({s['env']}) is {s['status']}")
            if s["disk_pct"] > DISK_LIMIT:
                problems.append(f"{s['name']} disk at {s['disk_pct']}%")
    return problems


def check_cpu(path):
    peak = {}
    with open(path, newline="") as f:
        for row in csv.DictReader(f):
            peak[row["host"]] = max(peak.get(row["host"], 0), int(row["cpu_pct"]))
    return [f"{host} CPU peaked at {pct}%" for host, pct in sorted(peak.items()) if pct > CPU_LIMIT]


def check_certs(path):
    problems = []
    with open(path) as f:
        for c in json.load(f):
            days = (date.fromisoformat(c["expires"]) - date.today()).days
            if days < 0:
                problems.append(f"{c['domain']} certificate EXPIRED {-days} days ago")
            elif days < CERT_DAYS:
                problems.append(f"{c['domain']} certificate expires in {days} days")
    return problems


def check_log(path):
    errors = Counter()
    with open(path) as f:
        for line in f:
            parts = line.split(maxsplit=4)
            if len(parts) == 5 and parts[2] == "ERROR":
                errors[parts[4].strip()] += 1
    return [f"{msg} (x{n})" for msg, n in errors.most_common()]


def main():
    sections = {
        "Servers": check_servers("data/servers.json"),
        "CPU": check_cpu("data/metrics.csv"),
        "Certificates": check_certs("data/certs.json"),
        "Errors in app.log": check_log("data/app.log"),
    }
    print(f"Health report for {date.today()}\n")
    total = 0
    for title, problems in sections.items():
        print(f"{title}: {len(problems) or 'OK'}")
        for p in problems:
            print("  -", p)
        total += len(problems)
    print(f"\n{total} problem(s) found")
    return 1 if total else 0           # the exit code: 1 tells cron or CI that someone should look


if __name__ == "__main__":
    sys.exit(main())
```

It finds problems, so it ends with **exit code 1**: the lab shows that in red, and cron or a CI job would treat the run as failed. That is the point: a person gets told.

```flow
📥 | Read | Four sources: servers.json, metrics.csv, certs.json, app.log
🔎 | Check | One small function per source returns a list of problems
📋 | Report | Print each section with its problems, then a total
🚦 | Exit code | 0 when all is well, 1 when someone should look
```

**Try it:** add a fifth check. Write `check_config()` that reads `data/config.yaml` and reports when prod runs fewer than 2 replicas, then add it to `sections` in `main()`. Click **✎ Edit code** above (or copy the script into the [Practice lab](#/lab) terminal).

**Solution** (open it after you try):

```python run
import yaml   # add this at the top


def check_config(path):
    with open(path) as f:
        prod = yaml.safe_load(f)["environments"]["prod"]
    if prod["replicas"] < 2:
        return [f"prod runs {prod['replicas']} replica(s), needs at least 2"]
    return []


print(check_config("data/config.yaml"))     # test it on its own first
# then in main(), add to sections:  "Config": check_config("data/config.yaml"),
```

Run it on a real server every morning:

```bash
# save the script as /opt/health/health_report.py with its data files, then test it
cd /opt/health && python3 health_report.py; echo "exit code: $?"

# crontab -e: every day at 07:00, and mail the report only when it finds a problem
0 7 * * * cd /opt/health && python3 health_report.py > report.txt 2>&1 || mail -s "Health report: problems" oncall@example.com < report.txt
```

> **Tip:** In a pipeline, run it as a step: GitHub Actions and Jenkins fail the step when the exit code isn't 0, so a problem turns the build red without any extra code.

## Next steps: from this lab to real servers

> **In simple words:** The Python you learned here is the same Python on a server. On a real machine you also install extra libraries with `pip` inside a virtual environment, and your scripts can call cloud APIs, run commands and use the network.

| In this lab | On a real machine |
|---|---|
| Python 3.13 in your browser | `python3` on Linux, macOS, WSL or the [lab machine](#/lab) |
| The standard library, plus `yaml` | Anything from PyPI: `pip install boto3 requests` inside a venv |
| No network | `requests` for REST APIs, `boto3` for AWS |
| No shell commands | `subprocess.run(["df", "-h"], capture_output=True, text=True)` |
| Files in `data/`, gone when you reload | Real files: `/var/log`, config repos, CLI output |
| Click Run | `python3 script.py`, cron, systemd timers, CI jobs |

Set up a project on a real machine:

```bash
mkdir health && cd health
python3 -m venv .venv               # a private folder for this project's libraries
source .venv/bin/activate           # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install pyyaml boto3 requests
pip freeze > requirements.txt       # so teammates install the same versions
python3 health_report.py
```

Where to go next:

- [Python for DevOps](#/tool/python-devops): venv, subprocess, logging, boto3 for AWS and testing with moto.
- [Python Basics & Modules](#/tool/python-basics): a cheat sheet for syntax and the everyday modules.
- [Python Interview Programs](#/tool/python-programs): 18 interview-style programs with how to run each one.
- [Practice lab](#/lab): the Python terminal for your own scripts, and a full cloud machine for boto3 and Docker.
- [The official Python tutorial](https://docs.python.org/3/tutorial/): the best free reference once you know the basics.

### Check yourself

1. What does `with open(...) as f:` do for you?
2. What's the difference between `server["owner"]` and `server.get("owner")`?
3. Why use `yaml.safe_load` instead of the full loader?
4. How does a Python script tell Jenkins or GitHub Actions that it failed?
5. Why loop over a big log file line by line instead of calling `.read()`?

> **Tip:** Answers: 1) It closes the file when the block ends, even if an error happens. 2) The first stops the script with a `KeyError` when the key is missing; `.get` returns `None` (or the default you pass). 3) The full loader can build any Python object the file asks for, so an untrusted file could run code. 4) It exits with a non-zero code, for example `sys.exit(1)`. 5) Line by line keeps only one line in memory, so a 5 GB log works on a small machine.
