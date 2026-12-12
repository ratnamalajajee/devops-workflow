# DevOps Launchpad

A self-paced learning site for new joiners and learners. It takes you from a blank laptop to GitOps on Kubernetes:

**Workstation Setup → Linux → Docker → AWS → Terraform → Kubernetes → Argo CD → Capstone**

Features:
- Step-by-step guides with copy buttons on every command
- Progress tracking per step, saved in the browser
- Full-text search (press `/`)
- Light and dark themes, works on mobile
- No build step and no dependencies: plain HTML, CSS and JavaScript, with guides written in Markdown

## Author

Created and maintained by **Ratnamala Prabhu**.

The author's name shown on the site comes from `author` in `assets/js/config.js`.

## Run locally

The guides are fetched as Markdown files, so serve the folder over HTTP. Opening `index.html` directly won't work.

```bash
python -m http.server 8080
# or: npx serve -l 8080 .
```

Open http://localhost:8080.

## Run with Docker

```bash
docker build -t devops-launchpad .
docker run -d -p 8080:80 --name launchpad devops-launchpad
```

## Deploy to Cloudflare Pages (HTTPS)

The site is connected to Cloudflare Pages through Git, so every push to `main` redeploys it automatically.

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, then pick this repo.
2. Build settings: **Framework preset** `None`, **Build command** empty, **Build output directory** `/`.
3. **Save and Deploy**. The site goes live at `https://<project>.pages.dev` with HTTPS included.
4. Optional: **Custom domains** → add `devops.yourdomain.com`.

Response headers (caching and security) are set in `_headers`.

## Practice lab

The **Practice lab** page (`#/lab`) gives learners three places to run code:

1. **Linux in the browser.** The [v86](https://github.com/copy/v86) x86 emulator (WebAssembly) boots a small Buildroot Linux 6.8 + BusyBox system inside the tab, shown through [xterm.js](https://xtermjs.org). Nothing runs on a server, and each learner's machine is private and resets on reload. All files are self-hosted in `assets/vm/` (about 13 MB, cached for a week by `_headers`). The pinned versions are v86 0.5.465, xterm.js 5.3.0 and SeaBIOS from v86 commit `b8a39b1`. The licenses are next to the files.
2. **Python in the browser.** [Pyodide](https://pyodide.org) 0.29.5 (CPython 3.13 compiled to WebAssembly) runs in a Web Worker (`assets/js/pyworker.js`), so **■ Stop** can end an endless loop. The page shows an editor for `main.py`, a terminal with a `>>>` prompt, an input box for `input()` and example buttons. Sample DevOps files (`app.log`, `access.log`, `servers.json`, `config.yaml`, `metrics.csv`, `certs.json`) are written to `data/` when Python starts; they are defined at the top of `pyworker.js`. Pyodide loads from the jsDelivr CDN on the first run (about 11 MB, then cached by the browser) and loads PyYAML by itself when code imports `yaml`. Nothing runs on a server.
   The same engine gives Python code blocks in the guides a **▶ Run** button (`assets/js/python.js`). In Markdown, a ` ```pyrun ` fence is an open, editable "try it" block, and ` ```python run ` adds Run to a normal block. Only flag code that works on its own (no real files, arguments or variables from another block). Code that needs a real machine (boto3, subprocess, requests, shell prompts and similar; see `NEEDS_MACHINE` in `markdown.js`) never gets a Run button. The [Python Lab for DevOps](content/python-lab.md) guide is built on this.
3. **Full lab machine (GitHub Codespaces).** The **Open lab machine** button opens this repo in Codespaces using `.devcontainer/`: Ubuntu 24.04 with Docker, kind, kubectl, Helm, Terraform, AWS CLI, eksctl and the Argo CD CLI. Each learner gets their own machine, which uses their personal GitHub free quota. The button reads the repo from `repo` in `assets/js/config.js`.

## Project structure

```text
index.html              # app shell
assets/css/style.css    # styles (light/dark tokens at the top)
assets/js/config.js     # learning path: order, titles, colors, estimates
assets/js/markdown.js   # tiny Markdown renderer
assets/js/app.js        # routing, progress, search, copy buttons
assets/js/python.js     # Python in the browser: Run buttons on code blocks, the lab's Python terminal
assets/js/pyworker.js   # Pyodide in a Web Worker, plus the sample data/ files
assets/vm/              # in-browser Linux: v86 emulator, BIOS, kernel image, xterm.js
content/*.md            # one guide per tool  <-- edit these
multicloud/             # AWS → Azure → GCP runbook page (/multicloud/) and its step scripts
.devcontainer/          # GitHub Codespaces lab machine
Dockerfile, nginx.conf  # container hosting
```

## Multi-cloud runbook

`multicloud/` holds a separate page, linked from the sidebar as **AWS · Azure · GCP runbook**. It shows every ShopNow platform service on AWS, Azure and Google Cloud side by side: console steps, CLI, differences from AWS and official docs. Every CLI block on it is a runnable script in `multicloud/aws`, `multicloud/azure` or `multicloud/gcp`.

The page is built from those scripts, so edit a script and rebuild with `python multicloud/runbook/build.py`. Commit the rebuilt `multicloud/index.html` with your change. Details are in [multicloud/README.md](multicloud/README.md).

## Editing and adding guides

Each guide is a Markdown file in `content/`:

- `# Title` on the first line, followed by an intro paragraph.
- Every `## Heading` becomes a numbered **step** with its own "Done" checkbox. Don't start lines inside code blocks with `## `.
- Supported: `###` subheadings, lists, tables, fenced code blocks (with a language such as `bash` or `yaml`), `inline code`, **bold**, links.
- Callouts: start a blockquote with `> **Tip:**`, `> **Note:**`, `> **Warning:**`, `> **Cost:**`, `> **Why:**` or `> **In simple words:**`.
- Beginner style: each guide opens with a **"Start here: … in simple words"** step (an everyday comparison, a glossary and self-check questions), and every step starts with a one-line `> **In simple words:**` box. Keep that pattern when adding steps or guides.
- Write a literal `|` inside a table cell as `\|`.

To add a new tool (for example Jenkins), create `content/jenkins.md` and add an entry to `assets/js/config.js`:

```js
{ id: 'jenkins', title: 'Jenkins', badge: 'JK', color: '#d33833', level: 'Intermediate', hours: 6, desc: 'CI pipelines…' }
```

Its position in the array sets its place on the roadmap.

> Renaming a `##` heading resets that step's saved progress for learners, because progress is keyed by heading.
