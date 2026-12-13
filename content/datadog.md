# Datadog

Datadog is a monitoring service that runs in the cloud. You install one small program, the **Datadog Agent**, on your servers or Kubernetes nodes. It sends **metrics**, **traces** and **logs** to Datadog, where you build dashboards, get alerts and follow a slow request from a graph to the exact database call that made it slow. This guide explains Datadog in plain words, using the ShopNow example shop: the `checkout` and `payments-api` services in the `shop` namespace on Kubernetes.

> **Note:** Datadog is a paid product. To try the commands you need a Datadog account (a trial account is fine). The product facts here were checked against [docs.datadoghq.com](https://docs.datadoghq.com/) in December 2026. Datadog changes often: if a screen or setting looks different, trust the official docs.

> **Tip:** New to monitoring words like SLI, SLO and "golden signals"? Read [SRE Basics](#/tool/sre-basics) first. Want the open-source way? See [Prometheus and Grafana](#/tool/prometheus-grafana) and the [EKS monitoring stack](#/tool/eks-monitoring-stack). Comparing vendors? See [Dynatrace](#/tool/dynatrace).

## Start here: Datadog in simple words

> **In simple words:** Datadog is a monitoring service you rent. A small program called the Agent runs next to your apps, collects numbers (metrics), request stories (traces) and app messages (logs), and sends them to Datadog's website. There you see graphs, get alerts, and jump from a problem to its cause.

### Watch how it works

```svg Watch it work: the Datadog Agent collects metrics, traces and logs from the shop pods and sends them to your Datadog site, tags link them, a monitor pages on-call, and the engineer jumps from the latency spike to the trace to the log line. The animation loops.
<svg viewBox="0 0 600 402" role="img" data-anim="datadog" data-dur="45.05" data-starts="0 4.76 9.86 14.96 19.72 24.65 29.75 34.51 39.95" aria-label="Animated Datadog workflow. Collect: a customer pays in the ShopNow shop. The checkout pod calls the payments-api pod, which runs a database query on postgres. Today the query is slow. The Datadog Agent, which runs as one pod on every Kubernetes node, collects a latency metric from checkout and a trace span and a log line from payments-api. It sends all three to your Datadog site, such as US1 or EU1, signed with your API key. In Datadog the metric, the trace and the log line all carry the same tags: service payments-api, env prod and version 1.4.2, so they are linked. Alert: a monitor watches the p95 latency of payments-api. It has been above 500 milliseconds for 5 minutes, so the monitor goes from OK to ALERT. Its message sends a notification to the Slack channel shop-alerts and pages the on-call team team-a. Investigate: the engineer opens the shop dashboard from the alert and sees the latency spike. A click on the spike shows the traces behind it, and the trace shows its log lines through the shared trace_id. The flame graph shows that one postgres query took 1.9 seconds of the 2.1 second request: the slow database call is the cause.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<rect x="8" y="6" width="284" height="254" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
<rect x="300" y="6" width="292" height="228" rx="12" fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="7 4"/>
<polyline points="79,65 79,145" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="79,145 79,223" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="138,65 160,65" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="138,137 160,137" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="138,155 160,155" fill="none" stroke-linejoin="round" stroke="#64748b" stroke-width="1.8" stroke-dasharray="4 3" stroke-opacity=".7"/>
<polyline points="278,98 519,98" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="1.6" stroke-opacity=".8"/>
<polyline points="335,98 335,86" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="1.6" stroke-opacity=".8"/>
<polyline points="427,98 427,86" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="1.6" stroke-opacity=".8"/>
<polyline points="519,98 519,86" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="1.6" stroke-opacity=".8"/>
<polyline points="381,86 381,110" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="470,166 470,86" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="565,86 565,110" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="316,61 307,61 307,193 316,193" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="380,220 380,262" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="444,285 456,285" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<polyline points="520,262 520,220" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<rect x="14" y="12" width="196.8" height="16" rx="5" class="dg-box"/><text x="18" y="22" font-size="11" class="dg-muted">Kubernetes node · namespace shop</text>
<rect x="433.6" y="13" width="152.4" height="18" rx="5" class="dg-box"/><text x="582" y="25" text-anchor="end" font-size="13" font-weight="800" class="dg-muted">Datadog · your site</text>
<g><rect x="16" y="36" width="126" height="58" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.2189" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="20" y="40" width="118" height="50" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="79" y="61.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">checkout</text><text x="79" y="77" text-anchor="middle" font-size="11" class="dg-muted">web shop · Python</text></g>
<g><rect x="16" y="116" width="126" height="58" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1" keyTimes="0;0.2189;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="20" y="120" width="118" height="50" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="79" y="141.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">payments-api</text><text x="79" y="157" text-anchor="middle" font-size="11" class="dg-muted">v1.4.2 · Python</text></g>
<g><rect x="16" y="196" width="126" height="54" rx="12" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1" keyTimes="0;0.1057;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="20" y="200" width="118" height="46" rx="9" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="79" y="219.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">postgres</text><text x="79" y="235" text-anchor="middle" font-size="11" class="dg-muted">orders database</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><rect x="20" y="200" width="118" height="46" rx="9" fill="#e11d48"/><text x="79" y="227.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">slow query 1.9 s</text></g></g>
<g><rect x="156" y="36" width="126" height="214" rx="12" fill="#632ca6" fill-opacity=".18" stroke="#632ca6" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1057;0.3321" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="160" y="40" width="118" height="206" rx="9" class="dg-box" stroke="#632ca6" stroke-width="2.2"/><text x="219" y="124.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Datadog Agent</text><text x="219" y="140" text-anchor="middle" font-size="11" class="dg-muted">one pod per node</text><text x="219" y="155" text-anchor="middle" font-size="11" class="dg-muted">metrics · traces</text><text x="219" y="170" text-anchor="middle" font-size="11" class="dg-muted">logs</text></g>
<g><rect x="312" y="32" width="92" height="58" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2189;0.5472" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="316" y="36" width="84" height="50" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="358" y="57.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Metrics</text><text x="358" y="73" text-anchor="middle" font-size="11" class="dg-muted">p95 latency</text></g>
<g><rect x="404" y="32" width="92" height="58" rx="12" fill="#a855f7" fill-opacity=".18" stroke="#a855f7" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.2189;0.4377;0.766" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="408" y="36" width="84" height="50" rx="9" class="dg-box" stroke="#a855f7" stroke-width="2.2"/><text x="450" y="57.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Traces</text><text x="450" y="73" text-anchor="middle" font-size="11" class="dg-muted">flame graph</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><rect x="408" y="36" width="84" height="50" rx="9" fill="#e11d48"/><text x="450" y="65.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">DB 1.9 s</text></g></g>
<g><rect x="496" y="32" width="92" height="58" rx="12" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.2189;0.4377;0.766" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="500" y="36" width="84" height="50" rx="9" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="542" y="57.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Logs</text><text x="542" y="73" text-anchor="middle" font-size="11" class="dg-muted">error lines</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><rect x="500" y="36" width="84" height="50" rx="9" fill="#e11d48"/><text x="542" y="65.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">DB timeout</text></g></g>
<g><rect x="312" y="106" width="276" height="48" rx="12" fill="#eab308" fill-opacity=".18" stroke="#eab308" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.3321;0.4377;0.766;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="316" y="110" width="268" height="40" rx="9" class="dg-box" stroke="#eab308" stroke-width="2.2"/><text x="450" y="126.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Linked by tags</text><text x="450" y="142" text-anchor="middle" font-size="11" class="dg-muted">service:payments-api · env:prod</text></g>
<g><rect x="312" y="162" width="136" height="62" rx="12" fill="#e11d48" fill-opacity=".18" stroke="#e11d48" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4377;0.6604" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="316" y="166" width="128" height="54" rx="9" class="dg-box" stroke="#e11d48" stroke-width="2.2"/><text x="380" y="189.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Monitor</text><text x="380" y="205" text-anchor="middle" font-size="11" class="dg-muted">p95 above 500 ms</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.4377" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><rect x="316" y="166" width="128" height="54" rx="9" fill="#e11d48"/><text x="380" y="197.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">ALERT · p95 2.1 s</text></g></g>
<g><rect x="452" y="162" width="136" height="62" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6604;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="456" y="166" width="128" height="54" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="520" y="189.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Dashboard</text><text x="520" y="205" text-anchor="middle" font-size="11" class="dg-muted">shop overview</text></g>
<g><rect x="312" y="258" width="136" height="54" rx="23" fill="#db2777" fill-opacity=".18" stroke="#db2777" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5472;0.6604" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="316" y="262" width="128" height="46" rx="20" class="dg-box" stroke="#db2777" stroke-width="2.2"/><text x="380" y="281.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Slack + pager</text><text x="380" y="297" text-anchor="middle" font-size="11" class="dg-muted">@slack · @oncall</text></g>
<g><rect x="452" y="258" width="136" height="54" rx="23" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5472;0.766" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/></rect><rect x="456" y="262" width="128" height="46" rx="20" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="520" y="281.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Engineer</text><text x="520" y="297" text-anchor="middle" font-size="11" class="dg-muted">on call tonight</text></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0053;0.0475" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M79,65 L79,145" keyPoints="0;0;1;1" keyTimes="0;0.0053;0.0475;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0528;0.0951" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M79,145 L79,223" keyPoints="0;0;1;1" keyTimes="0;0.0528;0.0951;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1102;0.1509" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M138,65 L219,65" keyPoints="0;0;1;1" keyTimes="0;0.1102;0.1509;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1396;0.1781" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M138,137 L219,137" keyPoints="0;0;1;1" keyTimes="0;0.1396;0.1781;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1691;0.2075" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M138,155 L219,155" keyPoints="0;0;1;1" keyTimes="0;0.1691;0.2075;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#64748b" stroke="#fff" stroke-width="1.6"/><path d="M-5,-2 H5 M-5,2 H3" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2234;0.2664" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M278,98 L335,98 L335,61" keyPoints="0;0;1;1" keyTimes="0;0.2234;0.2664;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2483;0.2936" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M278,98 L427,98 L427,61" keyPoints="0;0;1;1" keyTimes="0;0.2483;0.2936;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2732;0.3208" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M278,98 L519,98 L519,61" keyPoints="0;0;1;1" keyTimes="0;0.2732;0.3208;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#64748b" stroke="#fff" stroke-width="1.6"/><path d="M-5,-2 H5 M-5,2 H3" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3405;0.406" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M381,70 L381,130" keyPoints="0;0;1;1" keyTimes="0;0.3405;0.406;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3405;0.406" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M470,70 L470,130" keyPoints="0;0;1;1" keyTimes="0;0.3405;0.406;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3405;0.406" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M565,70 L565,130" keyPoints="0;0;1;1" keyTimes="0;0.3405;0.406;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4443;0.5318" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M358,61 L307,61 L307,193 L380,193" keyPoints="0;0;1;1" keyTimes="0;0.4443;0.5318;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5528;0.6015" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M380,193 L380,285" keyPoints="0;0;1;1" keyTimes="0;0.5528;0.6015;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6083;0.6491" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M380,285 L520,285" keyPoints="0;0;1;1" keyTimes="0;0.6083;0.6491;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6667;0.7512" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M520,285 L520,193" keyPoints="0;0;1;1" keyTimes="0;0.6667;0.7512;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7709;0.8192" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M470,193 L470,61" keyPoints="0;0;1;1" keyTimes="0;0.7709;0.8192;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8264;0.8771" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><animateMotion path="M470,61 L470,130 L565,130 L565,61" keyPoints="0;0;1;1" keyTimes="0;0.8264;0.8771;1" calcMode="linear" dur="45.05s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,326.5) scale(.8)"><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="330">request</text><g transform="translate(93.4,326.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="104.8" y="330">metric</text><g transform="translate(160.8,326.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="172.2" y="330">trace span</text><g transform="translate(251.4,326.5) scale(.8)"><g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#64748b" stroke="#fff" stroke-width="1.6"/><path d="M-5,-2 H5 M-5,2 H3" stroke="#fff" stroke-width="1.4"/></g></g><text x="263.6" y="330">log line</text><g transform="translate(332.4,326.5) scale(.8)"><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g><text x="345.4" y="330">notification</text><g transform="translate(435,326.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="446.4" y="330">page</text><g transform="translate(491.2,326.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="502.6" y="330">jump by tags</text></g>
<rect x="12" y="342" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="342" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="45.05s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1057" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#6366f1"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="365" font-size="14" font-weight="800" fill="#6366f1">A customer pays in the shop</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">A request · 1/9</text><text x="60" y="386" font-size="12.5" class="dg-text">checkout calls payments-api, which queries postgres. Today it is slow.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1057;0.2189" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#0d9488"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="365" font-size="14" font-weight="800" fill="#0d9488">The Agent collects all three signals</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Collect · 2/9</text><text x="60" y="386" font-size="12.5" class="dg-text">A metric from checkout, a trace span and a log line from payments-api.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2189;0.3321" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#0d9488"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="365" font-size="14" font-weight="800" fill="#0d9488">It sends them to your Datadog site</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Collect · 3/9</text><text x="60" y="386" font-size="12.5" class="dg-text">Signed with your API key, to the site you picked, such as US1 or EU1.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3321;0.4377" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#0d9488"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="365" font-size="14" font-weight="800" fill="#0d9488">Tags link them together</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Collect · 4/9</text><text x="60" y="386" font-size="12.5" class="dg-text">All three carry service:payments-api, env:prod and version:1.4.2.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4377;0.5472" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#e11d48"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="365" font-size="14" font-weight="800" fill="#e11d48">A monitor sees p95 cross 500 ms</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Alert · 5/9</text><text x="60" y="386" font-size="12.5" class="dg-text">p95 latency has been above 500 ms for 5 minutes: OK becomes ALERT.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5472;0.6604" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#e11d48"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="365" font-size="14" font-weight="800" fill="#e11d48">Slack gets a message, on-call is paged</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Alert · 6/9</text><text x="60" y="386" font-size="12.5" class="dg-text">The message has @slack-shop-alerts and @oncall-team-a. The phone rings.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6604;0.766" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#7c3aed"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="365" font-size="14" font-weight="800" fill="#7c3aed">The engineer opens the dashboard</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Investigate · 7/9</text><text x="60" y="386" font-size="12.5" class="dg-text">The alert links to the shop dashboard: p95 for payments-api jumped.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.766;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#7c3aed"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="365" font-size="14" font-weight="800" fill="#7c3aed">Spike → trace → log line</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Investigate · 8/9</text><text x="60" y="386" font-size="12.5" class="dg-text">Click the spike to see its traces, then the trace’s logs (same trace_id).</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8868" calcMode="discrete" dur="45.05s" repeatCount="indefinite"/><circle cx="36" cy="370" r="14" fill="#7c3aed"/><text x="36" y="375" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="365" font-size="14" font-weight="800" fill="#7c3aed">Found it: a slow database call</text><text x="578" y="365" text-anchor="end" font-size="10.5" class="dg-muted">Investigate · 9/9</text><text x="60" y="386" font-size="12.5" class="dg-text">The flame graph shows one postgres query took 1.9 s of the 2.1 s request.</text></g>
</svg>
```

```steps
#6366f1 | A request | A customer pays in the shop | checkout calls payments-api, which queries postgres. Today it is slow.
#0d9488 | Collect | The Agent collects all three signals | A metric from checkout, a trace span and a log line from payments-api.
#0d9488 | Collect | It sends them to your Datadog site | Signed with your API key, to the site you picked, such as US1 or EU1.
#0d9488 | Collect | Tags link them together | All three carry service:payments-api, env:prod and version:1.4.2.
#e11d48 | Alert | A monitor sees p95 cross 500 ms | p95 latency has been above 500 ms for 5 minutes: OK becomes ALERT.
#e11d48 | Alert | Slack gets a message, on-call is paged | The message has @slack-shop-alerts and @oncall-team-a. The phone rings.
#7c3aed | Investigate | The engineer opens the dashboard | The alert links to the shop dashboard: p95 for payments-api jumped.
#7c3aed | Investigate | Spike → trace → log line | Click the spike to see its traces, then the trace’s logs (same trace_id).
#7c3aed | Investigate | Found it: a slow database call | The flame graph shows one postgres query took 1.9 s of the 2.1 s request.
```

### The problem it solves

Without a central monitoring tool, a typical night on call looks like this:

- CPU graphs live in one tool, logs sit on each server, and nobody can see how a request travels between services.
- An alert says "payments is slow", but not **why**. You SSH into five machines and `grep` log files.
- Each team names things differently (`prod`, `production`, `prd`), so you can't filter everything for one service.

Datadog puts metrics, traces and logs in **one place** and links them with the same **tags** (`service`, `env`, `version`). One click takes you from a spike on a graph to the slow request, and from the request to its log lines.

### A real-life comparison

Think of a **hospital**:

- The **Agent** is a nurse on each floor. She measures every patient (metrics), writes notes (logs), and follows patients when they move between rooms (traces).
- **Datadog** is the records office. Everything the nurses collect ends up there.
- **Tags** are the patient's wristband. Every measurement and note carries the same ID, so the doctor can pull "everything about this patient" at once.
- **Monitors** are the alarms on the heart monitor. When a number crosses a line, they page the doctor on duty.

### How it works

```text
  Your servers / Kubernetes nodes                     Datadog (SaaS, the site you chose)
 ┌───────────────────────────────────┐            ┌──────────────────────────────────┐
 │ checkout, payments-api, postgres  │            │ Metrics   Traces (APM)   Logs     │
 │        │ metrics, traces, logs    │  HTTPS +   │      └──── linked by tags ───┘    │
 │        ▼                          │  API key   │ Dashboards · Monitors · SLOs     │
 │  Datadog Agent (one per node) ────┼───────────▶│                                  │
 └───────────────────────────────────┘            └───────────────┬──────────────────┘
                                                                  ▼
                                               Slack, pager (On-Call), email, incidents
```

### Key words

| Word | Simple meaning |
|---|---|
| **Agent** | The Datadog program that runs on each host or Kubernetes node and sends data to Datadog |
| **Site** | The Datadog region your account lives in, like US1 or EU1. Data never moves between sites |
| **API key** | A secret that lets the Agent **send** data to your account |
| **Application key** | A secret that, with an API key, lets scripts and Terraform **read and change** things in Datadog |
| **Tag** | A `key:value` label such as `env:prod` or `service:payments-api`, attached to data |
| **Unified service tagging** | Putting the same three tags, `env`, `service` and `version`, on every metric, trace and log |
| **Metric** | A number over time, like requests per second or CPU use |
| **Custom metric** | A metric you send yourself (not from a built-in integration). Each name + tag combination is billed |
| **Trace / span** | A trace is one request's whole journey. A span is one step in it (one service call, one database query) |
| **APM** | Application Performance Monitoring: Datadog's tracing product |
| **Log** | A line your app writes, like `payment failed: card declined` |
| **Index** | Where logs are kept to be searchable. You choose which logs go in, and for how long |
| **Monitor** | An alert rule: "if this crosses that line, notify these people" |
| **SLO** | Service Level Objective, a reliability target like "99.9% of payments succeed over 30 days" |

### Check yourself

1. What does the Agent do, and where does it run?
2. Why do the metric, the trace and the log line for one request carry the same tags?
3. Which key does the Agent need, and which key does Terraform need?

> **Tip:** Answers: 1) It collects metrics, traces and logs on each host or Kubernetes node and sends them to your Datadog site. 2) So Datadog can link them: from a metric spike you can open the matching traces, and from a trace its log lines. 3) The Agent needs only an API key. Terraform needs an API key and an application key, because it reads and changes your Datadog setup.

