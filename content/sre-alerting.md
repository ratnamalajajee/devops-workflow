# Alerting and On-call

An alert should wake a person up only when users are being hurt and a human must act now. This guide shows how to get there: good and bad alerts, alert fatigue, pages versus tickets, alerts on **SLO burn rate** (with complete Prometheus rules), routing with Alertmanager, runbooks, and how to run an on-call rotation that people can live with.

> **Note:** Read [SRE Basics](#/tool/sre-basics) first: this guide uses SLIs, SLOs and error budgets everywhere. The examples use **ShopNow**, a made-up online shop: its `checkout` service has the SLO **99.9% of requests succeed over 30 days**, so the error budget is **0.1%** of requests.

> **Tip:** Want to try the rules for real? The Docker Compose lab in the [Prometheus and Grafana guide](#/tool/prometheus-grafana) runs Prometheus and Alertmanager on your laptop. The final lab of this guide builds on it. No Docker? Use the cloud lab machine in the [Practice lab](#/lab).

## Start here: alerting and on-call in simple words

> **In simple words:** Monitoring watches the system all the time. An **alert** is monitoring saying "a human must look at this". The best alerts watch how fast the **error budget** is being used: if checkout fails so much that the month's budget will be gone in a day or two, someone is **paged** (phoned), opens the **runbook**, fixes it, and the alert goes away by itself.

### Watch how it works

```svg Watch it work: checkout errors rise, the burn rate crosses 14.4x in both the 1-hour and the 5-minute window, Alertmanager groups and routes the alert, the on-call engineer is paged, opens the runbook and rolls back, and the alert resolves. The animation loops.
<svg viewBox="0 0 600 398" role="img" data-anim="sre-alerting" data-dur="43.52" data-starts="0 4.59 9.52 14.45 19.38 24.14 28.9 33.66 38.59" aria-label="Animated SLO burn-rate alert for the checkout service of the shop app, with an SLO of 99.9 percent, so the error budget is 0.1 percent of requests. Something breaks: a bad config change makes 5 percent of checkout requests fail with a server error. Prometheus scrapes the metrics. Detect: recording rules turn the error ratio of each window into a burn rate. In the 5-minute window, 5 percent divided by the 0.1 percent budget is a burn rate of 50. The 1-hour window is only at about 4 so far, so nothing pages yet. After about 17 minutes the 1-hour window also passes 14.4, and because both windows are above 14.4 the page alert fires with severity page. Route: Alertmanager groups the alerts for the checkout service into one notification, routes severity page to the paging tool, and sends a copy to the team chat channel. The paging tool calls and pushes the on-call engineer, who acknowledges the page. Respond: the alert has a runbook link; the engineer opens the runbook, checks recent changes and follows the rollback steps. The bad config is rolled back and errors drop back to the normal 0.05 percent. Resolve: within minutes the 5-minute window falls under 14.4, while the 1-hour window is still high. Because the alert needs both windows to be high, it stops firing, and Alertmanager sends a resolved notification to the paging tool and the engineer.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<polyline points="82,54 247,54" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="247,54 407,54" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="247,124 407,124" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="407,54 538,54" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="407,124 538,124" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="538,89 538,204" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<polyline points="470,204 247,204" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="247,204 82,204" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="470,204 470,280 247,280" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="82,204 82,280" fill="none" stroke-linejoin="round" stroke="#64748b" stroke-width="1.8" stroke-dasharray="4 3" stroke-opacity=".7"/>
<polyline points="82,204 82,54" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<g><rect x="8" y="20" width="148" height="68" rx="12" fill="#e11d48" fill-opacity=".18" stroke="#e11d48" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0" keyTimes="0;0.1055;0.6641;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="12" y="24" width="140" height="60" rx="9" class="dg-box" stroke="#e11d48" stroke-width="2.2"/><text x="82" y="50.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">shop app</text><text x="82" y="66" text-anchor="middle" font-size="11" class="dg-muted">checkout · SLO 99.9%</text><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.6641" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="12" y="24" width="140" height="60" rx="9" fill="#e11d48"/><text x="82" y="58.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">checkout: 5% errors</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.6641" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="12" y="24" width="140" height="60" rx="9" fill="#16a34a"/><text x="82" y="58.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">checkout: OK again</text></g></g>
<g><rect x="168" y="20" width="158" height="134" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0" keyTimes="0;0.2188;0.7734;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="172" y="24" width="150" height="126" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="247" y="68.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Prometheus</text><text x="247" y="84" text-anchor="middle" font-size="11" class="dg-muted">recording rules:</text><text x="247" y="99" text-anchor="middle" font-size="11" class="dg-muted">burn rate =</text><text x="247" y="114" text-anchor="middle" font-size="11" class="dg-muted">error ratio ÷ 0.1%</text></g>
<g><rect x="348" y="24" width="118" height="60" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.1055;0.332;0.7734;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="352" y="28" width="110" height="52" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="407" y="50.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">5m window</text><text x="407" y="66" text-anchor="middle" font-size="11" class="dg-muted">burn rate</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1055;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="352" y="28" width="110" height="52" rx="9" fill="#e11d48"/><text x="407" y="58.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">5m: 50x</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="352" y="28" width="110" height="52" rx="9" fill="#16a34a"/><text x="407" y="58.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">5m: 0.5x</text></g></g>
<g><rect x="348" y="94" width="118" height="60" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.1055;0.332;0.7734;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="352" y="98" width="110" height="52" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="407" y="120.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">1h window</text><text x="407" y="136" text-anchor="middle" font-size="11" class="dg-muted">burn rate</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1055;0.2188" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="352" y="98" width="110" height="52" rx="9" fill="#d97706"/><text x="407" y="128.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">1h: 4x</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.2188" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="352" y="98" width="110" height="52" rx="9" fill="#e11d48"/><text x="407" y="128.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">1h: &gt; 14.4x</text></g></g>
<g><rect x="484" y="24" width="108" height="130" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.2188;0.4453;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="488" y="28" width="100" height="122" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="538" y="70.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Alert rule</text><text x="538" y="86" text-anchor="middle" font-size="11" class="dg-muted">both windows</text><text x="538" y="101" text-anchor="middle" font-size="11" class="dg-muted">&gt; 14.4x</text><text x="538" y="116" text-anchor="middle" font-size="11" class="dg-muted">severity=page</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2188;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="488" y="28" width="100" height="122" rx="9" fill="#e11d48"/><text x="538" y="93.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">FIRING: page</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="488" y="28" width="100" height="122" rx="9" fill="#16a34a"/><text x="538" y="93.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">resolved</text></g></g>
<g><rect x="8" y="172" width="148" height="64" rx="25" fill="#0891b2" fill-opacity=".18" stroke="#0891b2" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.4453;0.7734;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="12" y="176" width="140" height="56" rx="22" class="dg-box" stroke="#0891b2" stroke-width="2.2"/><text x="82" y="200.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">On-call</text><text x="82" y="216" text-anchor="middle" font-size="11" class="dg-muted">primary engineer</text></g>
<g><rect x="168" y="172" width="158" height="64" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.4453;0.5547;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="172" y="176" width="150" height="56" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="247" y="200.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Paging tool</text><text x="247" y="216" text-anchor="middle" font-size="11" class="dg-muted">phone · SMS · push</text></g>
<g><rect x="348" y="172" width="244" height="64" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.332;0.5547;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="352" y="176" width="236" height="56" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="470" y="200.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Alertmanager</text><text x="470" y="216" text-anchor="middle" font-size="11" class="dg-muted">group by service · route by severity</text></g>
<g><rect x="8" y="250" width="148" height="60" rx="12" fill="#0891b2" fill-opacity=".18" stroke="#0891b2" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5547;0.6641" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="12" y="254" width="140" height="52" rx="9" class="dg-box" stroke="#0891b2" stroke-width="2.2"/><text x="82" y="276.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Runbook</text><text x="82" y="292" text-anchor="middle" font-size="11" class="dg-muted">checkout errors</text></g>
<g><rect x="168" y="250" width="158" height="60" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.332;0.4453" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="172" y="254" width="150" height="52" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="247" y="276.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Team chat</text><text x="247" y="292" text-anchor="middle" font-size="11" class="dg-muted">#shop-alerts copy</text></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0063;0.0907" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M82,54 L247,54" keyPoints="0;0;1;1" keyTimes="0;0.0063;0.0907;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1123;0.1576" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M247,54 L407,54" keyPoints="0;0;1;1" keyTimes="0;0.1123;0.1576;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1621;0.2052" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M247,124 L407,124" keyPoints="0;0;1;1" keyTimes="0;0.1621;0.2052;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2255;0.2709" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M407,54 L538,54" keyPoints="0;0;1;1" keyTimes="0;0.2255;0.2709;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2255;0.2709" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M407,124 L538,124" keyPoints="0;0;1;1" keyTimes="0;0.2255;0.2709;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3388;0.383" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M538,89 L538,204" keyPoints="0;0;1;1" keyTimes="0;0.3388;0.383;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3887;0.4317" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M470,204 L470,280 L247,280" keyPoints="0;0;1;1" keyTimes="0;0.3887;0.4317;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4519;0.5394" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M470,204 L247,204 L82,204" keyPoints="0;0;1;1" keyTimes="0;0.4519;0.5394;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5613;0.6006" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M82,204 L82,280" keyPoints="0;0;1;1" keyTimes="0;0.5613;0.6006;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6094;0.6509" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M82,280 L82,204" keyPoints="0;0;1;1" keyTimes="0;0.6094;0.6509;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#64748b" stroke="#fff" stroke-width="1.6"/><path d="M-5,-2 H5 M-5,2 H3" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6706;0.7581" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M82,204 L82,54" keyPoints="0;0;1;1" keyTimes="0;0.6706;0.7581;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.778;0.8187" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M82,54 L247,54" keyPoints="0;0;1;1" keyTimes="0;0.778;0.8187;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8244;0.8697" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M247,54 L407,54" keyPoints="0;0;1;1" keyTimes="0;0.8244;0.8697;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8912;0.9298" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M538,89 L538,204" keyPoints="0;0;1;1" keyTimes="0;0.8912;0.9298;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9343;0.9887" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M470,204 L247,204 L82,204" keyPoints="0;0;1;1" keyTimes="0;0.9343;0.9887;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,322.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="326">metrics</text><g transform="translate(93.4,322.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="104.8" y="326">check</text><g transform="translate(155.2,322.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="166.6" y="326">alert</text><g transform="translate(218.6,322.5) scale(.8)"><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g><text x="231.6" y="326">notify</text><g transform="translate(288.4,322.5) scale(.8)"><g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#64748b" stroke="#fff" stroke-width="1.6"/><path d="M-5,-2 H5 M-5,2 H3" stroke="#fff" stroke-width="1.4"/></g></g><text x="300.6" y="326">runbook</text><g transform="translate(362.2,322.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="373.6" y="326">action</text><g transform="translate(429.6,322.5) scale(.8)"><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g><text x="441" y="326">resolved</text></g>
<rect x="12" y="338" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="338" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="43.52s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1055" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#e11d48"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="361" font-size="14" font-weight="800" fill="#e11d48">Checkout starts failing</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Something breaks · 1/9</text><text x="60" y="382" font-size="12.5" class="dg-text">A bad config change: 5% of checkout requests now fail with a 500 error.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1055;0.2188" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#d97706"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="361" font-size="14" font-weight="800" fill="#d97706">Prometheus turns errors into burn rates</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Detect · 2/9</text><text x="60" y="382" font-size="12.5" class="dg-text">5m window: 5% ÷ 0.1% budget = 50x. The 1h window is only at 4x so far.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2188;0.332" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#d97706"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="361" font-size="14" font-weight="800" fill="#d97706">Both windows pass 14.4x: page</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Detect · 3/9</text><text x="60" y="382" font-size="12.5" class="dg-text">After about 17 minutes the 1h window passes 14.4x too. The page alert fires.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.332;0.4453" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#7c3aed"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="361" font-size="14" font-weight="800" fill="#7c3aed">Alertmanager groups and routes</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Route · 4/9</text><text x="60" y="382" font-size="12.5" class="dg-text">One message per service. severity=page goes to the pager, a copy to chat.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4453;0.5547" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#7c3aed"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="361" font-size="14" font-weight="800" fill="#7c3aed">The on-call engineer is paged</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Route · 5/9</text><text x="60" y="382" font-size="12.5" class="dg-text">Phone and push: &quot;checkout is burning its error budget 50x&quot;. They ack it.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5547;0.6641" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#0891b2"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="361" font-size="14" font-weight="800" fill="#0891b2">Open the runbook</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Respond · 6/9</text><text x="60" y="382" font-size="12.5" class="dg-text">The alert links to the runbook: check recent changes first, then roll back.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6641;0.7734" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#0891b2"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="361" font-size="14" font-weight="800" fill="#0891b2">Mitigate first: roll back</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Respond · 7/9</text><text x="60" y="382" font-size="12.5" class="dg-text">The bad config is rolled back. Errors drop to the normal 0.05%.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7734;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#16a34a"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="361" font-size="14" font-weight="800" fill="#16a34a">The short window clears fast</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Resolve · 8/9</text><text x="60" y="382" font-size="12.5" class="dg-text">The 5m window drops under 14.4x in minutes. The 1h window is still high.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8867" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#16a34a"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="361" font-size="14" font-weight="800" fill="#16a34a">The alert resolves</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Resolve · 9/9</text><text x="60" y="382" font-size="12.5" class="dg-text">Both windows must be high to page, so it stops. Alertmanager sends RESOLVED.</text></g>
</svg>
```

```steps
#e11d48 | Something breaks | Checkout starts failing | A bad config change: 5% of checkout requests now fail with a 500 error.
#d97706 | Detect | Prometheus turns errors into burn rates | 5m window: 5% ÷ 0.1% budget = 50x. The 1h window is only at 4x so far.
#d97706 | Detect | Both windows pass 14.4x: page | After about 17 minutes the 1h window passes 14.4x too. The page alert fires.
#7c3aed | Route | Alertmanager groups and routes | One message per service. severity=page goes to the pager, a copy to chat.
#7c3aed | Route | The on-call engineer is paged | Phone and push: "checkout is burning its error budget 50x". They ack it.
#0891b2 | Respond | Open the runbook | The alert links to the runbook: check recent changes first, then roll back.
#0891b2 | Respond | Mitigate first: roll back | The bad config is rolled back. Errors drop to the normal 0.05%.
#16a34a | Resolve | The short window clears fast | The 5m window drops under 14.4x in minutes. The 1h window is still high.
#16a34a | Resolve | The alert resolves | Both windows must be high to page, so it stops. Alertmanager sends RESOLVED.
```

### The problem good alerting solves

Most teams start with alerts like "CPU above 80%", "pod restarted" and "one error in the log". Soon there are 50 alerts a day. Most of them need no action, so people stop reading them. Then one night a real problem arrives, and it looks exactly like the 49 false ones. Nobody reacts until customers complain on social media.

Good alerting fixes both sides:

- **Fewer alerts**: only things that hurt users, and only when a human must act.
- **Faster, calmer response**: each alert reaches the right person, says what's wrong, and links to the steps to fix it.

### A real-life comparison

Think of a **smoke alarm**. A good one stays quiet when you make toast and screams when the kitchen is on fire. A bad one goes off every morning, so you take the battery out, and now it can't warn you about a real fire.

The **burn-rate alert** is the smart smoke alarm: it doesn't react to one burnt toast (a few errors), only to smoke that keeps growing (errors that eat the budget fast). The **runbook** is the fire escape plan on the wall. The **on-call rotation** is the list of who holds the fire extinguisher this week.

### How it works

```flow
📈 | Metrics | The app counts its requests and errors; Prometheus scrapes them every 15–30 seconds
🔥 | Burn rate | Recording rules turn the error ratio into "how fast are we spending the budget?"
🚨 | Alert rule | Fires when the budget burns fast in a long AND a short window
📬 | Alertmanager | Groups related alerts, routes them by labels, honors silences
📟 | Paging tool | Calls, texts or pushes the on-call engineer, escalates if nobody answers
📖 | Runbook | The engineer follows the steps, mitigates, and the alert resolves
↻ After the incident, the team reviews the alert: was it useful? Fix or delete it
```

### Key words

| Word | Simple meaning |
|---|---|
| **Alert** | A rule that says "a person should know about this". It can be *pending* (waiting), *firing* or *resolved* |
| **Page** | An urgent alert that interrupts a person right now: phone call, SMS or app push, day or night |
| **Ticket** | A non-urgent alert that goes into a work queue for working hours |
| **Symptom** | What users feel: errors, slowness. Good to alert on |
| **Cause** | Why it happens inside: high CPU, a full disk. Useful for finding the problem, usually bad for paging |
| **Burn rate** | How fast the error budget is used. 1 = exactly on budget; 10 = ten times too fast |
| **Multiwindow, multi-burn-rate alert** | An SLO alert that checks several speeds, each in a long and a short time window |
| **Alertmanager** | The Prometheus component that groups, routes, silences and sends alerts |
| **Silence** | A rule that mutes matching alerts for a while, for example during planned work |
| **Inhibition** | "If alert A fires, don't send alert B": hides follow-up noise |
| **Runbook** | A short how-to for one alert: what it means, what to check, how to fix it |
| **On-call** | Being the person who answers pages during a shift |
| **Acknowledge (ack)** | Pressing "I'm on it" so the paging tool stops escalating |
| **Escalation** | Paging the next person when the first one doesn't answer or needs help |

### Check yourself

1. Why is "CPU above 80%" usually a bad page?
2. What does a burn rate of 10 mean for a 30-day budget?
3. Why does the burn-rate alert check a short window as well as a long one?

> **Tip:** Answers: 1) Users may not feel it at all, and there is often nothing urgent to do, so it trains people to ignore pages. 2) The budget is spent 10 times too fast: the whole 30-day budget would be gone in 3 days. 3) So that the alert stops (resolves) a few minutes after the problem is fixed, instead of firing for another hour.

## What makes a good alert

> **In simple words:** A page is a cost: it interrupts someone, maybe at 3 a.m. So every page must be **urgent**, **actionable**, about something **users feel**, and **real**. If an alert fails one of these tests, make it a ticket, a dashboard, or delete it.

### Five tests for every alert

| Test | Question | If the answer is no |
|---|---|---|
| **Urgent** | Must someone act now, or can it wait until morning? | Make it a ticket |
| **Actionable** | Is there something a human can do about it? | Delete it, or automate the fix |
| **User-visible** | Are users hurt now, or will they be soon? | Show it on a dashboard instead |
| **Real** | When it fires, is it almost always a real problem? | Change the rule until it is |
| **Needs a brain** | Does it need human thinking, or would the same steps fix it every time? | Automate the steps |

These come from the Google SRE book's chapter on monitoring, which asks of every page: does it detect something urgent, actionable and user-visible that nothing else catches? Could I ever ignore it, knowing it's harmless? Could the response be automated?

### Symptoms, not causes

```compare
Cause-based alert (avoid paging) | Symptom-based alert (page on these)
CPU above 90% on a node | Checkout is burning its error budget fast
A pod restarted | 5% of checkout requests fail
1 of 6 replicas is down | p99 latency SLO is burning fast
Database replication lag is 5 seconds | New orders are not showing in order history (freshness)
Many alerts for one problem | One alert per user-facing problem
```