## Sites, keys and how the Agent works

> **In simple words:** Choose your Datadog site once and use the same value everywhere. Keep the "send data" key (API key) separate from the "change things" key (application key). The Agent is several small helpers in one package.

### Datadog sites

Datadog runs several independent **sites** around the world. Your account lives in exactly one. The Agent, the API and Terraform must all point to **your** site, or your data goes nowhere.

| Site | Web address | Value for `DD_SITE` / `site` | Location |
|---|---|---|---|
| US1 | `https://app.datadoghq.com` | `datadoghq.com` | US |
| US3 | `https://us3.datadoghq.com` | `us3.datadoghq.com` | US |
| US5 | `https://us5.datadoghq.com` | `us5.datadoghq.com` | US |
| EU1 | `https://app.datadoghq.eu` | `datadoghq.eu` | EU (Germany) |
| AP1 | `https://ap1.datadoghq.com` | `ap1.datadoghq.com` | Japan |
| AP2 | `https://ap2.datadoghq.com` | `ap2.datadoghq.com` | Australia |
| UK1 | `https://uk1.datadoghq.com` | `uk1.datadoghq.com` | UK |
| US1-FED | `https://app.ddog-gov.com` | `ddog-gov.com` | US (government) |
| US2-FED | `https://us2.ddog-gov.com` | `us2.ddog-gov.com` | US (government) |

Not sure which one is yours? Look at the address bar when you log in, or click your profile avatar (lower left) and open **My Preferences**: your site is listed at the top.

> **Warning:** Each site is completely separate, and you can't share data between sites. "The Agent runs but nothing shows up" is very often a wrong `site` value. This guide uses US1 (`datadoghq.com`) in examples: change it if your account is somewhere else.

### Three kinds of keys

| Key | What it is for | Who uses it | Safe in a browser? |
|---|---|---|---|
| **API key** | Sending data **into** Datadog. Unique to your organization | The Agent, DogStatsD, log shippers | No |
| **Application key** | Together with an API key, **reading and changing** things through the API (monitors, dashboards, SLOs) | Terraform, scripts, CI jobs | No |
| **Client token** | Sending data from apps that run on users' devices | RUM and browser logs | Yes, it is made for that |

Good habits with keys:

- An **application key belongs to the user who created it** and has that user's permissions. If that user's account is disabled, their application keys stop working. For automation, use a service account, and give the key **scopes** so it can do only what it needs.
- Keys are **long-lived and have no built-in expiry**. Keep them in a secrets manager or a Kubernetes Secret, never in Git.
- Use a **separate API key per deployment** (for example one for the `shop-prod` cluster, one for the CI runners). Then you can rotate or revoke one without breaking the others.
- A revoked API key can be restored within 7 days. A revoked application key can't be restored.

> **Note:** For new integrations, Datadog now also offers personal access tokens and service access tokens as an alternative to application keys. The Terraform provider accepts these too (`bearer_token`). This guide uses the classic API key + application key pair, because most tutorials and tools still do.

### What the Agent is made of

The Agent is open source and runs on Linux, Windows, macOS, Docker and Kubernetes. Out of the box it sends 75–100 system metrics (CPU, memory, disk, network…) every 15–20 seconds. Logs and traces are extra features you turn on.

| Part | What it does | How apps reach it |
|---|---|---|
| **Core Agent** | Runs checks (system, integrations like Redis) and sends metrics | It pulls the data itself |
| **DogStatsD** | Receives custom metrics from your code | UDP port `8125` |
| **Trace Agent** | Receives spans from tracing libraries, sends traces | A Unix socket in `/var/run/datadog/`, or TCP port `8126` |
| **Logs Agent** | Reads log files (on Kubernetes, the files in `/var/log/pods`) and sends them | It tails the files |
| **Cluster Agent** (Kubernetes only) | One per cluster. Talks to the Kubernetes API for the node Agents. Its **Admission Controller** injects settings like `DD_AGENT_HOST` and the `env`/`service`/`version` values into new pods | Automatic |

## Install the Agent

> **In simple words:** On a Linux server you run one command. On Kubernetes you install the Datadog Operator, put the API key in a Secret, and apply one small YAML file. A few minutes later the host appears in Datadog.

### On a Linux host

The easiest way is the in-app page: in Datadog, open **Fleet Automation** (or **Install the Agent → Linux**). It shows a command already filled in with your API key and site. It looks like this:

```bash
DD_API_KEY=<your-api-key> \
DD_SITE="datadoghq.com" \
DD_ENV=prod \
DD_TAGS="team:team-a,app:shop" \
bash -c "$(curl -L https://install.datadoghq.com/scripts/install_script_agent7.sh)"
```

- `DD_API_KEY` is the only required variable. `DD_SITE` is your site from the table above.
- `DD_ENV` and `DD_TAGS` are optional: they are added to every metric, log and trace from this host. `DD_TAGS` is a comma-separated list of `key:value` tags.
- These variables are only used at the **first** install. They don't overwrite an existing config file.

> **Warning:** This pipes a script from the internet into `bash` as root. That's normal for a lab, but in production most teams install the Agent with configuration management (Ansible, Chef, Puppet) or a golden machine image, so every server is set up the same reviewed way.

The settings end up in **`/etc/datadog-agent/datadog.yaml`**. The important lines:

```yaml
api_key: <your-api-key>
site: datadoghq.com
env: prod
tags:
  - team:team-a
  - app:shop
logs_enabled: true    # log collection is off until you set this
```

Integration settings live in **`/etc/datadog-agent/conf.d/<integration>.d/conf.yaml`**. Each folder has a `conf.yaml.example` you can copy.

Everyday commands:

| Task | Command |
|---|---|
| Start / stop / restart | `sudo systemctl start datadog-agent` (or `stop`, `restart`) |
| Is the service running? | `sudo systemctl status datadog-agent` |
| Full status page (checks, API key, logs, APM) | `sudo datadog-agent status` |
| Run one check by hand | `sudo -u dd-agent -- datadog-agent check <check-name>` |
| Send a support bundle | `sudo datadog-agent flare` |

**What you'll see:** `sudo datadog-agent status` prints a long report: look for API key problems, check errors, and whether logs and traces are flowing. In Datadog, the host shows up in the Infrastructure list within a few minutes.

To remove it: `sudo apt-get remove datadog-agent -y` (Debian/Ubuntu) or `sudo yum remove datadog-agent` (Red Hat family). The config folder `/etc/datadog-agent` stays until you delete it.

### On Kubernetes with the Datadog Operator (recommended)

Datadog's docs list three ways to install on Kubernetes: the **Datadog Operator (recommended)**, the **Helm chart**, or a hand-written DaemonSet. The Operator is a controller that reads one `DatadogAgent` object and creates everything else for you. It also reports health and errors in that object's status.

Install the Operator in its own namespace and create the API key Secret:

```bash
helm repo add datadog https://helm.datadoghq.com
helm repo update
helm install datadog-operator datadog/datadog-operator --namespace datadog --create-namespace
kubectl create secret generic datadog-secret --from-literal api-key=<your-api-key> -n datadog
```