A symptom alert catches **every** cause, including causes you never thought of. Ten cause alerts still miss the eleventh cause. Keep cause metrics on dashboards: they help you find *why* after the symptom alert tells you *that*.

### When a cause alert is OK

Some causes will certainly hurt users soon, and only a human can prevent it. These deserve an alert, often a ticket rather than a page:

| Cause | Why alert | Example rule |
|---|---|---|
| The disk will be full in a few hours | Once it's full, the service stops | `predict_linear(node_filesystem_avail_bytes{fstype!~"tmpfs\|overlay"}[6h], 4 * 3600) < 0` |
| A TLS certificate expires soon | When it expires, every user sees an error page | `probe_ssl_earliest_cert_expiry - time() < 14 * 86400` (from the blackbox exporter) |
| The monitoring itself is broken | Without it, no other alert can fire | An always-firing "Watchdog" alert watched by an outside service (see the paging tools step) |

> **Tip:** Every alert must have an **owner** (a team label), a **severity** label (`page` or `ticket`) and a **`runbook_url`** annotation. An alert without an owner pages nobody useful. An alert without a runbook makes a tired person guess at 3 a.m.

## Alert fatigue: when alerts stop working

> **In simple words:** When people get too many alerts, and most of them are false or useless, they stop paying attention. That's alert fatigue. The cure is not "try harder": it's fewer, better alerts, and a regular habit of deleting bad ones.

### Signs your team has alert fatigue

- People say "oh, that one always fires, ignore it".
- Alerts are acknowledged within seconds, then nobody does anything.
- A chat channel has hundreds of alert messages a day, and nobody reads it.
- Real incidents are found by customers or support first, not by alerts.
- On-call people are tired, and nobody wants the next shift.

### Where the noise comes from

| Cause of noise | Fix |
|---|---|
| Alerts on causes (CPU, memory, restarts) | Alert on symptoms (SLO burn rate); move causes to dashboards |
| Thresholds that are too tight ("any error") | Alert on error *ratios* and burn rates, not single events |
| Short spikes that fix themselves | Use longer windows, or `for:` (the condition must stay true for a while) |
| 50 alerts for one outage | Group alerts in Alertmanager; use inhibition |
| Alerts for things nobody owns | Every alert needs a team label and a route, or it gets deleted |
| Copy-pasted alerts for every environment | Page for production only; dev and test go to chat or tickets |

### A weekly alert review

Once a week (30 minutes), the on-call engineer and one teammate look at every page of the past week:

1. Was it real? Did users feel it?
2. Did someone have to act? Was the runbook useful?
3. For each useless alert: **delete it**, make it a ticket, change the threshold, or automate the fix. Assign the change to a person.

Track two numbers week by week: **pages per on-call shift** and **the share of pages that were actionable**. The healthy on-call step below has a script that counts them.

## Pages, tickets and dashboards

> **In simple words:** Not everything is an emergency. Use three levels: **page** a person when users are hurt now, open a **ticket** when a human must act but it can wait for working hours, and keep everything else on a **dashboard** where nobody is disturbed.

| Level | Use it when | How it reaches people | Expected response | ShopNow example |
|---|---|---|---|---|
| **Page** | Users are hurt now or very soon, and a human must act | Phone call, SMS, app push, at any hour | Minutes | Checkout burns its error budget 14.4 times too fast |
| **Ticket** | A human must act, but it can wait | A ticket in the team queue, a chat message | Hours to a few days, in working hours | Checkout has burned budget slightly too fast for 3 days; a certificate expires in 14 days |
| **Dashboard / log** | Good to know when investigating | Nobody is notified | When someone looks | CPU per node, pod restarts, queue length |

The Google SRE book gives typical response times for pages: about **5 minutes** for user-facing or very time-critical services, and **30 minutes** for less time-sensitive systems.

In Prometheus, the level is just a label on the alert, for example `severity: page` or `severity: ticket`. Alertmanager then routes on that label. Many ready-made rule sets use `critical` and `warning` instead; that's fine, as long as your team agrees which one wakes people up.

> **Warning:** A "warning" level that goes to a busy chat channel is where alerts go to die. If nobody is responsible for reading it, it's not a level, it's a trash can. Either give it an owner and a ticket, or delete it.

## From threshold alerts to burn-rate alerts

> **In simple words:** "Alert if errors are above 1%" sounds fine, but it pages for short blips that hardly touch the budget, and misses slow leaks that eat it over days. A **burn rate** alert asks a better question: "At this speed, how soon will the error budget be gone?"