> **Warning:** A key typed on the command line ends up in your shell history. For real clusters, create the Secret from a secrets manager (for example with External Secrets and [AWS Secrets Manager](#/tool/aws-secrets)), and keep the Secret out of Git.

Now describe the Agent you want in **`datadog-agent.yaml`**. This one also turns on log collection and automatic tracing for the `shop` namespace (both are explained later):

```yaml
apiVersion: datadoghq.com/v2alpha1
kind: DatadogAgent
metadata:
  name: datadog
  namespace: datadog
spec:
  global:
    clusterName: shop-prod
    site: datadoghq.com
    credentials:
      apiSecret:
        secretName: datadog-secret
        keyName: api-key
    tags:
      - "team:team-a"
  features:
    logCollection:
      enabled: true
      containerCollectAll: true
    apm:
      instrumentation:
        enabled: true
        enabledNamespaces:
          - shop
```

| Line | Meaning |
|---|---|
| `clusterName` | Shows up as a tag on everything from this cluster. Lowercase letters, numbers and hyphens, starts with a letter, ends with a letter or number, 80 characters at most |
| `site` | Your Datadog site |
| `credentials.apiSecret` | Read the API key from the Secret `datadog-secret`, key `api-key` |
| `tags` | Extra tags for every metric, event and service check from this cluster |
| `logCollection` | Collect container logs. `containerCollectAll: true` means "from every container" |
| `apm.instrumentation` | Single Step Instrumentation: add the tracing library to pods automatically, here only in namespace `shop` |

```bash
kubectl apply -f datadog-agent.yaml
kubectl get pods -n datadog
```

**What you'll see:** the Operator pod, one **node Agent** pod per node (a DaemonSet), and the **Cluster Agent** pod(s), all `Running` after a minute or two. In Datadog, the Agent pods appear on the **Containers** page within a few minutes. To look inside one Agent:

```bash
kubectl exec -it <agent-pod-name> -n datadog -- agent status
```

> **Why:** Put the Agent in its own namespace (`datadog`), not next to your apps. Single Step Instrumentation does **not** instrument pods in the namespace where the Agent runs.

### Or with the Helm chart

If your team already manages everything with Helm values files, the `datadog/datadog` chart works too:

```bash
helm repo add datadog https://helm.datadoghq.com
helm repo update
kubectl create namespace datadog
kubectl -n datadog create secret generic datadog-secret --from-literal api-key=<your-api-key>
helm install datadog-agent -f datadog-values.yaml datadog/datadog --namespace datadog
```

`datadog-values.yaml` with the same features:

```yaml
datadog:
  apiKeyExistingSecret: datadog-secret
  clusterName: shop-prod
  site: datadoghq.com
  tags:
    - "team:team-a"
  logs:
    enabled: true
    containerCollectAll: true
  apm:
    instrumentation:
      enabled: true
      enabledNamespaces:
        - shop
```

| | Datadog Operator | Helm chart |
|---|---|---|
| Docs' recommendation | Recommended | Supported |
| You change settings by | Editing the `DatadogAgent` object (`kubectl apply`) | Editing values and running `helm upgrade` |
| Health and errors | Shown in the `DatadogAgent` status | Look at pods and Helm release |
| Good fit for | GitOps with Argo CD, many clusters | Teams already standardized on Helm values ([Helm per environment](#/tool/helm-environments)) |

To uninstall: with the Operator, `kubectl delete datadogagent datadog -n datadog` and then `helm uninstall datadog-operator -n datadog`. With the chart, `helm uninstall datadog-agent -n datadog`.

## Tags and unified service tagging

> **In simple words:** Tags are labels like `env:prod`. Three special tags, `env`, `service` and `version`, put on every metric, trace and log of a service, let Datadog link them all. Set them once, in the Deployment labels.

### Tag rules in short

- Use the `key:value` form: `env:prod`, `team:team-a`, `service:payments-api`.
- Tags start with a letter, are at most 200 characters, and metric and span tags are made **lowercase**. So avoid camelCase keys.
- Some tag keys are **reserved** and have a special job: `host`, `device`, `source` (picks the log pipeline, like `source:python`), `service`, `env`, `version` and `team`.

Tags come from many places: the Agent config (`tags` / `DD_TAGS`), Kubernetes (namespace, pod, Deployment, cluster name), cloud integrations (your AWS resource tags), and your own code.

### Unified service tagging on Kubernetes

Put three labels on **both** the Deployment and its pod template. Datadog reads them for metrics and logs. For traces, the tracing library needs the same values as the environment variables `DD_ENV`, `DD_SERVICE` and `DD_VERSION`. The Kubernetes downward API copies them from the labels, so you write each value only once:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: shop
  labels:
    tags.datadoghq.com/env: "prod"
    tags.datadoghq.com/service: "payments-api"
    tags.datadoghq.com/version: "1.4.2"
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
        tags.datadoghq.com/env: "prod"
        tags.datadoghq.com/service: "payments-api"
        tags.datadoghq.com/version: "1.4.2"
    spec:
      containers:
        - name: payments-api
          image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/shop/payments-api:1.4.2
          ports:
            - containerPort: 8080
          env:
            - name: DD_ENV
              valueFrom:
                fieldRef:
                  fieldPath: metadata.labels['tags.datadoghq.com/env']
            - name: DD_SERVICE
              valueFrom:
                fieldRef:
                  fieldPath: metadata.labels['tags.datadoghq.com/service']
            - name: DD_VERSION
              valueFrom:
                fieldRef:
                  fieldPath: metadata.labels['tags.datadoghq.com/version']
```

> **Tip:** If the Cluster Agent's Admission Controller is on (it is by default with the Operator), it injects these three environment variables for you from the labels. Writing them out, as above, still works and makes the setup easy to read.

> **Tip:** Let your CI pipeline set `version` to the image tag. Then every deploy shows up as a new version in APM, and you can compare error rates and latency between `1.4.1` and `1.4.2`.

> **Warning:** Never put unbounded values (user IDs, order IDs, request IDs, full URLs) into **metric** tags. Each new value creates new custom metrics, which costs money and makes queries slow. Put such details into **log attributes** or **span tags** instead.

## Integrations, metrics and dashboards

> **In simple words:** Integrations collect data from things you didn't write, like AWS, Redis or Postgres. Numbers you send from your own code are custom metrics. A dashboard puts the right graphs on one screen.

### Three kinds of integrations

| Kind | How it works | Examples |
|---|---|---|
| **Agent-based** | A check inside the Agent connects to the technology and collects metrics (and logs) | Redis, Postgres, NGINX, Kafka |
| **Authentication (crawler)** | You give Datadog credentials; Datadog's servers pull data through the provider's API | AWS, Azure, Slack, PagerDuty |
| **Library** | A library in your app talks to Datadog | Tracing libraries for Python, Java, Node.js… |

On Kubernetes, the Agent uses **Autodiscovery**: when a matching container starts, it runs the check against that container, wherever it lands. Some common technologies are configured automatically, so check the auto-configuration list first. Otherwise tell the Agent with an annotation on the pod template. For the ShopNow Redis cache (container name `redis`):

```yaml
template:
  metadata:
    annotations:
      ad.datadoghq.com/redis.checks: |
        {
          "redisdb": {
            "init_config": {},
            "instances": [{"host": "%%host%%", "port": 6379}]
          }
        }
```

`%%host%%` is a template variable: the Agent fills in the pod's IP address. Newer setups (Agent and Cluster Agent 7.82+, with Datadog Operator 1.29+ or Helm chart 3.236.0+) can put the same check in a separate **`DatadogInstrumentation`** object (`apiVersion: datadoghq.com/v1alpha1`) instead, which the docs now recommend: you can change it without touching or restarting the app's pods.

> **Tip:** For AWS, turn on the AWS integration (it reads CloudWatch metrics and your AWS tags). Cloud metrics arrive a few minutes late, so Datadog recommends an **evaluation delay** of about 15 minutes on monitors that use them. See [AWS CloudWatch](#/tool/aws-cloudwatch) for what those metrics mean.

### Metric types

| Type | Simple meaning | ShopNow example |
|---|---|---|
| **COUNT** | How many times something happened in an interval | Orders placed in the last 10 seconds |
| **RATE** | The same, but per second | Requests per second |
| **GAUGE** | A value right now (the last one wins) | Free disk space, queue length |
| **HISTOGRAM** | The Agent works out avg, median, max, 95th percentile and count of many values | Basket value, computed per host |
| **DISTRIBUTION** | Like a histogram, but Datadog combines values from **all** hosts, so percentiles are correct for the whole service | Request latency across all pods |

### Reading a metric query

```text
avg:system.cpu.user{env:prod,service:payments-api} by {host}
 │         │                  │                        │
 │         │                  │                        └ one line per host
 │         │                  └ filter: only data with these tags
 │         └ metric name
 └ space aggregation: how to combine many sources into one line (avg, sum, min, max)
```

Two more pieces you will see often:

- `.as_count()` shows a COUNT or RATE metric as "how many in each interval" (handy for error counts).
- `.rollup(avg, 60)` sets the **time** aggregation: one point per 60 seconds, averaged.

APM latency is a distribution metric, so you can ask for percentiles directly: `p95:trace.flask.request{env:prod,service:payments-api}`.

### Send your own metric with DogStatsD

Business numbers (orders, basket value) are not in any integration. Send them from code to the Agent's DogStatsD port. On Kubernetes, turn the port on in the `DatadogAgent` with `features.dogstatsd.hostPortConfig.enabled: true`, and give the app the node's IP as `DD_AGENT_HOST` (from `status.hostIP`, or let the Admission Controller inject it). Then, in Python (`pip install datadog`):

```py
import os
from datadog import initialize, statsd

initialize(statsd_host=os.environ.get("DD_AGENT_HOST", "127.0.0.1"), statsd_port=8125)

def place_order(order):
    # ... save the order ...
    statsd.increment("shop.orders.placed", tags=["payment_method:" + order.payment_method])
    statsd.distribution("shop.basket.value", order.total, tags=["currency:usd"])
```

Every unique combination of metric name and tag values is **one custom metric**, and custom metrics are billed. Try it: how many does one careless tag add?

```pyrun
# Worst case: every combination of tag values appears at least once per hour.
# COUNT, RATE, GAUGE: 1 custom metric per combination.
# HISTOGRAM and DISTRIBUTION: 5 per combination (DISTRIBUTION with percentiles: 10).
from math import prod

PER_COMBO = {"count": 1, "rate": 1, "gauge": 1, "histogram": 5, "distribution": 5}

def custom_metrics(tags, kind, percentiles=False):
    combos = prod(len(values) for values in tags.values()) if tags else 1
    per = PER_COMBO[kind] * (2 if kind == "distribution" and percentiles else 1)
    return combos, combos * per

pods = [f"payments-api-{i}" for i in range(6)]
examples = [
    ("shop.orders.placed", "count", False,
     {"payment_method": ["card", "paypal", "gift_card"], "pod_name": pods}),
    ("shop.basket.value", "distribution", False, {"currency": ["usd", "eur"]}),
    ("shop.basket.value (+ percentiles)", "distribution", True, {"currency": ["usd", "eur"]}),
    ("shop.orders.placed + customer_id tag (oops)", "count", False,
     {"payment_method": ["card", "paypal", "gift_card"], "pod_name": pods,
      "customer_id": range(50_000)}),
]

print(f"{'metric':45} {'type':13} {'combinations':>12} {'custom metrics':>15}")
for name, kind, pct, tags in examples:
    combos, total = custom_metrics(tags, kind, pct)
    print(f"{name:45} {kind:13} {combos:>12,} {total:>15,}")
print("\nOne customer_id tag turned 18 custom metrics into 900,000. Put IDs in logs or spans instead.")
```

### Dashboards

A **dashboard** is a page of widgets: timeseries graphs, single numbers (query value), top lists, heatmaps, SLO and monitor summaries. Add **template variables** such as `$env` and `$service` at the top, so one dashboard works for every environment and service.

A good first ShopNow dashboard, from top to bottom:

| Row | Widgets |
|---|---|
| Users (RED method) | Requests/s, error rate, p95 latency for `checkout` and `payments-api` |
| Reliability | SLO widget for payments, monitor summary for `service:payments-api` |
| Dependencies | Redis hit rate, Postgres connections and query time |
| Saturation (USE method) | CPU and memory per node and per pod, pod restarts |
| Business | `shop.orders.placed` by payment method |

> **Tip:** Installed integrations come with ready-made dashboards (Redis, Postgres, Kubernetes). Clone one and trim it instead of starting from zero. For one-off investigations, use a **Notebook**: graphs and notes together, easy to share in a postmortem. See [SRE Basics](#/tool/sre-basics) for the RED and USE methods.

## APM: distributed tracing

> **In simple words:** APM follows one request through all your services and shows how long each step took, as a flame graph. With Single Step Instrumentation you turn it on without changing your code.

### The words

| Word | Simple meaning | ShopNow example |
|---|---|---|
| **Trace** | One request's whole journey | One "Pay" click, through checkout, payments-api and postgres |
| **Span** | One timed step in a trace | `payments-api` handling `POST /charge`; one database query |
| **Service** | A program that does one job | `checkout`, `payments-api`, `postgres` |
| **Resource** | One endpoint or query of a service | `POST /charge`, `SELECT … FROM orders` |
| **Flame graph** | A picture of the trace: each bar is a span, wider means slower | The postgres bar takes most of the width |
| **Trace ID** | The ID shared by all spans (and log lines) of one request | Passed between services in HTTP headers |

### Turn it on: Single Step Instrumentation (recommended)

Datadog recommends **Single Step Instrumentation (SSI)**: the Agent adds the tracing library to your applications, so you don't change code or Dockerfiles. You already enabled it for namespace `shop` in the `DatadogAgent` above. New pods get it, so restart the apps once:

```bash
kubectl rollout restart deployment -n shop
kubectl get pod <payments-api-pod> -n shop -o jsonpath='{.spec.initContainers[*].name}'
```

**What you'll see:** the list of init containers includes `datadog-init-apm-inject` and `datadog-lib-python-init` (one `datadog-lib-<language>-init` per language). After some traffic, `checkout` and `payments-api` appear on the **APM → Services** page.

On a Linux host, add `DD_APM_INSTRUMENTATION_ENABLED=host` to the install command, restart your apps, and check with `cat /etc/ld.so.preload && ls /opt/datadog-packages/ | grep apm`.

Things to know about SSI:

- SSI turns itself off for an app if it finds custom instrumentation code already in it.
- It adds a little startup time to instrumented apps.
- It installs the latest library versions unless you pin them (with `targets` and `ddTraceVersions` in the config).
- It doesn't instrument the namespace where the Agent runs.

### The manual way: `ddtrace-run`

Use this when SSI doesn't support your setup, or when you want the library version pinned in your own image. For Python the library is **`ddtrace`**:

```bash
pip install ddtrace
ddtrace-run python app.py     # start your app through ddtrace-run
ddtrace-run --info            # check the settings the library sees
```

In a Dockerfile:

```dockerfile
RUN pip install ddtrace
CMD ["ddtrace-run", "python", "app.py"]
```

The library must also know where the Agent is. On Kubernetes, the easiest way is the Admission Controller: add the label `admission.datadoghq.com/enabled: "true"` to the pod template, and it injects `DD_AGENT_HOST` / `DD_TRACE_AGENT_URL` for you.

> **Note:** `ddtrace` 4.0 dropped support for Python 3.8. If an old service is stuck on 3.8, pin an older `ddtrace` major version and plan the upgrade.

### What you get

- A **service page** for each service: requests, errors and latency (p50, p95, p99), split by resource (endpoint) and by version.
- **Trace metrics** such as `trace.flask.request.hits`, `trace.flask.request.errors` and the latency distribution `trace.flask.request`. The middle part is the span name: with default settings, a Flask app's request span is `flask.request` and a `psycopg` query span is `postgres.query`. Check the exact names on your service page. Trace metrics are computed from **100% of traffic**, even when only some traces are kept, so they are safe for dashboards, monitors and SLOs.

### Ingestion and retention: which traces are kept

Storing every span of every request would be huge, so there are two filters. **Ingestion** decides which traces leave the app and the Agent (sampling, also set remotely on the **Ingestion Control** page). **Retention filters** decide which ingested spans are **indexed** and kept for 15 days to search; the default and intelligent filters keep a spread of normal, error and slow traces.

> **Note:** Trace Analytics monitors only see spans kept by **custom** retention filters. If you want to alert on spans, add a retention filter for them first.

## Logs: collect, process and keep

> **In simple words:** The Agent ships your app's log lines. Pipelines turn them into fields you can search. Indexes decide which logs stay searchable and for how long (and what you pay). Archives keep everything cheaply in your own storage bucket.

### Collect

On Kubernetes you already turned on `logCollection` with `containerCollectAll: true`. Your apps only need to write to **stdout/stderr**. Kubernetes stores those streams as files in `/var/log/pods`, and the Agent on each node reads them. Datadog recommends this file-based method.

- The `service` tag comes from the `tags.datadoghq.com/service` label. Without it, the Agent uses the short image name as `service` and `source`.
- Write logs as **JSON** if you can: Datadog parses JSON logs automatically.

On a plain Linux host, set `logs_enabled: true` and add a file like `/etc/datadog-agent/conf.d/payments.d/conf.yaml`:

```yaml
logs:
  - type: file
    path: "/var/log/payments/app.log"
    service: "payments-api"
    source: "python"
```

Drop noise or hide secrets **before** logs leave the node with `log_processing_rules` (types include `exclude_at_match`, `include_at_match` and `mask_sequences`). For example, drop health-check lines from the payments container with an annotation on the pod template:

```yaml
metadata:
  annotations:
    ad.datadoghq.com/payments-api.logs: >-
      [{"source": "python", "service": "payments-api",
        "log_processing_rules": [{"type": "exclude_at_match",
          "name": "drop_health_checks", "pattern": "GET /healthz"}]}]
```

### Process: pipelines and facets

- A **pipeline** is a list of **processors** applied in order to matching logs: a Grok parser turns text into fields, remappers set the official `status`, `service`, `timestamp` and trace ID, and so on. Integration pipelines are picked by the `source` tag (for example `source:nginx`).
- A **facet** is a field you can filter and group by in the Log Explorer (for example `@http.status_code`). A **measure** is a numeric facet you can graph (for example `@duration`).

Search examples in the Log Explorer:

| Query | Finds |
|---|---|
| `service:payments-api status:error` | Error logs of payments-api |
| `service:payments-api @http.status_code:[500 TO 599]` | 5xx responses (needs the attribute parsed) |
| `env:prod "card declined"` | Lines containing that exact phrase |
| `trace_id:<id>` | Every log line of one request |

### Keep: indexes, exclusion filters, archives, Flex Logs

```flow
📥 | Ingest | Every log line the Agent sends arrives here. You can watch it live in Live Tail.
✂️ | Exclusion filters | Per index, drop or sample logs you don't need to search (for example 90% of info logs). Dropped logs can still become metrics and be archived.
🔎 | Indexes | Searchable logs, with a retention period and an optional daily quota per index. Log monitors only look at indexed logs.
📊 | Log-based metrics | Count or measure logs as metrics before you drop them: cheap long-term trends.
🗄️ | Archives | A copy of all ingested logs in your own S3, Azure or GCS bucket. Rehydrate them later if you need to search old logs.
🧊 | Flex Logs | Long, cheaper retention: storage and query power are priced separately, and you pick a compute size. No monitors on Flex logs.
```

> **Cost:** A common plan for ShopNow: index all `status:error` logs, keep only a sample of successful request logs, generate a metric from request logs first, and archive everything to S3 for audits. Most of the log bill comes from **indexing**, so decide on purpose what goes into an index.

## Follow one request: trace, log line and metric

> **In simple words:** One customer click creates a trace (the path), log lines (the details) and metrics (the counts and timings). Because they all carry the same tags and the same trace ID, Datadog can take you from any one of them to the others.

### The workflow

```flow
🛒 | A customer clicks "Pay" | The browser calls checkout. With RUM on the page, the browser session is linked to the backend trace too.
🧵 | The tracer starts a trace | The tracing library in checkout creates the first span with a new trace ID and passes it to payments-api in the HTTP headers.
🐘 | payments-api calls postgres | Its spans (flask.request, then postgres.query) join the same trace. The query takes 1.9 seconds.
📝 | The app writes a log line | The library adds dd.trace_id, dd.span_id, dd.service, dd.env and dd.version to the log record.
📦 | The Agent ships everything | Spans to APM, log lines to Logs, with the pod's tags (service, env, version, kube_namespace, pod_name).
📈 | Datadog computes trace metrics | Hits, errors and the latency distribution for payments-api, from 100% of requests.
🔗 | Tags and IDs link them | service + env + version link metric ↔ trace ↔ log. The trace ID links one trace to its exact log lines.
```

### Make logs carry the trace ID (Python)

Turn on tracing (SSI, `ddtrace-run`, or `import ddtrace.auto`). With `ddtrace` 3.11 and later, trace IDs are injected into Python log records by default; older versions need `DD_LOGS_INJECTION=true`. Then make your log format print them. This format is from Datadog's docs:

```py
import logging
from ddtrace import tracer

FORMAT = ('%(asctime)s %(levelname)s [%(name)s] [%(filename)s:%(lineno)d] '
          '[dd.service=%(dd.service)s dd.env=%(dd.env)s dd.version=%(dd.version)s '
          'dd.trace_id=%(dd.trace_id)s dd.span_id=%(dd.span_id)s] '
          '- %(message)s')
logging.basicConfig(format=FORMAT)
log = logging.getLogger(__name__)
log.level = logging.INFO

@tracer.wrap()
def charge_card(order_id):
    log.info("charging card for order %s", order_id)
```

With `source:python` on the logs, Datadog's Python pipeline parses these fields, and the **Logs** tab of each trace shows its lines. If you parse logs with your own pipeline, map `dd.trace_id` with a **trace ID remapper** (as a string), or the link won't work.

### The three jumps you will use every day

| From | Click | You land on |
|---|---|---|
| A latency spike on a dashboard graph | The point on the graph, then the related traces option in its menu | Traces of that service in that time window |
| A trace's flame graph | The **Logs** tab | Log lines with the same trace ID |
| A log line | The trace link in the log panel | The full trace, with the slow span highlighted |

## Monitors: from a threshold to a page

> **In simple words:** A monitor checks a query again and again. When the value crosses a threshold, the monitor changes state (OK → WARN → ALERT) and sends your message to Slack, email or the pager. When the value goes back, it sends a recovery message.

### Monitor types you will use most

| Type | Alerts when… | ShopNow example |
|---|---|---|
| **Metric** | A metric crosses a threshold (or changes too much) | p95 latency of payments-api above 0.5 s |
| **APM** | Request rate, error rate or latency of a service crosses a threshold | payments-api error rate above 5% |
| **Logs** | Too many (or too few) matching logs in a time window | More than 50 `status:error` logs in 5 minutes |
| **Host / service check** | A host stops reporting, or a check reports a bad status | A node vanished; the Redis check fails |
| **Composite** | A combination of other monitors is true | Errors high **and** latency high |
| **Anomaly / forecast / outlier** | A value is unusual, will cross a line soon, or one group differs from the rest | See "Smarter signals" below |
| **SLO alert** | An SLO burns its error budget too fast | See "SLOs and burn rate alerts" below |
| **Watchdog** | Datadog's automatic detection finds an anomaly | Unexpected error spike |

### The settings that matter

| Setting | What it means | Advice |
|---|---|---|
| **Evaluation window** | How much recent data each check looks at (for example the last 5 minutes) | Longer windows mean fewer false alarms, slower alerts |
| **Aggregation** | avg, max, min or sum over the window. With `max`, one bad point alerts; with `min`, every point must be bad | `avg` for latency, `sum` for counts |
| **Alert / warning thresholds** | The lines that move the monitor to ALERT or WARN | Warn to Slack, alert to the pager |
| **Recovery thresholds** | An extra line the value must cross to recover | Stops flapping around the threshold |
| **Simple vs multi alert** | One alert for everything, or one alert per group (per `service`, per `pod_name`…) | Multi alert by `service` for shared monitors |
| **Missing data** | Treat no data as zero, last known status, NO DATA (with or without notifying), or OK | Notify on no data only where data must always exist |
| **New group delay / evaluation delay** | Ignore brand-new groups for a while (default 60 s); evaluate slightly older data | Raise the first for slow-starting apps; about 15 minutes of delay for cloud (AWS) metrics |
| **Renotify** | Repeat the notification while still broken, with an optional escalation message | Every 30–60 minutes for pages |
| **Priority** | P1 (highest) to P5 | Use the same scale as your incident severities |

### Write the message

The message is Markdown plus **variables**. Conditional blocks choose which text (and which `@`-handles) are used for each state. The latency monitor for payments-api:

```text
{{#is_alert}}
payments-api p95 latency is {{value}} s (alert threshold {{threshold}} s) in {{env.name}}.
Runbook: https://wiki.example.com/runbooks/payments-api-latency
Dashboard: https://app.datadoghq.com/dashboard/<dashboard-id>/shop-overview
@slack-shop-alerts @oncall-team-a
{{/is_alert}}

{{#is_warning}}
payments-api p95 latency is {{value}} s (warning at {{warn_threshold}} s). No page yet.
@slack-shop-alerts
{{/is_warning}}

{{#is_recovery}}
payments-api latency is back to normal. @slack-shop-alerts @oncall-team-a
{{/is_recovery}}
```

| Variable | Shows |
|---|---|
| `{{#is_alert}}…{{/is_alert}}` | Text used only when the monitor alerts |
| `{{#is_warning}}` / `{{#is_recovery}}` / `{{#is_no_data}}` | Text for warning, recovery, missing data |
| `{{#is_renotify}}` | Extra text for repeat notifications (escalation) |
| `{{value}}`, `{{threshold}}`, `{{warn_threshold}}` | The value that crossed the line, and the lines |
| `{{env.name}}`, `{{service.name}}` | The group's tag value (multi alert grouped by that tag) |
| `{{last_triggered_at}}`, `{{triggered_duration_sec}}` | When it fired, and for how long |

`@`-handles send the notification: `@slack-<channel>`, `@pagerduty-<service>`, `@teams-…`, `@webhook-<name>`, an email address, or `@oncall-<team>` for Datadog On-Call. Put a **space** before each `@`-handle. Text **outside** any conditional block is sent on every state change.

> **Tip:** Click **Test Notifications** at the bottom of the monitor editor to send a test of each state to your channels. Tests are marked `[TEST]`, so nobody panics.

> **Tip:** At scale, use **monitor notification rules** to route alerts by monitor tags (for example `team:team-a` → the team's channel), instead of typing handles into hundreds of monitors.

Try how thresholds, recovery and the message blocks work together:

```pyrun
# A metric monitor on payments-api p95 latency, one value per minute (seconds).
# avg over the last 5 minutes; warn > 0.3; alert > 0.5; alert recovery < 0.4.
WARN, ALERT, ALERT_RECOVERY = 0.3, 0.5, 0.4
p95 = [0.21, 0.22, 0.25, 0.31, 0.45, 0.62, 0.95, 1.40, 2.10, 1.90,
       0.70, 0.48, 0.46, 0.44, 0.41, 0.35, 0.30, 0.24, 0.22, 0.21]

state = "OK"
for minute in range(5, len(p95) + 1):
    window = p95[minute - 5:minute]
    value = sum(window) / len(window)
    new = state
    if value > ALERT:
        new = "ALERT"
    elif state == "ALERT" and value >= ALERT_RECOVERY:
        new = "ALERT"            # not recovered yet: must drop below 0.4
    elif value > WARN:
        new = "WARN"
    else:
        new = "OK"
    note = ""
    if new != state:
        block = {"ALERT": "{{#is_alert}} -> Slack + page @oncall-team-a",
                 "WARN": "{{#is_warning}} -> Slack only",
                 "OK": "{{#is_recovery}} -> Slack + resolve the page"}[new]
        note = f"  {state} -> {new}: send {block}"
    print(f"minute {minute:2}  avg5m={value:4.2f}s  {new:5}{note}")
    state = new
```

### How a monitor becomes a page

```flow
📈 | Data keeps arriving | Trace metrics for payments-api, from every request.
⏱️ | The monitor evaluates | Again and again it takes the last 5 minutes of p95 latency for env:prod, service:payments-api.
🚦 | It compares with the thresholds | Above 0.5 s → ALERT. Above 0.3 s → WARN. It must fall below 0.4 s to recover.
✉️ | A state change sends a notification | OK → ALERT renders the {{#is_alert}} block, with the value and links.
📟 | Handles deliver it | @slack-shop-alerts posts in Slack. @oncall-team-a creates a Page that follows team-a's escalation policy.
🙋 | Someone acknowledges | The Page stops escalating. The engineer opens the dashboard and starts digging (or declares an incident).
✅ | The value recovers | The {{#is_recovery}} block is sent. The Page resolves itself because the recovery text mentions @oncall-team-a.
```

### On-Call and incidents in Datadog

- **Datadog On-Call** is Datadog's own paging tool. **Teams** own **schedules** (who is on call when) and **escalation policies** (who is paged next if nobody answers). A **Page** is Triggered → Acknowledged → Resolved. Mention `@oncall-<team-handle>` in a monitor to page a team; the Page resolves on recovery only if the **recovery** message mentions the team too.
- **Incident Management** lets you declare an incident from a monitor alert, an event, a security signal or by hand, and tracks severity, roles, a timeline and follow-up tasks. A monitor can open one with an `@incident-…` handle.
- Already using PagerDuty? Keep it: `@pagerduty-<service>` sends the alert there instead.

> **Tip:** Datadog only delivers the page. Deciding **what** deserves a page, writing runbooks and running healthy rotations is covered in [Alerting and On-call](#/tool/sre-alerting). What to do once you are paged is in [Incident Response](#/tool/sre-incidents).

> **Note:** Planned maintenance? Schedule a **downtime** (for example scope `service:payments-api`). Downtimes silence notifications but monitors still change state, so the history stays correct.

## SLOs and burn rate alerts

> **In simple words:** An SLO in Datadog is a target like "99.9% of payment requests succeed over 30 days". Datadog tracks it, shows how much error budget is left, and can warn you when you are burning the budget too fast.

### Three SLO types

| Type | The SLI is… | Good for |
|---|---|---|
| **Metric-based** (by count) | Good events ÷ (good + bad events) | Request success, like `payments-api` hits without errors |
| **Monitor-based** (by monitor uptime) | The share of time one or more monitors were OK | Things already watched by a monitor |
| **Time slice** | The share of time slices (for example 5 minutes) where a condition held, such as p95 < 0.5 s | Latency targets, without creating a monitor |

- Time windows are rolling **7, 30 or 90 days**.
- The target must be **below 100%**. 100% means zero error budget, and burn rate math would divide by zero.
- Make the SLO stricter than any SLA you promised customers.
- The SLO side panel shows status and **error budget remaining** = 100 × (status − target) ÷ (100 − target).

### Burn rate alerts

A **burn rate** says how fast you are using the budget: 1 means "exactly used up at the end of the window", 14.4 means "used up 14.4 times too fast". A burn rate alert fires only when **both** a long window and a short window (by default 1/12 of the long one) are above the burn rate threshold: the long window proves it's real, the short one proves it's still happening. Datadog's recommended starting values for a 30-day SLO:

| Burn rate | Long window | Short window | Budget used if it keeps going for the long window |
|---|---|---|---|
| 14.4 | 1 hour | 5 minutes | 2% |
| 6 | 6 hours | 30 minutes | 5% |
| 3 | 24 hours | 2 hours | 10% |

The long window can be 1 to 48 hours, and the burn rate can't be higher than 1 ÷ (1 − target), which is 1000 for 99.9%. Page on the first two rows; send the third to a ticket or Slack. The theory behind these numbers is in [SRE Basics](#/tool/sre-basics) and [Alerting and On-call](#/tool/sre-alerting).

```pyrun
# payments-api SLO: 99.9% of requests succeed over 30 days.
target = 99.9
window_days = 30
requests_per_day = 2_000_000

budget_fraction = 1 - target / 100                 # 0.001
total = requests_per_day * window_days
print(f"Requests in 30 days : {total:,}")
print(f"Allowed failures    : {total * budget_fraction:,.0f}  (the error budget)")
print(f"Max burn rate       : {1 / budget_fraction:,.0f}\n")

# What the last hour and last 5 minutes looked like
checks = [("last 1 hour", 83_333, 1_420), ("last 5 minutes", 6_944, 150)]
for name, reqs, errors in checks:
    error_rate = errors / reqs
    burn = error_rate / budget_fraction
    days_left = window_days / burn
    print(f"{name:15} error rate {error_rate:6.2%}  burn rate {burn:5.1f}  "
          f"-> a full budget would last {days_left:4.1f} days")

long_burn = (1_420 / 83_333) / budget_fraction
short_burn = (150 / 6_944) / budget_fraction
page = long_burn >= 14.4 and short_burn >= 14.4
print("\nRule 14.4 over 1h AND 5m:", "PAGE on-call" if page else "no page")
print("1 hour at burn rate 14.4 uses", f"{14.4 * 1 / (window_days * 24):.0%}", "of the 30-day budget")
```

> **Tip:** Use **SLO status corrections** to exclude planned maintenance from an SLO. You can create one straight from a downtime that has the same tags.

## Monitors and SLOs as code with Terraform

> **In simple words:** Clicking monitors together works for ten. For hundreds, write them in Terraform: reviewed in pull requests, the same in every environment, and easy to restore if someone deletes one.

The Datadog provider needs an **API key and an application key**. Keep them out of the code: the provider reads `DD_API_KEY` and `DD_APP_KEY`, and the API address from `DD_HOST` (default `https://api.datadoghq.com`). For EU1 it is `https://api.datadoghq.eu/`; in general it is `https://api.` + your site value.

```hcl
terraform {
  required_providers {
    datadog = {
      source = "DataDog/datadog"
    }
  }
}

# api_key and app_key come from DD_API_KEY and DD_APP_KEY
provider "datadog" {
  api_url = "https://api.datadoghq.com/"
}

resource "datadog_monitor" "payments_error_rate" {
  name  = "[shop] payments-api error rate is high"
  type  = "query alert"
  query = "sum(last_5m):sum:trace.flask.request.errors{env:prod,service:payments-api}.as_count() / sum:trace.flask.request.hits{env:prod,service:payments-api}.as_count() > 0.05"

  message = <<-EOT
    {{#is_alert}}
    More than 5% of payments-api requests fail ({{value}}).
    Runbook: https://wiki.example.com/runbooks/payments-api-errors
    @slack-shop-alerts @oncall-team-a
    {{/is_alert}}
    {{#is_warning}}
    payments-api errors are rising ({{value}}). @slack-shop-alerts
    {{/is_warning}}
    {{#is_recovery}}
    payments-api error rate is back to normal. @slack-shop-alerts @oncall-team-a
    {{/is_recovery}}
  EOT

  monitor_thresholds {
    critical          = 0.05
    critical_recovery = 0.03
    warning           = 0.02
    warning_recovery  = 0.01
  }

  renotify_interval = 30
  priority          = "2"
  tags              = ["service:payments-api", "env:prod", "team:team-a", "managed-by:terraform"]
}

resource "datadog_service_level_objective" "payments_success" {
  name        = "payments-api: 99.9% of requests succeed"
  type        = "metric"
  description = "Good events are requests without errors. Owner: team-a."

  sli_specification {
    count {
      good_events_formula = "query1 - query2"
      bad_events_formula  = "query2"

      queries {
        metric_query {
          name  = "query1"
          query = "sum:trace.flask.request.hits{env:prod,service:payments-api}.as_count()"
        }
      }
      queries {
        metric_query {
          name  = "query2"
          query = "sum:trace.flask.request.errors{env:prod,service:payments-api}.as_count()"
        }
      }
    }
  }

  thresholds {
    timeframe = "30d"
    target    = 99.9
    warning   = 99.95
  }

  tags = ["service:payments-api", "env:prod", "team:team-a"]
}
```

```bash
export DD_API_KEY=<your-api-key>
export DD_APP_KEY=<your-application-key>
terraform init
terraform plan      # also asks Datadog to validate each monitor query
terraform apply
```

What to notice:

- `type = "query alert"` is the API name for metric monitors (the provider also accepts `"metric alert"`). Logs monitors are `"log alert"`, SLO alerts `"slo alert"`.
- The number at the end of `query` (`> 0.05`) must match `critical` in `monitor_thresholds`.
- The query syntax is the **API** syntax, not always what the UI editor shows. A trick: build the monitor in the UI, then copy its query from the monitor's JSON.
- If someone edits a Terraform-managed monitor in the UI, the next `terraform plan` shows the drift and `apply` puts it back. Tag such monitors `managed-by:terraform` so people know.

> **Tip:** The same provider manages dashboards (`datadog_dashboard`, `datadog_dashboard_json`), synthetic tests, log indexes and pipelines, and integrations like AWS. New to Terraform? Start with the [Terraform guide](#/tool/terraform).

## Smarter signals: Watchdog, anomalies, RUM and Synthetics

> **In simple words:** Fixed thresholds miss problems that look normal at other times of day. Datadog can learn what is normal, predict where a metric is going, watch real users' browsers, and test your site from outside like a robot customer.

### Watchdog, anomaly, forecast and outlier

| Feature | What it does | Example |
|---|---|---|
| **Watchdog** | Built in, no setup. Learns a baseline for your services and infrastructure and flags anomalies. Also finds likely root causes, user impact and faulty deployments | "payments-api errors jumped after version 1.4.2" |
| **Anomaly monitor** | Alerts when a metric leaves its expected band, taking trends and time-of-day / day-of-week patterns into account | Orders unusually **low** on a Tuesday afternoon |
| **Forecast monitor** | Predicts where a metric is heading and alerts before it crosses a line (linear or seasonal algorithm) | "Postgres disk will be full within a week" |
| **Outlier monitor** | Alerts when one member of a group behaves differently from the others | One `payments-api` pod is 5× slower than its siblings |

> **Note:** Anomaly detection learns from history, so it works poorly on brand-new metrics. Set its trigger and recovery windows to the same value (Datadog's advice), and keep a plain threshold monitor for the hard limits.

### RUM and Synthetics

- **Real User Monitoring (RUM)** runs a small SDK in your web or mobile app (with a **client token**, not an API key). It shows real users' page loads, errors and clicks, can record **Session Replay**, and links a click to the backend trace.
- **Synthetic Monitoring** runs tests on a schedule from locations around the world: **API tests** (HTTP, SSL, DNS, gRPC and more), **browser tests** that click through a user journey, and mobile app tests. **Private locations** test internal sites from inside your network.

For ShopNow: a browser test that adds an item to the cart and checks out every 5 minutes catches "the Pay button is broken" even at 4 a.m., when there are no real users to complain.

## Keep the bill under control

> **In simple words:** Datadog charges for what you send and keep: hosts, containers, APM hosts and spans, custom metrics, and log volume. Most surprise bills come from a few habits, and each one has a fix.

> **Cost:** This section explains **what is counted**, not prices. Prices and allotments depend on your plan and contract (some contracts even use a different custom-metric model). Check your contract and the **Plan & Usage** page.

| What you pay for | How it is counted (simplified) | How to keep it down |
|---|---|---|
| **Infrastructure hosts** | Counted every hour. The monthly number is the highest hour after dropping the top 1% of hours. A Kubernetes node is a host | Run **one Agent per node**. An Agent inside every container makes each container count as a host |
| **Containers** | Each host includes some containers; extra ones are billed by the hour | Exclude containers you don't need to watch (container discovery settings) |
| **APM** | APM hosts, plus GB of **ingested** spans and the number of **indexed** spans, beyond what each host includes | Tune ingestion sampling for very busy endpoints; add custom retention filters only when you need them |
| **Custom metrics** | Unique metric name + tag value combinations, averaged per hour over the month. Histograms and distributions count 5 per combination (distributions with percentiles: 10) | No unbounded tags. Use **Metrics without Limits** to keep only the tags people query. Delete unused metrics |
| **Logs** | Volume ingested, and log events **indexed** (each index's retention affects the price) | Exclusion filters, short retention for noisy indexes, Flex Logs or archives for long-term, log-based metrics for trends |
| **Other products** | RUM sessions, synthetic test runs, Incident Management seats… | Sample RUM sessions, run synthetic tests only as often as needed |

Habits that save money:

1. Put the **estimated usage** metrics on a dashboard and add monitors on them. For example, `datadog.estimated_usage.apm.indexed_spans` shows indexed span usage. Then a runaway tag or a log storm pages you, not the finance team.
2. Every month, check the **Metrics Summary** and the Usage page for the metrics and log sources that grew most. In code review: no IDs in metric tags, `info` logs in production, health-check logs excluded.
3. Prometheus or OpenMetrics metrics scraped by the Agent are **custom metrics** too. Scrape only the series you use.

## Datadog vs Prometheus + Grafana

> **In simple words:** Datadog is a ready-made service you pay for by usage. Prometheus + Grafana is free software you run yourself. Both work well; the choice is about money, people and control.

```compare
Datadog | Prometheus + Grafana
SaaS: Datadog stores the data and runs the UI and alerting | You run Prometheus, Grafana and Alertmanager (plus Loki or Tempo for logs and traces)
The Agent pushes data out over HTTPS | Prometheus pulls (scrapes) /metrics endpoints
Metrics, traces, logs, RUM and synthetics in one product, linked by tags | Separate tools that you connect yourself in Grafana
Usage-based bill: hosts, custom metrics, spans, logs | Free software: you pay for servers, storage and engineers' time
Fast start: install the Agent, switch on integrations | More setup work, full control, no vendor lock-in
Datadog query syntax and log search syntax | PromQL, plus LogQL / TraceQL for Loki and Tempo
Data lives in the Datadog site you chose | Data stays in your own cluster or cloud account
```

| Situation | Often a good fit |
|---|---|
| Small team, many services, no time to run a monitoring platform | Datadog |
| Strict data residency, air-gapped networks, or a tight budget with platform engineers available | Prometheus + Grafana ([guide](#/tool/prometheus-grafana), [EKS stack](#/tool/eks-monitoring-stack)) |
| You want vendor-neutral instrumentation | OpenTelemetry in your code; Datadog can receive OpenTelemetry (OTLP) data, and so can open-source backends |
| Comparing commercial platforms | Read [Dynatrace](#/tool/dynatrace) and test both with one real service |

> **Note:** Many teams mix them: Prometheus inside the cluster for cheap, high-detail metrics, and Datadog for APM, logs and paging. The Datadog Agent can also scrape Prometheus endpoints, but remember those series count as custom metrics.

## Troubleshooting

> **In simple words:** Most Datadog problems are a wrong site or key, a missing tag, or a feature that is still switched off. Start with `agent status`.

| Symptom | Likely cause | Fix |
|---|---|---|
| Agent runs, nothing in Datadog | Wrong `site`, invalid API key, or outbound HTTPS blocked | Read `agent status` for API key or connection errors. Fix `site` / key; allow outbound HTTPS or set the `proxy` option |
| Host shows up, but no logs | Log collection is off by default | Hosts: `logs_enabled: true`. Kubernetes: `features.logCollection.enabled: true` (+ `containerCollectAll` or per-pod config) |
| No traces after enabling SSI | Pods not restarted, app runs in the Agent's namespace, or custom tracing code disabled SSI | `kubectl rollout restart`; check `initContainers` for `datadog-init-apm-inject`; check the APM section of `agent status` |
| Traces and logs are not linked | Log format lacks `dd.trace_id`, or a custom pipeline didn't remap it | Use the log format above; old `ddtrace` needs `DD_LOGS_INJECTION=true`; add a trace ID remapper |
| Monitor flaps OK ↔ ALERT | Threshold sits on normal noise | Add recovery thresholds, use a longer window or `avg` |
| No notification arrived | Handle typo, no space before `@`, integration channel missing, or a downtime is active | Use **Test Notifications**; check Manage Downtimes |
| Monitor alerts on AWS metrics at random | Cloud metrics arrive late | Set an evaluation delay of about 900 seconds |
| Custom metric usage jumped | A new tag with many values | Metrics Summary → sort by volume; drop or allowlist tags |

## Lab: ShopNow on Datadog

> **In simple words:** Practice time: put two small Python services on a test cluster, send everything to Datadog, break one on purpose and follow the alert to the cause.

You need a Datadog trial account and a Kubernetes test cluster (a local kind cluster or the cloud lab machine in the [Practice lab](#/lab)).

1. Note your **site**. Create an API key named `shop-lab-k8s` and, for Terraform, an application key with only the monitor and SLO scopes it needs.
2. Write two tiny Flask apps, `checkout` (calls `payments-api` over HTTP) and `payments-api` (runs one SQL query on a Postgres pod). Deploy them in namespace `shop` with the `tags.datadoghq.com/*` labels, `env: lab`, `version: 1.0.0`.
3. Install the Datadog Operator in namespace `datadog` and apply the `DatadogAgent` from this guide (change `site`, `clusterName: shop-lab`). Check that the Agent pods run and appear on the Containers page.
4. Restart the shop Deployments. Check the init containers, then send traffic with a loop such as `while true; do curl -s http://localhost:8080/pay; sleep 0.2; done` (port-forward to `checkout` first).
5. In APM, open one trace. Find the `postgres.query` span. Open its **Logs** tab: are your log lines there? If not, fix the log format with `dd.trace_id`.
6. Send `shop.orders.placed` with DogStatsD, tagged by `payment_method`. Use the custom-metrics calculator above to predict the count, and compare with the Metrics Summary after an hour.
7. Build the ShopNow dashboard: requests, errors and p95 latency for both services, with `$env` and `$service` template variables.
8. Create the p95 latency monitor for `payments-api` in the UI (warn 0.3 s, alert 0.5 s, alert recovery 0.4 s) with the message from this guide. Use **Test Notifications**.
9. Break it: add a 2-second `pg_sleep` to the payments query. Wait for the alert. Go from the dashboard spike → trace → log line and find the slow span. Remove the sleep and watch the monitor recover.
10. Write the error-rate monitor and the SLO in Terraform, `plan` and `apply`. Change the monitor's threshold in the UI, run `plan` again and look at the drift.
11. Add an exclusion filter for `GET /healthz` logs, and schedule a 1-hour downtime for `env:lab`.
12. Clean up: `terraform destroy`, `kubectl delete datadogagent datadog -n datadog`, `helm uninstall datadog-operator -n datadog`, delete the cluster, and **revoke the lab API and application keys**.

### Cheat sheet

| Task | Command or setting |
|---|---|
| Install on Linux | `DD_API_KEY=<key> DD_SITE="datadoghq.com" bash -c "$(curl -L https://install.datadoghq.com/scripts/install_script_agent7.sh)"` |
| Agent config (Linux) | `/etc/datadog-agent/datadog.yaml`, integrations in `/etc/datadog-agent/conf.d/<name>.d/conf.yaml` |
| Agent status | `sudo datadog-agent status`, or `kubectl exec -it <agent-pod> -n datadog -- agent status` |
| Helm repo | `helm repo add datadog https://helm.datadoghq.com` |
| Install the Operator | `helm install datadog-operator datadog/datadog-operator -n datadog --create-namespace` |
| API key Secret | `kubectl create secret generic datadog-secret --from-literal api-key=<key> -n datadog` |
| Agent object | `apiVersion: datadoghq.com/v2alpha1`, `kind: DatadogAgent` |
| Install with Helm instead | `helm install datadog-agent -f datadog-values.yaml datadog/datadog -n datadog` |
| Unified service tagging labels | `tags.datadoghq.com/env`, `tags.datadoghq.com/service`, `tags.datadoghq.com/version` |
| Tracer env vars | `DD_ENV`, `DD_SERVICE`, `DD_VERSION`, `DD_AGENT_HOST` |
| Python tracing by hand | `pip install ddtrace` then `ddtrace-run python app.py` |
| SSI on Kubernetes | `features.apm.instrumentation.enabled: true` (+ `enabledNamespaces`) |
| Logs on Kubernetes | `features.logCollection.enabled: true`, `containerCollectAll: true` |
| Metric query | `avg:system.cpu.user{env:prod} by {host}` |
| Latency percentile | `p95:trace.flask.request{env:prod,service:payments-api}` |
| Log search | `service:payments-api status:error @http.status_code:[500 TO 599]` |
| Monitor message blocks | `{{#is_alert}}…{{/is_alert}}`, `{{#is_warning}}`, `{{#is_recovery}}`, `{{#is_renotify}}` |
| Notify | `@slack-<channel>`, `@pagerduty-<service>`, `@oncall-<team>`, `@user@example.com` |
| Terraform keys | `DD_API_KEY`, `DD_APP_KEY`, API URL in `DD_HOST` / `api_url` |
| 30-day burn rate alerts | 14.4 (1 h / 5 min), 6 (6 h / 30 min), 3 (24 h / 2 h) |