### Four ways to judge an alert

The SRE workbook compares alerting methods with four measures:

| Measure | Question | Good means |
|---|---|---|
| **Precision** | Of all the times it fired, how many were real problems? | Few false alarms |
| **Recall** | Of all the real problems, how many did it catch? | Few missed problems |
| **Detection time** | How long until it fires? | Fast for big problems |
| **Reset time** | How long does it keep firing after the problem is fixed? | Short |

A simple threshold, like "error ratio above 0.1% for 10 minutes", has good recall and detection time, but terrible precision: a 10-minute blip uses only a tiny piece of the 30-day budget, yet it pages someone. A very long window, like "error ratio above 0.1% over 36 hours", has good precision but reacts far too slowly and keeps firing for a day and a half after the fix.

### Burn rate

**Burn rate** = how fast you spend the budget, compared with "exactly on budget":

```text
burn rate = error ratio ÷ error budget

checkout SLO 99.9%  ->  error budget 0.1%
  error ratio 0.1%  ->  burn rate 1     (the budget lasts exactly 30 days)
  error ratio 1%    ->  burn rate 10    (the budget is gone in 3 days)
  error ratio 5%    ->  burn rate 50    (gone in 14.4 hours)
```

| Burn rate | Error ratio (SLO 99.9%) | A full 30-day budget is gone in |
|---|---|---|
| 1 | 0.1% | 30 days |
| 2 | 0.2% | 15 days |
| 6 | 0.6% | 5 days |
| 10 | 1% | 3 days |
| 14.4 | 1.44% | 50 hours |
| 1,000 | 100% (everything fails) | 43 minutes |

Try it. Change the error rate and the budget left:

```pyrun
slo = 99.9             # SLO in percent
window_days = 30       # SLO window
error_rate = 2.0       # percent of requests failing right now. Try 0.05, 0.6, 5, 100
budget_left = 0.80     # share of the error budget still left (0.80 = 80%)

budget = 100 - slo                       # percent of requests that may fail: 0.1
burn_rate = error_rate / budget
window_hours = window_days * 24
hours_full = window_hours / burn_rate    # a full budget, at this speed
hours_left = hours_full * budget_left    # what is left, at this speed

print(f"Error budget: {budget:.2f}% of requests")
print(f"Burn rate: {error_rate}% / {budget:.2f}% = {burn_rate:.1f}x")
print(f"A full budget lasts {hours_full:.1f} hours ({hours_full / 24:.1f} days) at this speed")
print(f"The {budget_left:.0%} that is left lasts {hours_left:.1f} hours")

print("\nWhere the alert numbers come from (budget used in the long window):")
print(f"{'alert':<8}{'budget used':>12}{'long window':>13}{'burn rate':>11}{'error ratio':>13}")
for name, share, long_h in [("page", 0.02, 1), ("page", 0.05, 6), ("ticket", 0.10, 72)]:
    rate = share * window_hours / long_h
    print(f"{name:<8}{share:>12.0%}{long_h:>12}h{rate:>10.1f}x{rate * budget:>12.2f}%")
```

What you'll see: a burn rate of **20x**, so a full budget would last 36 hours and the 80% that is left only 28.8 hours. The second table shows where 14.4, 6 and 1 come from: "2% of a 30-day budget in 1 hour" is 0.02 × 720 hours ÷ 1 hour = **14.4**.

## Multiwindow, multi-burn-rate alerts

> **In simple words:** Check the burn rate at a few speeds. A very fast burn pages quickly; a medium burn pages after a few hours; a slow burn opens a ticket. Each check looks at a **long window** (is a real share of the budget gone?) **and** a **short window** (is it still happening right now?).

### The recommended numbers

For a 99.9% SLO over 30 days, the SRE workbook recommends:

| Severity | Long window | Short window | Burn rate | Error ratio above | Budget used when it fires |
|---|---|---|---|---|---|
| **Page** | 1 hour | 5 minutes | 14.4 | 1.44% | 2% |
| **Page** | 6 hours | 30 minutes | 6 | 0.6% | 5% |
| **Ticket** | 3 days | 6 hours | 1 | 0.1% | 10% |

How to read the first row: "Page if, over the last hour, we used 2% of the month's budget (burn rate 14.4), **and** the last 5 minutes are still that bad."

- **Why a long window?** It only fires when a meaningful part of the budget is gone. A 2-minute blip can't push a 1-hour average over 14.4x. Good **precision**.
- **Why a short window?** After you fix the problem, the 1-hour average stays high for up to an hour. The 5-minute window drops within minutes, and because both must be high, the alert resolves quickly. Good **reset time**.
- **Why 1/12?** The workbook's rule of thumb: make the short window 1/12 of the long one (1 h → 5 min, 6 h → 30 min, 3 days → 6 h).
- **Why several speeds?** A total outage (burn rate 1,000) is caught by the 1-hour pair in about a minute. A 1% error rate (10x) never reaches 14.4, but the 6-hour pair catches it. A slow 0.15% leak only shows up in the 3-day ticket.

A 40-minute incident with 5% errors (one character = 4 minutes; the fix is at minute 100):

```text
                    0              60        100       140   minute
checkout errors 5%  ···············██████████···············  minutes 60-100: the incident
5m window > 14.4x   ···············███████████··············  up at 61, down at 103
1h window > 14.4x   ···················█████████████████····  up at 76, down at 143
PAGE (1h AND 5m)    ···················███████··············  fires at 76, resolves at 103
```

Try the simulation yourself. Change `incident`, `length` or the windows:

```pyrun
# Minute-by-minute simulation of one day of checkout traffic (the same traffic every minute).
budget = 0.001                     # SLO 99.9% -> 0.1% of requests may fail
normal, incident = 0.0005, 0.05    # error ratio: normally 0.05%, during the incident 5%. Try 0.01 or 1.0
length = 40                        # the incident lasts 40 minutes. Try 10, 120 or 300
start = 12 * 60                    # it starts at noon, so every window is full of normal history

errors = [normal] * (24 * 60)
for m in range(start, start + length):
    errors[m] = incident


def ratio(m, size):
    """Average error ratio over the last `size` minutes."""
    window = errors[m - size + 1: m + 1]
    return sum(window) / len(window)


def first_and_end(condition):
    minutes = [m for m in range(start, len(errors)) if condition(m)]
    return (minutes[0], minutes[-1] + 1) if minutes else (None, None)


fast = 14.4 * budget    # 1h + 5m page
slow = 6 * budget       # 6h + 30m page
fix = start + length
checks = {
    "1h window only":    lambda m: ratio(m, 60) > fast,
    "page 1h AND 5m":    lambda m: ratio(m, 60) > fast and ratio(m, 5) > fast,
    "page 6h AND 30m":   lambda m: ratio(m, 360) > slow and ratio(m, 30) > slow,
}
for name, condition in checks.items():
    on, off = first_and_end(condition)
    if on is None:
        print(f"{name:<17}: never fires")
    else:
        print(f"{name:<17}: fires in minute {on - start + 1} of the incident, "
              f"stops {off - fix} min after the fix")

used = sum(errors[start:fix]) / (budget * 30 * 24 * 60)
print(f"\nThe incident used {used:.1%} of the 30-day error budget.")
```

What you'll see with the defaults: the "1h only" alert fires in minute 17 but keeps firing **43 minutes** after the fix. The 1h-and-5m page fires at the same moment but stops **3 minutes** after the fix. The 6h page never fires: the incident used 4.6% of the month's budget, just under its 5%. Now try `incident = 0.01` with `length = 300` (1% errors for 5 hours): the fast page never fires (1% is only 10x), but the 6-hour page fires after about 3.5 hours.

> **Note:** The workbook's example rules also add a second ticket pair: **24 hours with a 2-hour short window at burn rate 3**. Add it if you want tickets for medium leaks sooner than after 3 days.

### Services with little traffic

With 10 requests an hour, one failed request is a 10% error ratio, a burn rate of 100. The burn-rate alert would page on single failures. The workbook suggests some ways out: send **synthetic traffic** (a robot that makes test requests all day), **group** small related services into one SLO, make single failures cheaper (**retries** with backoff in the client), or use a lower SLO or longer windows for that service.

## Prometheus rules for burn-rate alerts

> **In simple words:** First, **recording rules** calculate the error ratio for each window (5 minutes, 30 minutes, 1 hour, 6 hours, 3 days) and save the results as new metrics. Then **alerting rules** compare those metrics with the burn-rate thresholds. Both are plain YAML files that Prometheus loads.

### Recording rules: the error ratio per window

This assumes your services expose a counter `http_requests_total` with the labels `job` and `code` (the HTTP status). The rules work for every job at once. The names follow the Prometheus convention `level:metric:operation`, as in the SRE workbook.

`slo-recordings.yml`:

```yaml
groups:
  - name: slo-recordings
    rules:
      # Share of requests that failed with a 5xx, per job, over each window.
      - record: job:slo_errors_per_request:ratio_rate5m
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[5m]))
          /
          sum by (job) (rate(http_requests_total[5m]))
      - record: job:slo_errors_per_request:ratio_rate30m
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[30m]))
          /
          sum by (job) (rate(http_requests_total[30m]))
      - record: job:slo_errors_per_request:ratio_rate1h
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[1h]))
          /
          sum by (job) (rate(http_requests_total[1h]))
      - record: job:slo_errors_per_request:ratio_rate6h
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[6h]))
          /
          sum by (job) (rate(http_requests_total[6h]))
      - record: job:slo_errors_per_request:ratio_rate3d
        expr: |
          sum by (job) (rate(http_requests_total{code=~"5.."}[3d]))
          /
          sum by (job) (rate(http_requests_total[3d]))
```

> **Tip:** Leave health checks out of the SLI: add a filter like `handler!="/healthz"` inside **both** `http_requests_total{...}` selectors of every rule. Your label names may differ (`status` instead of `code`, `path` instead of `handler`); check them on the Prometheus **Query** page first.

### Alerting rules: two pages and a ticket

`slo-alerts.yml`, for the `checkout` job with a 99.9% SLO (so the budget is `0.001`):

```yaml
groups:
  - name: slo-alerts
    rules:
      - alert: CheckoutErrorBudgetBurnFast
        expr: |
          (
            job:slo_errors_per_request:ratio_rate1h{job="checkout"} > (14.4 * 0.001)
            and
            job:slo_errors_per_request:ratio_rate5m{job="checkout"} > (14.4 * 0.001)
          )
          or
          (
            job:slo_errors_per_request:ratio_rate6h{job="checkout"} > (6 * 0.001)
            and
            job:slo_errors_per_request:ratio_rate30m{job="checkout"} > (6 * 0.001)
          )
        labels:
          severity: page
          team: team-a
          slo: checkout-availability
        annotations:
          summary: "checkout is burning its error budget fast"
          description: >-
            {{ $value | humanizePercentage }} of checkout requests are failing
            (long window). At this speed the 30-day error budget is gone in
            less than 5 days. SLO: 99.9%.
          runbook_url: "https://runbooks.example.com/checkout/error-budget-burn"
          dashboard_url: "https://grafana.example.com/d/checkout-slo"

      - alert: CheckoutErrorBudgetBurnSlow
        expr: |
          job:slo_errors_per_request:ratio_rate3d{job="checkout"} > (1 * 0.001)
          and
          job:slo_errors_per_request:ratio_rate6h{job="checkout"} > (1 * 0.001)
        labels:
          severity: ticket
          team: team-a
          slo: checkout-availability
        annotations:
          summary: "checkout used more than 10% of its error budget in 3 days"
          description: >-
            The error ratio over 3 days is {{ $value | humanizePercentage }},
            above the 0.1% budget. Not urgent, but plan a fix this week.
          runbook_url: "https://runbooks.example.com/checkout/error-budget-burn"
```

What the parts mean:

| Part | Meaning |
|---|---|
| `A > x and B > x` | Both windows must be above the threshold. `and` keeps a result only if both sides have one |
| `( … ) or ( … )` | Either pair is enough: the 1h/5m pair or the 6h/30m pair |
| `14.4 * 0.001` | Burn rate × error budget = the error ratio threshold (1.44%) |
| No `for:` | Not needed: the long window already ignores short blips. Some teams add `for: 2m` anyway |
| `labels` | `severity` decides the route in Alertmanager; `team` decides who gets it |
| `{{ $value \| humanizePercentage }}` | The value of the left side of the matching `and` (the long window), shown as a percentage |
| `runbook_url` | The link the on-call engineer opens first. Many tools show it next to the alert |

### Load and check the rules

On a VM or with Docker, list both files under `rule_files:` in `prometheus.yml`, check them with `promtool` (it comes with Prometheus) and restart or reload Prometheus:

```bash
promtool check rules slo-recordings.yml slo-alerts.yml
# Checking slo-recordings.yml
#   SUCCESS: 5 rules found
# Checking slo-alerts.yml
#   SUCCESS: 2 rules found
```

On Kubernetes with kube-prometheus-stack, wrap the same groups in a **PrometheusRule** object. Its `release` label must match your Prometheus rule selector (the [Prometheus and Grafana guide](#/tool/prometheus-grafana) uses `release: kps`):

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: checkout-slo
  namespace: monitoring
  labels:
    release: kps
spec:
  groups:
    - name: slo-recordings
      rules:
        - record: job:slo_errors_per_request:ratio_rate5m
          expr: |
            sum by (job) (rate(http_requests_total{code=~"5.."}[5m]))
            /
            sum by (job) (rate(http_requests_total[5m]))
        # ...the other recording rules, then the slo-alerts group, exactly as above
```

```bash
kubectl apply -f checkout-slo.yaml
kubectl -n monitoring get prometheusrules
# then open Prometheus → Alerts: CheckoutErrorBudgetBurnFast and ...Slow are listed as inactive
```

> **Tip:** You can unit-test alert rules with `promtool test rules`: you describe fake input series ("5% errors for 30 minutes") and the alerts you expect at each moment. See [Unit testing for rules](https://prometheus.io/docs/prometheus/latest/configuration/unit_testing_rules/) in the Prometheus docs.

### Latency SLOs work the same way

For a latency SLO such as "99% of checkout requests faster than 1 second", the "bad" requests are the slow ones. The error ratio becomes 1 minus the share of fast requests (you need a histogram bucket at exactly `le="1.0"`; recent Prometheus versions show whole-number buckets with `.0`). Repeat the rule for each window, then alert with a budget of `0.01`:

```yaml
groups:
  - name: slo-latency-recordings
    rules:
      - record: job:slo_slow_requests_per_request:ratio_rate5m
        expr: |
          1 - (
            sum by (job) (rate(http_request_duration_seconds_bucket{le="1.0"}[5m]))
            /
            sum by (job) (rate(http_request_duration_seconds_count[5m]))
          )
```

### Let a tool write the rules

Writing five recording rules and two alerts for every SLO gets boring and error-prone. Open-source generators do it from a short SLO file: **Sloth** (it also reads the OpenSLO format) and **Pyrra** (a Kubernetes `ServiceLevelObjective` object, with a small web UI). Both produce multiwindow, multi-burn-rate rules like the ones above. Commercial platforms have SLO burn-rate alerts built in: see [Datadog](#/tool/datadog) and [Dynatrace](#/tool/dynatrace).

> **Note:** A `rate(...[3d])` over raw data reads three days of samples for every series, on every evaluation. That's fine for a few services; with thousands of series it gets heavy. Generators such as Sloth and Pyrra produce cheaper versions of the long windows.

## Alertmanager: routing, grouping, silences and inhibition

> **In simple words:** Prometheus decides **when** something is wrong. Alertmanager decides **who hears about it, how, and how often**. It bundles related alerts into one message, sends pages to the pager and tickets to the ticket queue, and stays quiet for alerts that are silenced or hidden by a bigger alert.

The basics (Slack receiver, the four words grouping, routing, inhibition and silence) are in the [Prometheus and Grafana guide](#/tool/prometheus-grafana). Here is a setup for SLO alerts.

```flow
📥 | Receive | Prometheus sends every firing alert to Alertmanager, again and again while it fires
🧭 | Route | The routing tree picks a receiver by labels: severity=page → pager, severity=ticket → tickets
📦 | Group | Alerts with the same group_by labels become one notification (one message, not 20)
🔇 | Silence and inhibit | Silenced alerts and alerts hidden by an inhibition rule are not sent
📟 | Notify | The receiver sends to PagerDuty, Slack, a webhook…, and repeats while it still fires
✅ | Resolve | When Prometheus stops sending the alert, a "resolved" message goes out (if send_resolved)
```

### A routing example

`alertmanager.yml`:

```yaml
route:
  receiver: team-a-chat                # default: anything the routes below don't match
  group_by: [alertname, job]
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - matchers:
        - severity="page"
      receiver: team-a-page
      group_wait: 10s                  # pages should go out fast
      repeat_interval: 1h
    - matchers:
        - severity="ticket"
      receiver: team-a-tickets
      repeat_interval: 24h
      active_time_intervals: [business-hours]

inhibit_rules:
  # While the fast-burn page fires for a job, don't also send its slow-burn ticket.
  - source_matchers:
      - severity="page"
    target_matchers:
      - severity="ticket"
    equal: [job]

time_intervals:
  - name: business-hours
    time_intervals:
      - weekdays: ['monday:friday']
        times:
          - start_time: "09:00"
            end_time: "17:00"
        location: Europe/London

receivers:
  - name: team-a-chat
    slack_configs:
      - api_url_file: /etc/alertmanager/secrets/slack-webhook-url
        channel: "#shop-alerts"
        send_resolved: true
  - name: team-a-page
    pagerduty_configs:
      - routing_key_file: /etc/alertmanager/secrets/pagerduty-routing-key
        severity: critical
    slack_configs:                     # a copy in the team channel, so everyone can see it
      - api_url_file: /etc/alertmanager/secrets/slack-webhook-url
        channel: "#shop-alerts"
        send_resolved: true
  - name: team-a-tickets
    webhook_configs:
      - url: https://tickets.example.com/hooks/alertmanager
```

| Setting | Meaning | Default |
|---|---|---|
| `group_by` | Alerts with the same values of these labels go into one notification | none: all alerts of the route form one group |
| `group_wait` | How long to wait for more alerts of a new group before the first message | `30s` |
| `group_interval` | How long to wait before telling about **new** alerts in a group that already sent a message | `5m` |
| `repeat_interval` | How often to repeat a message for alerts that are still firing | `4h` |
| `matchers` | Which alerts take this route: `severity="page"`, `team=~"team-a\|team-b"` | (match all) |
| `continue` | `true` = after this route matches, also try the next routes | `false` |
| `inhibit_rules` | While a *source* alert fires, mute matching *target* alerts with the same `equal` labels | (none) |
| `active_time_intervals` | The route only sends during these times (here: tickets in office hours); outside them it stays silent | always active |
| `send_resolved` | Also send a message when the alert is fixed | `true` for PagerDuty and webhooks, `false` for Slack |

> **Warning:** Keep keys and webhook URLs out of the YAML file and out of Git. Use the `_file` options (`routing_key_file`, `api_url_file`) and mount the secret, as above. Note `severity: critical` under `pagerduty_configs`: it's the PagerDuty event severity. Without it, Alertmanager sends `error`.

### Check the config and test the routes

`amtool` comes with Alertmanager:

```bash
amtool check-config alertmanager.yml
amtool config routes --config.file=alertmanager.yml                       # print the routing tree
amtool config routes test --config.file=alertmanager.yml severity=page job=checkout
# team-a-page
amtool config routes test --config.file=alertmanager.yml severity=ticket job=checkout
# team-a-tickets
```

### Silences for planned work

A **silence** mutes alerts that match some labels for a fixed time. Create it in the Alertmanager web page (**New Silence**) or with `amtool`:

```bash
export AM=http://localhost:9093
amtool silence add alertname=CheckoutErrorBudgetBurnSlow job=checkout \
  --duration=2h --comment="Database upgrade, change CHG-1042" --alertmanager.url=$AM
amtool silence query --alertmanager.url=$AM                 # list active silences and their IDs
amtool silence expire <silence-id> --alertmanager.url=$AM   # end it early when the work is done
```

Rules for silences:

- **Always add a comment** with the reason and a change or ticket number, and keep the duration short.
- **Silence as little as possible**: one alert for one service, not `severity=page` for everything.
- **A silence hides the alert, not the damage.** If the planned work hurts users, it still uses the error budget. Plan maintenance so users don't notice it, or count it.

> **Tip:** Inhibition is for alerts that are always noise *because of* another alert, for example "don't send `PodNotReady` tickets for a namespace while the whole cluster is down". Silences are for one-time, planned events.

## Runbooks: from page to fix

> **In simple words:** A runbook is a short how-to for one alert: what it means, how bad it is, what to check first, and how to fix it. It's written on a calm day, so the person paged at 3 a.m. doesn't have to think from zero.

### What makes a runbook useful

- **One per alert**, linked from the alert's `runbook_url` annotation. The page itself contains the link.
- **Short and scannable**: steps and commands, not essays. A tired person must follow it.
- **Mitigation first**: how to stop user pain (rollback, feature flag off, failover) comes before how to find the root cause.
- **Copy-pasteable commands** with the real names (namespace, deployment), and what you should see.
- **Kept in Git** next to the code or in a wiki, with an owner and a "last checked" date.
- **Updated after every incident**: if a step was missing or wrong, fix the runbook as part of the postmortem.

### Runbook template

```markdown
# CheckoutErrorBudgetBurnFast

Owner: team-a        Last checked: 2026-11-20        Severity: page

## What it means
More than 1.44% of checkout requests fail (1h and 5m), or more than 0.6% (6h and 30m).
At this speed the 30-day error budget of checkout (SLO 99.9%) is gone in under 5 days.

## User impact
Shoppers can't pay. Every failed checkout is a lost order.

## First 5 minutes
1. Acknowledge the page. Post in #shop-incidents: "Looking at checkout errors".
2. Open the dashboard: https://grafana.example.com/d/checkout-slo
   Is it all requests or one endpoint? Since when?
3. Was anything changed in the last hour?
   kubectl -n shop rollout history deployment/checkout
   Check the deploy channel and feature flag changes.
4. Is a dependency failing? Check the payments-api and database panels.

## Mitigate (stop the pain first)
- Bad release:   kubectl -n shop rollout undo deployment/checkout
                 kubectl -n shop rollout status deployment/checkout
- Bad feature flag: turn off the flag changed in the last hour.
- payments-api down: switch to the backup provider (see "payments failover" runbook).
- Too much traffic: kubectl -n shop scale deployment/checkout --replicas=10

## Check that it worked
The error ratio on the dashboard drops below 0.1% and the alert resolves within about 5 minutes.

## Escalate
No progress after 15 minutes, or more than one service affected:
declare an incident and page the secondary (see the Incident Response guide).

## Background
Architecture: https://wiki.example.com/shop/checkout
Past incidents: https://wiki.example.com/shop/postmortems
```

> **Tip:** If a runbook step is always the same ("restart the pod"), automate it, and turn the alert into a ticket that says "auto-restart ran 3 times today". Runbooks that only say "restart it" are a sign of toil (see [SRE Basics](#/tool/sre-basics)).

For what happens when the problem is bigger than one alert (declaring an incident, roles, communication, postmortems), see [Incident Response and Postmortems](#/tool/sre-incidents). For debugging Kubernetes workloads during an incident, see [Kubernetes Troubleshooting](#/tool/k8s-troubleshooting).

## On-call rotations

> **In simple words:** On-call means one person (and a backup) is responsible for answering pages during a shift, often a week. A rotation shares this fairly across the team, so nobody is on call all the time.

### Primary and secondary

| Role | Job |
|---|---|
| **Primary** | Gets every page first and responds |
| **Secondary** (backup) | Gets the page if the primary doesn't acknowledge in time, or helps when the primary asks |
| **Escalation contact** | A team lead or manager, for big incidents or when both don't answer |

### Ways to schedule

| Schedule | How it works | Good for | Watch out |
|---|---|---|---|
| **Weekly** | One person is primary for 7 days, then the next | Small teams in one time zone | Night pages hurt; give time off after a hard week |
| **Day / night split** | Different people for day and night | Teams that page often at night | Still someone woken at night |
| **Follow-the-sun** | Two or three teams in different time zones each cover their daytime, for example 12 hours each | Global teams; nobody works at night | Needs very good handoffs between sites |

Example: a weekly rotation for a team of 8, with the primary of one week becoming the secondary of the next:

| Week | Primary | Secondary |
|---|---|---|
| 1 | Engineer A | Engineer H |
| 2 | Engineer B | Engineer A |
| 3 | Engineer C | Engineer B |
| … | … | … |
| 8 | Engineer H | Engineer G |

Each person is primary once every 8 weeks and secondary once every 8 weeks.

### How many people does a rotation need?

The Google SRE book's numbers, for week-long shifts with a primary and a secondary:

- At least **8 engineers** for a single-site team.
- At least **6 engineers per site** for a team spread over two sites (follow-the-sun).
- At most **25%** of an SRE's time on call, so the rest goes to engineering work.

Fewer people means each person is on call too often, and they burn out. A team of 3 that does weekly on-call is on call one week in three.

### Before someone's first shift

1. **Shadow**: they get every page but a teammate responds; they watch and ask questions.
2. **Reverse shadow**: they respond, with a teammate watching and ready to help.
3. **Access check**: VPN, cloud console, `kubectl` contexts, dashboards, the paging app on their phone (test page!).
4. **Read the runbooks** of the top 10 alerts and the last few postmortems.

## Escalation and handoffs

> **In simple words:** Escalation means getting more help: automatically when nobody answers a page, or on purpose when the problem is too big for one person. A handoff passes what you know to the next on-call person, so nothing is lost between shifts.

### An escalation policy

The paging tool follows this automatically. Example numbers; each team picks its own:

| Time after the page | If nobody has acknowledged |
|---|---|
| 0 min | Page the **primary**: push notification and SMS |
| 5 min | Page the primary again, this time with a **phone call** |
| 10 min | Page the **secondary** |
| 20 min | Page the **team lead** |

**Acknowledge** ("ack") means "I'm on it": the escalation stops. It does not mean "fixed". **Resolve** happens when the problem is gone (for Prometheus alerts, Alertmanager sends the resolved message by itself).

### Escalate on purpose, early

Don't try to be a hero. Escalate when:

- You're not sure what's happening after about 15 minutes.
- More than one service or team is affected.
- Users are badly hurt (checkout down, data at risk).
- You need someone with different knowledge or access.

At that point it's an **incident**: one person leads, others help. The [Incident Response guide](#/tool/sre-incidents) explains severities and roles.

### Handoff note

At the end of each shift, the outgoing primary writes a short note in the team channel and talks to the next person for 5 minutes:

```text
On-call handoff: team-a, week 49  (Engineer B -> Engineer C)

Pages this week: 3 (2 actionable)
  - Mon 03:10  CheckoutErrorBudgetBurnFast: bad config, rolled back in 12 min. Postmortem: Thu.
  - Wed 14:30  CheckoutErrorBudgetBurnSlow (ticket): payments-api timeouts, ticket SHOP-512 open.
  - Sat 01:05  DiskAlmostFull on db-2: false alarm, threshold too low. Fix in SHOP-515.
Still open / watch out:
  - Checkout error budget: 62% left.
  - Database upgrade planned Tue 10:00, silence for the slow-burn ticket is prepared.
Runbook changes: added the payments failover step to the checkout runbook.
```

## Healthy on-call

> **In simple words:** On-call should be a normal part of the job, not a health risk. That means few pages, enough people, rest after bad nights, fair pay or time off, and a team that fixes noisy alerts instead of living with them.

### Targets from the SRE book

| Topic | What the Google SRE book says |
|---|---|
| Time on call | At most 25% of an SRE's time |
| Load | At most **2 incidents per 12-hour shift**: one incident, with its root-cause analysis, fixes and follow-up, takes about 6 hours. Most shifts should have zero |
| Team size | At least 8 people for one site, or 6 per site for two sites |
| Compensation | Time off or extra pay for on-call work, with a cap, which also limits how much on-call one person can take |
| Too much load | Fix the alerts; in extreme cases, the SRE team gives the pager back to the developers until it's under control |
| Too little load | People forget how things work; on-call at least once or twice a quarter, plus practice drills |

### Habits of healthy teams

- **Rest after a night page.** Start late or take the next morning off. A tired engineer makes the next incident worse.
- **Follow-the-sun** where possible, so nobody is woken at night.
- **No other work while on call** if pages are frequent: the on-call person handles pages, tickets and small fixes, not deep project work.
- **Every page gets a follow-up**: was it real, was the runbook good, what do we change?
- **Swaps are easy**: holidays and sick days are covered with an override in the schedule, without guilt.
- **Blameless**: a mistake on call is a problem with the system, not with the person (see [Incident Response and Postmortems](#/tool/sre-incidents)).

### Try it: how healthy was this week?

```pyrun
from collections import Counter

# One week of pages for the checkout on-call (made-up data):
# (day, hour 0-23, alert name, did someone have to act?)
pages = [
    ("Mon", 3,  "CheckoutErrorBudgetBurnFast", True),
    ("Mon", 14, "HighCpu",                     False),
    ("Tue", 2,  "HighCpu",                     False),
    ("Tue", 11, "PodRestarted",                False),
    ("Wed", 23, "HighCpu",                     False),
    ("Thu", 4,  "DiskAlmostFull",              True),
    ("Thu", 15, "PodRestarted",                False),
    ("Sat", 1,  "HighCpu",                     False),
    ("Sun", 16, "CheckoutErrorBudgetBurnFast", True),
]

shifts = 7 * 2      # seven days, two 12-hour shifts per day
night = [p for p in pages if p[1] >= 22 or p[1] < 7]
acted = [p for p in pages if p[3]]

print(f"Pages:       {len(pages)}  ({len(pages) / shifts:.1f} per 12-hour shift)")
print(f"At night:    {len(night)}  (between 22:00 and 07:00)")
print(f"Actionable:  {len(acted)} of {len(pages)} = {len(acted) / len(pages):.0%}")

print("\nAlerts by count:")
for name, count in Counter(p[2] for p in pages).most_common():
    useful = sum(1 for p in pages if p[2] == name and p[3])
    advice = "  <- never actionable: make it a ticket, fix it or delete it" if useful == 0 else ""
    print(f"  {count} x {name}{advice}")
```

What you'll see: 9 pages, 5 of them at night, and only 33% actionable. `HighCpu` paged 4 times and never needed action, and `PodRestarted` twice. Deleting or downgrading those two alerts removes two thirds of the pages and 3 of the 5 night pages.

## Paging tools

> **In simple words:** A paging tool turns an alert into a phone call, SMS or app push for the right person, based on the on-call schedule. It also escalates when nobody answers and keeps a record of who did what.

### What they do

| Feature | What it means |
|---|---|
| **Schedules** | Who is on call when; rotations, overrides for holidays and swaps |
| **Escalation policies** | Who gets paged next, and after how many minutes |
| **Many channels** | App push, SMS, phone call, email; each person picks their order |
| **Acknowledge and resolve** | From the phone, with one tap |
| **De-duplication** | The same alert sent 20 times becomes one page |
| **Integrations** | Receive alerts from Alertmanager, Datadog, Dynatrace, CloudWatch and others; post to chat |
| **Reports** | Pages per person, time to acknowledge, night pages: the numbers for a healthy on-call review |

Examples of such tools are PagerDuty, Splunk On-Call, incident.io and Grafana Cloud IRM. Two things changed recently, in case you read older articles: Atlassian stopped selling **Opsgenie** in June 2025 and ends its support on 5 April 2027 (customers move to Jira Service Management or Compass), and the open-source **Grafana OnCall** was archived in March 2026 (development continues in Grafana Cloud IRM).

How alerts get in:

- **Alertmanager** has built-in receivers for several tools (`pagerduty_configs` in the example above) and a generic `webhook_configs` that many tools accept.
- **Datadog and Dynatrace** send to the same paging tools from their own monitors and problems: see the [Datadog](#/tool/datadog) and [Dynatrace](#/tool/dynatrace) guides.
- **CloudWatch** alarms usually go through SNS: see the [CloudWatch guide](#/tool/aws-cloudwatch).

### Who watches the watcher?

If Prometheus or Alertmanager is down, **no alert can fire**, and silence looks like good news. Protect against it with a **dead man's switch**:

1. An alert that always fires. kube-prometheus-stack ships one called `Watchdog` (expression `vector(1)`).
2. A route that sends it every few minutes to an outside service.
3. That outside service pages you when the messages **stop** coming.

Some paging tools have this "heartbeat" feature built in; there are also small services that only do this.

> **Cost:** Paging tools are usually priced per user per month, and features like phone calls, advanced schedules or status pages are often in higher plans. Check the vendor's current pricing page; prices change often.

## Lab: make a burn-rate alert fire on purpose

> **In simple words:** Practice time. Use the Docker Compose monitoring lab, add burn-rate rules for Prometheus's own API, cause errors on purpose, watch the page alert fire and resolve, and test your Alertmanager routes.

You need the Docker Compose lab from the [Prometheus and Grafana guide](#/tool/prometheus-grafana) (Prometheus, Alertmanager, Grafana). Prometheus counts its own HTTP requests in `prometheus_http_requests_total` with the labels `code` and `handler`. Prometheus rarely returns 5xx, so for this lab **4xx answers count as errors**: you can create them easily by sending a broken query.

1. **Add the lab rules.** Paste these lines at the end of `rules.yml` in your `monitoring-lab` folder. The first line must start at the same indent as `- name: basic-host-alerts`, so the new group sits in the same `groups:` list:

```yaml
  - name: slo-lab
    rules:
      - record: job:lab_errors_per_request:ratio_rate5m
        expr: |
          sum by (job) (rate(prometheus_http_requests_total{job="prometheus", code=~"4..|5.."}[5m]))
          /
          sum by (job) (rate(prometheus_http_requests_total{job="prometheus"}[5m]))
      - record: job:lab_errors_per_request:ratio_rate1h
        expr: |
          sum by (job) (rate(prometheus_http_requests_total{job="prometheus", code=~"4..|5.."}[1h]))
          /
          sum by (job) (rate(prometheus_http_requests_total{job="prometheus"}[1h]))
      - alert: LabErrorBudgetBurnFast
        expr: |
          job:lab_errors_per_request:ratio_rate1h > (14.4 * 0.001)
          and
          job:lab_errors_per_request:ratio_rate5m > (14.4 * 0.001)
        labels:
          severity: page
          team: team-a
        annotations:
          summary: "Prometheus API is burning its lab error budget fast"
          runbook_url: "https://runbooks.example.com/lab/error-budget-burn"
```

2. **Check and load it.** Then open http://localhost:9090/alerts: `LabErrorBudgetBurnFast` is listed and inactive.

```bash
# a one-off container with the same files, so it always sees your latest edit
docker compose run --rm --entrypoint promtool prometheus check rules /etc/prometheus/rules.yml
docker compose restart prometheus
```

3. **Cause errors.** Send one broken query per second for 5 minutes (each one gets a 400 answer):

```bash
for i in $(seq 1 300); do
  curl -s -o /dev/null -G http://localhost:9090/api/v1/query --data-urlencode 'query=sum('
  sleep 1
done
```

4. **Watch it fire.** In Prometheus, graph `job:lab_errors_per_request:ratio_rate5m` and `job:lab_errors_per_request:ratio_rate1h`. Within a minute or two both are far above `0.0144`, and the alert turns **firing**. Open http://localhost:9093: the alert is in Alertmanager.
5. **Watch it resolve.** Stop the loop (Ctrl+C or let it end). The 5m ratio falls within about 5 minutes and the alert resolves, while the 1h ratio stays high. That's the short window doing its job.
6. **Route it.** Replace `alertmanager.yml` with a route tree that has a `lab-page` receiver for `severity="page"` and a `lab-ticket` receiver for `severity="ticket"` (receivers without any `*_configs` are allowed: alerts then only show in the web page):

```yaml
route:
  receiver: lab-default
  group_by: [alertname, job]
  routes:
    - matchers:
        - severity="page"
      receiver: lab-page
    - matchers:
        - severity="ticket"
      receiver: lab-ticket
receivers:
  - name: lab-default
  - name: lab-page
  - name: lab-ticket
```

Check it, test the routes, and load it:

```bash
docker compose run --rm --entrypoint amtool alertmanager check-config /etc/alertmanager/alertmanager.yml
docker compose run --rm --entrypoint amtool alertmanager config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml severity=page team=team-a     # prints: lab-page
docker compose restart alertmanager
```

7. **Silence it.** Start the error loop again, then create a 15-minute silence for `alertname=LabErrorBudgetBurnFast` in the Alertmanager web page, with a comment. See that the alert still fires in Prometheus but is marked silenced in Alertmanager.
8. **Calculate.** In the burn-rate block above, find the error rate that empties a full 30-day budget in exactly 24 hours. In the simulation block, find the smallest `incident` value that makes the 1h/5m page fire for a 40-minute incident.
9. **Write a runbook** for `LabErrorBudgetBurnFast` using the template: what it means, first steps (which graph to open), how to "mitigate" (stop the loop), how to check it worked.
10. **Review your noise.** Take the on-call health block and replace the pages with the alerts your team really got last week (or invent a bad week). Which alerts would you delete?
11. **Clean up.** Remove the `slo-lab` group from `rules.yml` and run `docker compose restart prometheus`, or stop the whole lab with `docker compose down`.

> **Tip:** Answers for task 8: a 24-hour budget needs a burn rate of 30 (720 hours ÷ 24), so an error rate of 3%. For the 40-minute incident, the last hour must average more than 1.44% before the incident ends: 40 × x + 20 × 0.05% > 60 × 1.44%, so x must be above about 2.14%. Try `incident = 0.021` (no page) and `0.022` (a page in minute 39).

### Cheat sheet

| Task | How |
|---|---|
| Burn rate | error ratio ÷ (1 − SLO); with SLO 99.9%: error ratio ÷ 0.001 |
| Time to empty a full budget | window ÷ burn rate (30 days ÷ 14.4 = 50 hours) |
| Burn rate for "X% of budget in T" | X × window ÷ T (2% × 720 h ÷ 1 h = 14.4) |
| Fast page | 1h AND 5m windows above 14.4 × budget (2% of budget used) |
| Slow page | 6h AND 30m windows above 6 × budget (5% used) |
| Ticket | 3d AND 6h windows above 1 × budget (10% used) |
| Short window | 1/12 of the long window |
| Check rules | `promtool check rules slo-recordings.yml slo-alerts.yml` |
| Unit-test rules | `promtool test rules tests.yml` |
| Check Alertmanager config | `amtool check-config alertmanager.yml` |
| Which receiver gets it? | `amtool config routes test --config.file=alertmanager.yml severity=page` |
| Silence for 2 hours | `amtool silence add alertname=X job=checkout --duration=2h --comment="why" --alertmanager.url=$AM` |
| List / end silences | `amtool silence query` / `amtool silence expire <id>` (with `--alertmanager.url`) |
| Page or ticket? | Users hurt now and a human must act → page; can wait → ticket; else dashboard |
| Healthy load | at most 2 incidents per 12-hour shift; most shifts zero |
| Rotation size | at least 8 people (one site) or 6 per site (two sites) |
| Every alert has | `severity` and `team` labels, a `runbook_url`, an owner |
