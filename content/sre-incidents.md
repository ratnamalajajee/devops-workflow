# Incident Response and Postmortems

Sooner or later, production breaks. This guide shows what a calm team does when it happens: how to decide that something is an incident, who does what, how to stop the pain fast, how to keep customers informed, and how to learn from it afterwards with a **blameless postmortem**. One made-up example runs through the whole guide: a checkout outage at ShopNow, an online shop.

> **Note:** Read [SRE Basics](#/tool/sre-basics) first for SLOs and error budgets, and [Alerting and On-call](#/tool/sre-alerting) for how a page reaches the on-call engineer. This guide starts when the pager goes off.

> **Tip:** Severity levels, role names and templates are different in every company. The ones here are a good starting point, based on the incident chapters of Google's SRE books and common practice. Change them to fit your team, and write them down **before** the next incident, not during it.

## Start here: incident response in simple words

> **In simple words:** An incident is "production is hurting users and we need people to fix it now". Incident response is the plan for that moment: one person leads, others fix and talk, the first goal is to stop the pain, and afterwards everyone learns from it without blaming anyone.

### Watch how it works

```svg Watch it work: an SLO alert pages the on-call, who declares an incident and becomes Incident Commander, picks an ops lead and a comms lead, the bad config is rolled back, customers are kept informed, and a blameless postmortem follows. The animation loops.
<svg viewBox="0 0 600 356" role="img" data-anim="sre-incidents" data-dur="44.03" data-starts="0 4.93 9.35 14.11 19.21 24.31 29.07 34 38.76" aria-label="Animated incident response at ShopNow. Detect: a config rollout breaks the checkout app and 30 percent of checkout requests fail. The monitoring system sees the errors burning the error budget fast and an SLO burn-rate alert pages the on-call engineer. The on-call engineer acknowledges the page within 2 minutes, so it stops escalating to the backup. Respond: many users are hurt, so the on-call declares a SEV2 incident and becomes the Incident Commander. The Incident Commander opens the channel #inc-checkout-errors and names an ops lead, who works on the system, and a comms lead, who writes the updates. Mitigate: the ops lead sees in the deploy log that config version 42 went out at 14:02 and rolls back to version 41. The metrics show the error rate back to normal: users can pay again. Communicate: the comms lead posts Monitoring, a fix is in place, on the status page and the same facts in the channel. Resolve: after 30 minutes of normal metrics the Incident Commander declares the incident resolved and the status page says Resolved. Learn: the team writes a blameless postmortem from the timeline, the metrics and the chat, with contributing factors and action items that fix the system, not the person.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<polyline points="87,50 300,50" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<polyline points="300,50 513,50" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="300,50 300,146" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="513,50 513,146" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="300,146 87,146" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="87,146 87,50" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="513,146 513,236" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="300,174 300,210" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="87,174 87,210" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="438,162 408,162 408,236 378,236" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<g><rect x="8" y="16" width="158" height="68" rx="12" fill="#e11d48" fill-opacity=".18" stroke="#e11d48" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0" keyTimes="0;0.2124;0.5521;0.6602" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="12" y="20" width="150" height="60" rx="9" class="dg-box" stroke="#e11d48" stroke-width="2.2"/><text x="87" y="46.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Monitoring</text><text x="87" y="62" text-anchor="middle" font-size="11" class="dg-muted">SLO burn alert → pager</text></g>
<g><rect x="218" y="16" width="164" height="68" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0" keyTimes="0;0.4363;0.5521;0.6602;0.7722;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="222" y="20" width="156" height="60" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="300" y="46.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">On-call engineer</text><text x="300" y="62" text-anchor="middle" font-size="11" class="dg-muted">carries the pager</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.2124" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="222" y="20" width="156" height="60" rx="9" fill="#d97706"/><text x="300" y="54.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Incident Commander</text></g></g>
<rect x="438" y="20" width="150" height="60" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.2124" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="434" y="16" width="158" height="68" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.2124;0.4363;0.6602;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="438" y="20" width="150" height="60" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="513" y="46.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Incident channel</text><text x="513" y="62" text-anchor="middle" font-size="11" class="dg-muted">#inc-checkout-errors</text></g>
<g><rect x="8" y="114" width="158" height="64" rx="12" fill="#2563eb" fill-opacity=".18" stroke="#2563eb" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1" keyTimes="0;0.112;0.4363;0.6602;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="12" y="118" width="150" height="56" rx="9" class="dg-box" stroke="#2563eb" stroke-width="2.2"/><text x="87" y="142.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">checkout app</text><text x="87" y="158" text-anchor="middle" font-size="11" class="dg-muted">config v42 (bad)</text><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.4363" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="12" y="118" width="150" height="56" rx="9" fill="#e11d48"/><text x="87" y="150.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">checkout: 30% errors</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.5521" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="12" y="118" width="150" height="56" rx="9" fill="#059669"/><text x="87" y="150.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">checkout: normal</text></g></g>
<rect x="222" y="118" width="156" height="56" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3205" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="218" y="114" width="164" height="64" rx="12" fill="#2563eb" fill-opacity=".18" stroke="#2563eb" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3205;0.5521;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="222" y="118" width="156" height="56" rx="9" class="dg-box" stroke="#2563eb" stroke-width="2.2"/><text x="300" y="142.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Ops lead</text><text x="300" y="158" text-anchor="middle" font-size="11" class="dg-muted">works on the system</text></g>
<rect x="438" y="118" width="150" height="56" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3205" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="434" y="114" width="158" height="64" rx="12" fill="#db2777" fill-opacity=".18" stroke="#db2777" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3205;0.4363;0.6602" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="438" y="118" width="150" height="56" rx="9" class="dg-box" stroke="#db2777" stroke-width="2.2"/><text x="513" y="142.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Comms lead</text><text x="513" y="158" text-anchor="middle" font-size="11" class="dg-muted">writes the updates</text></g>
<rect x="12" y="210" width="366" height="52" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="8" y="206" width="374" height="60" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="12" y="210" width="366" height="52" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="195" y="232.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Blameless postmortem</text><text x="195" y="248" text-anchor="middle" font-size="11" class="dg-muted">timeline · contributing factors · action items</text></g>
<g><rect x="434" y="206" width="158" height="60" rx="12" fill="#db2777" fill-opacity=".18" stroke="#db2777" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6602;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/></rect><rect x="438" y="210" width="150" height="52" rx="9" class="dg-box" stroke="#db2777" stroke-width="2.2"/><text x="513" y="232.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Status page</text><text x="513" y="248" text-anchor="middle" font-size="11" class="dg-muted">for customers</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6602;0.7722" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="438" y="210" width="150" height="52" rx="9" fill="#d97706"/><text x="513" y="240.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Monitoring</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.7722" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><rect x="438" y="210" width="150" height="52" rx="9" fill="#059669"/><text x="513" y="240.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Resolved</text></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0056;0.0504" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M87,146 L87,50" keyPoints="0;0;1;1" keyTimes="0;0.0056;0.0504;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.056;0.1008" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M87,50 L300,50" keyPoints="0;0;1;1" keyTimes="0;0.056;0.1008;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.118;0.1983" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,50 L87,50" keyPoints="0;0;1;1" keyTimes="0;0.118;0.1983;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2188;0.3053" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,50 L513,50" keyPoints="0;0;1;1" keyTimes="0;0.2188;0.3053;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3263;0.3726" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,50 L300,146" keyPoints="0;0;1;1" keyTimes="0;0.3263;0.3726;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3784;0.4247" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M513,50 L513,146" keyPoints="0;0;1;1" keyTimes="0;0.3784;0.4247;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4432;0.5359" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,146 L87,146" keyPoints="0;0;1;1" keyTimes="0;0.4432;0.5359;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5575;0.6008" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M87,146 L87,50" keyPoints="0;0;1;1" keyTimes="0;0.5575;0.6008;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6062;0.6494" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M87,50 L300,50" keyPoints="0;0;1;1" keyTimes="0;0.6062;0.6494;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6658;0.7106" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M513,146 L513,236" keyPoints="0;0;1;1" keyTimes="0;0.6658;0.7106;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7162;0.761" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M513,146 L513,50" keyPoints="0;0;1;1" keyTimes="0;0.7162;0.761;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7776;0.8154" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,50 L513,50" keyPoints="0;0;1;1" keyTimes="0;0.7776;0.8154;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8208;0.8695" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M513,50 L513,146 L513,236" keyPoints="0;0;1;1" keyTimes="0;0.8208;0.8695;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8863;0.9521" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M87,174 L87,236" keyPoints="0;0;1;1" keyTimes="0;0.8863;0.9521;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9042;0.9701" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M300,174 L300,236" keyPoints="0;0;1;1" keyTimes="0;0.9042;0.9701;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9222;0.988" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><animateMotion path="M438,162 L408,162 L408,236 L378,236" keyPoints="0;0;1;1" keyTimes="0;0.9222;0.988;1" calcMode="linear" dur="44.03s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,280.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="284">metrics</text><g transform="translate(93.4,280.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="104.8" y="284">page</text><g transform="translate(149.6,280.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="161" y="284">ack / check</text><g transform="translate(246.6,280.5) scale(.8)"><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g><text x="259.6" y="284">message</text><g transform="translate(321.2,280.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="332.6" y="284">rollback</text><g transform="translate(400.6,280.5) scale(.8)"><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g><text x="412.8" y="284">postmortem input</text></g>
<rect x="12" y="296" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="296" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="44.03s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.112" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#e11d48"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="319" font-size="14" font-weight="800" fill="#e11d48">Errors jump and an SLO alert fires</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Detect · 1/9</text><text x="60" y="340" font-size="12.5" class="dg-text">A config rollout breaks checkout. The error budget burns fast: page!</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.112;0.2124" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#e11d48"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="319" font-size="14" font-weight="800" fill="#e11d48">The on-call acknowledges the page</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Detect · 2/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Within 2 minutes: &quot;I&#x27;m on it.&quot; The page stops escalating to the backup.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2124;0.3205" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#d97706"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="319" font-size="14" font-weight="800" fill="#d97706">Declare an incident: SEV2</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Respond · 3/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Many users are hurt. The on-call declares it and becomes Incident Commander.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3205;0.4363" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#d97706"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="319" font-size="14" font-weight="800" fill="#d97706">The IC opens a channel and names roles</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Respond · 4/9</text><text x="60" y="340" font-size="12.5" class="dg-text">An ops lead works on the fix, a comms lead writes updates. The IC leads.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4363;0.5521" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#2563eb"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="319" font-size="14" font-weight="800" fill="#2563eb">The ops lead rolls back the config</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Mitigate · 5/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Deploy log: config v42 went out at 14:02. Mitigate first: back to v41.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5521;0.6602" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#2563eb"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="319" font-size="14" font-weight="800" fill="#2563eb">Errors drop: users can pay again</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Mitigate · 6/9</text><text x="60" y="340" font-size="12.5" class="dg-text">The metrics are back to normal. Mitigated, but the cause is not fixed yet.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6602;0.7722" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#db2777"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="319" font-size="14" font-weight="800" fill="#db2777">The comms lead posts updates</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Communicate · 7/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Status page: &quot;Monitoring: a fix is in place.&quot; Same facts in the channel.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7722;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#059669"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="319" font-size="14" font-weight="800" fill="#059669">The IC declares it resolved</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Resolve · 8/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Normal for 30 minutes. The status page says Resolved. Follow-ups get owners.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8803" calcMode="discrete" dur="44.03s" repeatCount="indefinite"/><circle cx="36" cy="324" r="14" fill="#7c3aed"/><text x="36" y="329" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="319" font-size="14" font-weight="800" fill="#7c3aed">A blameless postmortem</text><text x="578" y="319" text-anchor="end" font-size="10.5" class="dg-muted">Learn · 9/9</text><text x="60" y="340" font-size="12.5" class="dg-text">Timeline, causes, what helped, action items. Fix the system, not the person.</text></g>
</svg>
```

```steps
#e11d48 | Detect | Errors jump and an SLO alert fires | A config rollout breaks checkout. The error budget burns fast: page!
#e11d48 | Detect | The on-call acknowledges the page | Within 2 minutes: "I'm on it." The page stops escalating to the backup.
#d97706 | Respond | Declare an incident: SEV2 | Many users are hurt. The on-call declares it and becomes Incident Commander.
#d97706 | Respond | The IC opens a channel and names roles | An ops lead works on the fix, a comms lead writes updates. The IC leads.
#2563eb | Mitigate | The ops lead rolls back the config | Deploy log: config v42 went out at 14:02. Mitigate first: back to v41.
#2563eb | Mitigate | Errors drop: users can pay again | The metrics are back to normal. Mitigated, but the cause is not fixed yet.
#db2777 | Communicate | The comms lead posts updates | Status page: "Monitoring: a fix is in place." Same facts in the channel.
#059669 | Resolve | The IC declares it resolved | Normal for 30 minutes. The status page says Resolved. Follow-ups get owners.
#7c3aed | Learn | A blameless postmortem | Timeline, causes, what helped, action items. Fix the system, not the person.
```

### The problem it solves

Without a plan, a bad afternoon looks like this:

- Five engineers jump in and change things at the same time. Nobody knows who changed what, so nobody knows what helped.
- Nobody tells the support team or customers. Support learns about the outage from angry customers.
- People argue about the root cause for an hour while users still can't pay.
- The same outage happens again next month, because nothing was written down and nothing was fixed.
- Someone gets blamed, so next time people hide their mistakes, and problems stay hidden longer.

With a plan, everyone knows their job, the team fixes the user pain first, updates go out on time, and a postmortem turns the bad day into concrete improvements.

### A real-life comparison

Firefighters use a system called **incident command**. At a big fire, one person is the commander. The commander does not hold a hose: they watch the whole scene, decide where to send people, call for more trucks and talk to the police and the press. The crews do the hands-on work and report back. After the fire, the team reviews what happened, without punishing anyone, so the next fire goes better.

Software incident response copies this idea almost exactly. The Incident Commander is the fire commander, the ops lead is the crew with the hose, and the comms lead talks to everyone outside.

### How an incident flows

```flow
🚨 | Detect | An alert (or a customer) tells you that users are hurting
🩺 | Triage | How bad is it? Pick a severity and declare an incident
🧯 | Mitigate | Stop the pain fast: roll back, turn a feature off, fail over
✅ | Resolve | Users are fine and the system is stable again
📝 | Review | Blameless postmortem and action items
↻ The action items make the next incident rarer, smaller or shorter
```

### Key words

| Word | Simple meaning |
|---|---|
| **Incident** | An unplanned problem that hurts users (or soon will) and needs a response right now |
| **Severity (SEV)** | How bad the incident is, for example SEV1 (worst) to SEV4. It decides who gets called and how fast |
| **Declare** | Officially say "this is an incident". It starts the process: roles, channel, updates |
| **Incident Commander (IC)** | The leader of the response. Decides and delegates, but does not debug |
| **Ops lead** | The person (or small team) doing the hands-on technical work |
| **Comms lead** | The person who writes updates for the company and for customers |
| **Scribe** | The person who writes down the timeline: what happened, when, who decided what |
| **Mitigate** | Make the user pain stop, even if the real cause is not fixed yet. Example: roll back |
| **Resolve** | The incident is over: users are fine and the system is stable |
| **Status page** | A public web page where customers see if your service has problems |
| **Postmortem** | A written review after the incident: what happened, why, and what we will change |
| **Blameless** | The review looks at systems and processes, not at "who made the mistake" |
| **Action item** | A specific task from the postmortem, with an owner and a due date |
| **MTTD / MTTA / MTTR** | Average time to detect, to acknowledge and to recover (explained later) |

### Check yourself

1. During an incident, what comes first: finding the root cause, or stopping the user pain?
2. Why should the Incident Commander not also be the person typing commands?
3. What does "blameless" mean in a postmortem?

> **Tip:** Answers: 1) Stopping the user pain (mitigation). You can look for the deeper cause when users are fine again. 2) Someone deep in debugging can't see the big picture, can't keep track of who is doing what and forgets to send updates. The IC's job is to coordinate. 3) The review asks how the system and the process allowed the problem, not who to punish. People who feel safe tell the full story, so the team learns more.

## What counts as an incident

> **In simple words:** An incident is an unplanned problem that hurts users, or is about to, and needs people to act now. When you are not sure, declare one. Closing a small incident costs almost nothing. Missing a big one costs a lot.

Not every alert is an incident. A single pod restart that Kubernetes fixed by itself is not. A disk that will be full in a month is a ticket. But some problems need a coordinated team right away:

| Situation | Incident? | Why |
|---|---|---|
| 30% of checkout requests fail with errors | **Yes** | Users can't pay. The error budget burns fast |
| One pod restarted, the other five served all traffic | No | No user impact. Look at it in working hours |
| Database disk is 85% full and grows 5% per hour | **Yes** | No impact yet, but in about 3 hours checkout stops |
| An access key was pushed to a public Git repo | **Yes** | A security incident. Follow your security process too |
| Planned maintenance window | No | Planned work, announced in advance. If it goes wrong, then yes |
| A customer reports "the site is slow" and the latency graph agrees | **Yes** | Real users are hurting, even if no alert fired |

Google's SRE book suggests a simple test. If **any** of these is true, treat it as an incident:

- You need a **second team** to help fix it.
- The problem is **visible to customers**.
- It is **still not solved after an hour** of focused work.

Many teams add: "the SLO is burning fast" (a fast-burn alert fired) and "there is any risk of data loss or a security breach".

### How to declare an incident

Declaring should take one minute. Most paging and chat tools have a button or command for it. If yours doesn't, post a short message in your incidents channel:

```text
🚨 Declaring SEV2: checkout errors
What we see: about 30% of checkout requests fail with 5xx errors since ~14:02 UTC
Impact: some customers can't pay
IC: Alex (me)   Channel: #inc-checkout-errors   Video call: <link>
Next update: 14:45 UTC
```

> **Warning:** People often wait too long to declare, because it feels like admitting failure or "making a fuss". That's the wrong way round: declaring early is a sign of a mature team. Make it a rule that **anyone** may declare an incident, and that nobody is ever criticized for declaring one that turns out small.

## Severity levels

> **In simple words:** The severity says how bad an incident is: how many users are hurt and how much. It decides who is called, how fast, and how often you send updates. Judge by user impact, not by how scary the cause looks.

Here is an example severity table for ShopNow. Copy it and change it for your team:

| Level | What it means | ShopNow example | Response | Updates |
|---|---|---|---|---|
| **SEV1** Critical | Most users can't use a core feature, or data loss, or a security breach | Checkout is down for everyone. Customer data is exposed | Page now, all roles filled, leaders told right away | Internal every 30 min, status page within 15 min |
| **SEV2** Major | A core feature is broken for some users, or very slow for many | 30% of checkouts fail. Search takes 10 seconds | Page now, IC plus ops lead and comms lead | Internal every 30 min, status page |
| **SEV3** Minor | Small user impact, or a non-core feature broken, and there is a workaround | Product reviews don't load. Order emails are 20 minutes late | On-call handles it. Out of hours only if it may grow | In the ticket, once a day |
| **SEV4** Low | No user impact yet, but a risk to fix | One database replica is down, the others carry the load | A ticket in the normal backlog | None |

Rules that make severities work:

- **When in doubt, pick the higher one.** You can lower it later. Arguing about SEV2 vs SEV3 during an outage wastes time.
- **Change it as you learn.** A SEV3 that spreads becomes a SEV2. Announce every change in the channel.
- **Link it to your SLOs.** For example: "a fast-burn SLO alert is at least SEV2". See [Alerting and On-call](#/tool/sre-alerting) for burn-rate alerts.
- **Write down concrete examples** for your own product, like the table above. People decide faster with examples than with definitions.

> **Note:** Some companies count from SEV0 or use P1 to P5 instead. The names don't matter. What matters is that everyone uses the same table.

## The incident workflow: detect, triage, mitigate, resolve, review

> **In simple words:** Every incident goes through the same five stages. Notice the problem, decide how bad it is, stop the pain, make sure it stays fixed, then learn from it. Each stage has its own goal and its own "done" point.

| Stage | Goal | Typical actions | Done when |
|---|---|---|---|
| **Detect** | Know that users are hurting | An SLO alert pages the on-call, a customer reports it, someone notices a graph | A person acknowledges the problem |
| **Triage** | Understand the size | Check impact, pick a severity, declare, open a channel, assign roles | Severity set, roles assigned |
| **Mitigate** | Stop the pain | Roll back, turn a feature flag off, fail over, scale up, drain a bad node or zone | Users are OK again, even if the cause is unknown |
| **Resolve** | Make it stable | Watch the metrics, fix anything left over, post final updates | Metrics normal for a while (for example 30 minutes), IC declares it resolved |
| **Review** | Learn | Write the postmortem, hold a review meeting, create action items | Postmortem published, action items in the backlog |

The times between these points are what incident metrics measure:

```text
 impact starts    alert fires    someone acks      users OK again        resolved
      │──── TTD ──────│─── TTA ──────│                    │                    │
      │──────────────── time to mitigate ─────────────────│                    │
      │──────────────────────────── time to resolve ───────────────────────────│
```

### Triage questions

When you join an incident, ask these questions first, in this order:

1. **What do users see?** Errors, slowness, wrong data? Which pages or APIs?
2. **Since when?** Find the exact minute on a graph. It points to the cause.
3. **What changed just before that?** Deploys, config changes, feature flags, traffic jumps, a dependency, a cloud provider problem.
4. **How many users, and is it getting worse?**
5. **Is there a quick way to stop the pain?** (Next sections.)

> **Why:** Question 3 is the most useful one. Google's SRE book says that roughly 70% of outages are caused by changes to a live system. A deploy history, a config history and a feature-flag audit log, all on one dashboard, will save you more time than any other tool.

## Incident roles: who does what

> **In simple words:** In a real incident, different people do different jobs, so nobody tries to do everything at once. The Incident Commander leads, the ops lead fixes, the comms lead talks, the scribe writes things down. In a small incident one person may hold several roles, but someone must always be the IC.

The roles are about **jobs**, not job titles. A junior engineer can be a great IC, and a senior architect can be the ops lead who reports to that IC. Every role not given to someone else stays with the IC.

### Role card: Incident Commander (IC)

- **Job in one line:** Lead the response. Keep the big picture, decide, delegate.
- **Does:** sets and changes the severity, opens the channel and video call, assigns the other roles, sets the current goal ("stop the errors first"), asks each lead for status, approves risky actions such as a rollback or a failover, calls in more people, plans handovers, declares the incident resolved.
- **Does not:** debug or type commands. If the IC has to do hands-on work, they first give the IC role to someone else.
- **Says things like:** "I'm the IC. Sam, you're ops lead. Jo, you're comms. Next update at 14:45." / "Sam, what's your next step and how long will it take?" / "Rolling back is low risk. Do it."
- **Hands over when:** the incident runs longer than a few hours, or they are tired, or someone more experienced joins and the IC asks them to take over. Always out loud: "Kim is now IC."

### Role card: Ops lead (operations or tech lead)

- **Job in one line:** Make the system healthy again.
- **Does:** investigates, proposes mitigations, runs them after saying so in the channel, leads any helpers (subject matter experts from other teams), tells the IC what they found and what they will do next.
- **Does not:** talk to customers or leadership, or make big decisions alone (failing over a whole region is an IC decision).
- **Says things like:** "Errors started at 14:02, same minute as a config sync. I want to revert that commit." / "Revert merged, watching the error rate for 3 minutes."
- **Good habit:** one change at a time, and announce each one before running it, so everyone knows what changed when.

### Role card: Comms lead (communications)

- **Job in one line:** Keep everyone outside the fix informed: support, leadership, other teams and customers.
- **Does:** posts internal updates on a fixed rhythm, writes the status page messages, answers questions from support and leadership so they don't interrupt the ops lead, tells people the time of the next update.
- **Does not:** guess the cause in public, promise a fix time, or blame a vendor.
- **Says things like:** "Status page updated to Identified. Next internal update 15:15." / "Support, please use this text for customer tickets."

### Role card: Scribe

- **Job in one line:** Write the timeline while it happens.
- **Does:** notes the time (in UTC) of every finding, decision and action, collects links to graphs and logs, keeps a list of follow-up ideas that come up ("we should alert on this").
- **Does not:** filter or judge. Write down facts, including the ones that went badly.
- **Why it matters:** the postmortem is built from this timeline. Memory after a stressful afternoon is not reliable.

### All roles at a glance

| Role | Main question they answer | Needed for |
|---|---|---|
| Incident Commander | "What are we doing, and who is doing it?" | Every incident |
| Ops lead | "What is broken, and how do we stop it?" | Every incident |
| Comms lead | "Who needs to know, and what do we tell them?" | SEV1 and SEV2, or any customer-visible problem |
| Scribe | "What happened, and when?" | SEV1, long SEV2 (the IC or comms lead can do it in small ones) |
| Subject matter experts | "How does this part work?" | Called in by the ops lead when needed |
| Planning lead | "What needs doing after today?" Files tickets, plans handovers, tracks temporary changes so they get reverted | Long incidents (Google's SRE book names this role) |
| Customer or business liaison | "What do our biggest customers or partners need?" | Big SEV1s |

> **Tip:** In a 3-person team, a common split is: the on-call engineer is IC and comms, a second engineer is ops lead, and the chat tool's message history is the scribe. That's fine for a SEV3. For a SEV1, get more people early.

## Mitigate first: stop the pain, then find the cause

> **In simple words:** Your first job is to make users OK again, not to understand everything. A rollback that ends the errors in 3 minutes beats a perfect fix that takes 3 hours. You can find the deeper cause when nobody is hurting.

Common mitigations, roughly from most to least common:

| Move | Use it when | ShopNow example | Watch out for |
|---|---|---|---|
| **Roll back** | A deploy or config change happened just before the problem | Revert the config commit that set a 200 ms timeout | Database migrations may not roll back. Plan them to be backward compatible |
| **Feature flag off** | A new feature is behind a flag | Turn off the new "one-click pay" feature | Only works if the feature was built with a flag |
| **Fail over** | One zone, region or database is broken | Promote the standby database, move traffic to the other region | Has its own risks. Practice it before you need it |
| **Scale up or out** | Too much traffic, CPU or memory pressure | Add pods: `kubectl scale` or raise the HPA minimum | Does not help if the bottleneck is the database |
| **Drain** | One node, zone or region is bad | Cordon and drain a broken node, shift traffic away from a zone | The rest must have enough spare capacity |
| **Block or rate-limit** | Abusive traffic, a bot, a runaway client | Block one bad IP range, rate-limit one API key | Don't block real customers by mistake |
| **Degrade on purpose** | Something non-critical is pulling down something critical | Turn off product recommendations to protect checkout | Tell support what is switched off |
| **Restore data** | Data was deleted or corrupted | Restore a table from a point-in-time backup | Slow. See [AWS Backup](#/tool/aws-backup) and [Amazon RDS](#/tool/aws-rds) |

The golden rule: **if something changed just before the problem started, roll it back first**, even if you are not sure it is the cause. Rolling back a good change costs a few minutes. Waiting for proof costs users.

Useful Kubernetes commands for mitigation (more in [Kubernetes Troubleshooting](#/tool/k8s-troubleshooting)):

```bash
# What changed? Revision history of a Deployment
kubectl rollout history deployment/checkout -n shop

# Go back to the previous revision and wait until it's done
kubectl rollout undo deployment/checkout -n shop
kubectl rollout status deployment/checkout -n shop

# Add pods for now (if an HPA manages this Deployment, raise its minReplicas instead)
kubectl scale deployment/checkout -n shop --replicas=12

# Take a broken node out of service: no new pods, then move its pods away
kubectl cordon <node-name>
kubectl drain <node-name> --ignore-daemonsets --delete-emptydir-data
```

> **Warning:** `kubectl rollout undo` only rolls back the **pod template** (image, environment variables, and so on). If the bad change was made **inside a ConfigMap or Secret** that kept its name, undo will not bring the old values back. And if you deploy with GitOps, the Git repo is the source of truth: revert the commit in Git, or [Argo CD](#/tool/argocd) may put the bad version back. With Helm, `helm history` and `helm rollback` work on whole releases (see [Helm and environments](#/tool/helm-environments)).

> **Tip:** Make mitigation boring. Every service should have a written, tested "how to roll back" in its runbook, and the deploy tool should make rollback one click or one command. The time to learn your rollback steps is not during a SEV1.

## Communication during an incident

> **In simple words:** People who are not fixing the problem still need to know what's going on: support, leadership, other teams and customers. Send short updates on a fixed rhythm, always say when the next one comes, and use plain words. Silence makes people nervous and makes them interrupt the fixers.

### Internal updates

Post an internal update every 30 minutes for SEV1 and SEV2 (or your own rhythm), and whenever something important changes. Use the same shape every time, so readers find what they need in seconds:

```text
[SEV2] Checkout errors — update 2 — 14:45 UTC
Status:    Mitigated. Errors back to normal since 14:24. Watching.
Impact:    14:02–14:24, about 30% of checkout attempts failed. No data lost.
Cause:     A config change set the payments timeout too low. Reverted at 14:21.
Doing now: Watching error rate and latency. Checking for stuck orders.
Help needed: None.
Next update: 15:15 UTC or sooner if anything changes.
IC: Alex · Ops: Sam · Comms: Jo · Channel: #inc-checkout-errors
```

Who usually needs internal updates: the support team (they answer customers), leadership (they answer to the business), teams that depend on you, and the account managers of big customers.

### The status page

A **status page** is a public page (for example `status.example.com`) that shows customers whether your service works. Many status page tools use the same four stages for an incident. Use them in this order:

| Stage | Means | Post it when |
|---|---|---|
| **Investigating** | We see a problem and are looking at it | As soon as users are clearly affected (for SEV1, within minutes) |
| **Identified** | We found the cause and are fixing it | The cause is known and a fix is under way |
| **Monitoring** | A fix is in place, we are watching | Users should be OK again |
| **Resolved** | It's over | Metrics normal for a while, IC agrees |

Templates you can copy:

```text
INVESTIGATING — 14:18 UTC
Some customers can't complete checkout. Payments may fail with an error.
We are investigating. Your cart is saved, so you can try again later.
Next update by 14:50 UTC.

IDENTIFIED — 14:22 UTC
We found the cause of the checkout errors and are rolling out a fix.
Next update by 14:50 UTC.

MONITORING — 14:30 UTC
A fix is in place and checkout works again. We are watching closely.
If a payment failed between 14:02 and 14:24 UTC, please try again.
No payment was taken for failed attempts.

RESOLVED — 15:00 UTC
Checkout has worked normally since 14:24 UTC. Between 14:02 and 14:24 UTC,
some checkout attempts failed. We are sorry for the trouble. We will
review this incident and make changes to prevent it from happening again.
```

Rules for public messages:

- **Say what users experience**, not what broke inside: "checkout fails", not "payments-api timeout misconfigured in the values file".
- **Give a workaround** if there is one, and say what happened to their data or money.
- **Always give the time of the next update**, and keep that promise even if there is nothing new ("still working on it" is an update).
- **Use one time zone**, usually UTC, and write it.
- **Don't guess** the cause or promise a fix time. Don't blame a vendor or a person.
- **Don't reveal internal details** that help attackers, such as host names, versions or security gaps.

> **Note:** Write "No payment was taken" only if you have checked it. Every sentence on a status page is a promise to customers, and your legal or support team may be quoted on it later.

## War-room habits and handovers

> **In simple words:** A "war room" is the place where the incident is handled, today usually a chat channel plus a video call. A few simple habits keep it calm: one channel, say what you'll do before you do it, one change at a time, write everything down, and take turns so nobody works until they drop.

### Habits that keep the room calm

- **One channel per incident**, with a clear name such as `#inc-2026-11-14-checkout-errors`. Pin the latest status at the top.
- **Decisions in writing.** Talk on the video call if it's faster, but the scribe or IC writes every decision and action in the channel.
- **Announce before you act.** "I will revert commit a1b2c3 in the config repo in 1 minute, any objections?" This stops two people from making conflicting changes.
- **One change at a time**, then watch the effect. If you change three things together, you won't know which one helped (or hurt).
- **Use threads** for side investigations, so the main channel stays readable.
- **No side chats** in private messages about the incident. Everything useful goes in the channel.
- **Observers stay quiet.** People who are just watching should not ask "any news?" in the channel. The comms lead's updates answer that.
- **Ask for help early.** Paging a second team at 14:15 is much better than at 16:00. Nobody gets credit for suffering alone.
- **Watch the clock.** Set a reminder for each update. Ask "is our current approach working?" every 30 minutes. If not, try another mitigation.
- **Look after people.** Long incidents need breaks, food and handovers. Tired people make risky changes.

### Handing over a role

Handovers happen in long incidents, across time zones, or when the IC needs a break. Do them out loud, with a short summary. The old IC stays until the new IC clearly says "I'm the IC now", and then the handover is announced to everyone in the channel:

```text
IC handover — 18:00 UTC
From Alex to Kim. Kim is now IC.
Situation: SEV2, checkout errors, mitigated at 14:24, but 2% of orders are stuck in "pending".
Current goal: find and fix the stuck orders. Sam (ops) is writing a script for it.
Open decisions: whether to email affected customers (comms lead Jo is drafting).
Next update: 18:30 UTC.
```

### Resolving and closing

- **Resolved** means users are fine and the system is stable. A common rule: metrics normal for 30 to 60 minutes, and no risky temporary workaround left in place. The IC says it in the channel, and the comms lead posts the final updates.
- **Closed** means the follow-up is organized: the postmortem has an owner and a due date, temporary workarounds have tickets, and the channel is archived (never deleted: it is evidence for the postmortem).

> **Tip:** At resolve time, the IC asks one last question: "Is anything temporary still in place?" Scaled-up pods, a disabled feature, a paused deploy pipeline, a silenced alert. Each one gets a ticket and an owner, or it will be forgotten and cause the next incident.

## Blameless postmortems

> **In simple words:** A postmortem is a short document written after an incident: what happened, why it happened, what helped, and what we will change. "Blameless" means we look for the weak spots in systems and processes, not for a person to punish. People who feel safe tell the whole story, so the team learns much more.

### When to write one

Write a postmortem for every SEV1 and SEV2. Google's SRE book also suggests these triggers, which work well for most teams:

- Users saw downtime or slowness above an agreed limit.
- Any data was lost.
- The on-call engineer had to step in by hand (a rollback, moving traffic, and so on).
- It took longer than an agreed time to resolve.
- **Monitoring failed**: a customer or a person found the problem before the alerts did.

Anyone may ask for a postmortem, even for a near miss. Near misses are cheap lessons.

### What "blameless" really means

People don't come to work to break production. When someone runs a bad command or approves a bad change, the useful question is **"why did this make sense to them at the time, and why did the system let it through?"** The answer is almost always missing information, a confusing tool, time pressure, or a missing safety check. Fix those, and the same mistake can't happen again with **anyone**.

```compare
Blameful | Blameless
"Sam pushed a bad config." | "A config change meant for testing reached production."
"The reviewer should have caught it." | "The review showed a one-line diff. It did not show which environments it affects."
"People must be more careful." | "Nothing checks a timeout against the real latency of the service it calls."
Ends with a person feeling bad | Ends with changes to tools and processes
Next time, people hide mistakes | Next time, people report mistakes early
```

> **Note:** Blameless does not mean "nobody is responsible". Teams are still responsible for fixing their systems, and the action items have owners. It means we don't punish people for honest mistakes made with the information they had.

### The postmortem process

1. **The IC names an owner** at resolve time. Often the ops lead or the IC. Not a manager.
2. **The owner writes a draft** within about 5 working days, while memories are fresh. Start from the scribe's timeline and the channel history.
3. **People who were involved review it**, to correct facts and add what they saw and thought at the time.
4. **A review meeting** (30 to 60 minutes) goes through the timeline and agrees on the action items. A neutral person runs it, not someone who was in the incident.
5. **Publish it** where the whole engineering team can read it. Many teams also send a short summary to the company.
6. **Track the action items** in the normal backlog until they are done (see "Action items that actually get done").

### The template

Copy this into your wiki or docs tool. Keep it short: most good postmortems are 2 to 4 pages.

```markdown
# Postmortem: <short title, e.g. "Checkout errors after config change">

Date of incident: <YYYY-MM-DD>     Severity: <SEV1-4>     Status: <draft | in review | final>
Authors: <names>                   IC: <name>             Ops lead: <name>   Comms lead: <name>
Incident channel: <link>           Related tickets: <links>

## Summary
2-4 sentences anyone in the company can understand: what users saw, for how long,
what caused it, and how it was fixed.

## Impact
- Who was affected and how (users, customers, internal teams)
- Duration: <start> to <mitigated> (<minutes>), resolved at <time> (UTC)
- Numbers: failed requests, % of users, orders, money, SLO error budget used
- Data loss or security impact: <yes/no, details>

## Detection
How did we find out? Alert name, or who reported it. Time from start to detection.
Did the alert work as designed? Would a better alert have found it sooner?

## Response and recovery
What we did to mitigate and resolve, in a few sentences. What slowed us down?

## Timeline (UTC)
| Time | What happened |
|---|---|
| HH:MM | The trigger (for example a deploy) |
| HH:MM | Impact starts |
| HH:MM | Alert fires / first report |
| HH:MM | Acknowledged, incident declared, roles assigned |
| HH:MM | Key findings and decisions |
| HH:MM | Mitigation applied |
| HH:MM | Users OK again |
| HH:MM | Resolved |

## Contributing factors
The conditions that together made this incident possible. Usually more than one.
- Trigger: <the change or event that started it>
- Factor: <a missing check, a gap in testing, a confusing tool, missing alert...>

## What went well
## What went badly
## Where we got lucky
Things that helped by chance. Each one is a risk for next time.

## Action items
| # | Action | Type (prevent / detect / mitigate / process) | Owner | Priority | Ticket | Due |
|---|---|---|---|---|---|---|

## Lessons learned
What should other teams know?

## Supporting information
Links to graphs, logs, dashboards, the incident channel, related postmortems.
```

## A worked example: the ShopNow checkout outage

> **In simple words:** Here is a short, filled-in postmortem for the incident in the animation, so you can see what a good one looks like. A config change set a timeout too low, about 30% of checkouts failed for 22 minutes, an SLO alert caught it, and a rollback fixed it.

### Postmortem: checkout errors after a config change

**Date:** 2026-11-14 · **Severity:** SEV2 · **Status:** final
**IC:** Alex · **Ops lead:** Sam · **Comms lead:** Jo · **Channel:** #inc-checkout-errors

**Summary.** On 14 November from 14:02 to 14:24 UTC, about 30% of checkout attempts failed with an error. A configuration change lowered the timeout that the `checkout` service uses when it calls `payments-api` from 2,000 ms to 200 ms. Many payment calls take longer than 200 ms, so they were cut off and the checkout failed. An SLO burn-rate alert detected the problem after 5 minutes, and reverting the change fixed it.

**Impact.**

- For 22 minutes, about 30% of checkout attempts failed. Customers saw "Payment could not be completed, please try again".
- About 15,800 failed checkout requests. That used about **15% of the monthly error budget** of the checkout SLO (99.9% of requests succeed over 30 days). The calculation is below.
- No payment was taken for failed attempts (checked with the payments team). No data was lost.

**Detection.** The fast-burn SLO alert for checkout fired at 14:07, 5 minutes after the impact began, and paged the on-call engineer. It worked as designed.

**Response and recovery.** The on-call engineer acknowledged at 14:09 and declared a SEV2 at 14:12. Logs showed payment calls ending with "deadline exceeded after 200ms". The ops lead found a config sync at 14:02 in the Argo CD history, the IC approved a revert, and errors were back to normal at 14:24. It took 12 minutes from the alert to finding the change, because the checkout dashboard does not show deploys or config changes.

**Timeline (UTC)**

| Time | What happened |
|---|---|
| 14:00 | A pull request that lowers the payments timeout "for the load test" is merged. It edits the shared `values.yaml`, which every environment uses |
| 14:02 | Argo CD syncs production. All checkout pods restart with a 200 ms timeout. **Errors start** |
| 14:07 | Fast-burn SLO alert pages the on-call engineer (Alex) |
| 14:09 | Alex acknowledges |
| 14:12 | Alex declares SEV2, becomes IC, opens #inc-checkout-errors, names Sam ops lead and Jo comms lead |
| 14:15 | Sam finds "deadline exceeded after 200ms" errors in the checkout logs |
| 14:18 | Jo posts **Investigating** on the status page and the first internal update |
| 14:19 | Sam finds the 14:02 sync in the Argo CD history. IC approves a revert |
| 14:21 | Revert commit merged, Argo CD syncs, pods restart with the old timeout |
| 14:22 | Status page: **Identified** |
| 14:24 | Error rate back below 0.1%. **Mitigated** |
| 14:30 | Status page: **Monitoring** |
| 15:00 | Normal for 36 minutes. IC declares the incident **resolved**. Status page: **Resolved**. Postmortem owner: Sam |

**Contributing factors**

- **Trigger:** a timeout change meant for a load test in the staging environment.
- One `values.yaml` file holds settings for every environment, so a "test" change reached production.
- Config changes go to all pods at once. Code changes use a canary, config changes don't.
- Nothing checks a new timeout against the real latency of the service it calls (payments-api p95 is about 350 ms).
- The review showed a one-line diff. Nothing in it said "this affects production".
- The checkout dashboard does not show deploys or config changes, which slowed down diagnosis.

**What went well.** The SLO alert fired fast. Roles were clear within 3 minutes. The revert was one commit and took 3 minutes to apply.

**What went badly.** 12 minutes from the alert to connecting the errors with the config change. The status page went out 16 minutes after impact began.

**Where we got lucky.** It happened on a Saturday afternoon with low traffic. On a weekday evening, about three times more customers would have been affected.

**Action items**

| # | Action | Type | Owner | Priority | Due |
|---|---|---|---|---|---|
| 1 | Split `values.yaml` into one file per environment. Changes to the prod file need a review by the code owners | Prevent | Sam (team-a) | P1 | 2026-11-28 |
| 2 | Send config changes through the same canary steps as code changes | Mitigate (smaller blast radius) | team-a | P1 | 2026-12-12 |
| 3 | Show deploys and config syncs as markers on the checkout dashboard | Detect | Jo (team-a) | P2 | 2026-12-05 |
| 4 | CI check: fail if a client timeout is lower than the called service's p99 latency | Prevent | payments team | P2 | 2026-12-19 |
| 5 | Add "check recent changes" as the first step of the checkout runbook | Process | Alex | P3 | 2026-11-21 |

### How much error budget did it use?

The numbers in "Impact" come from a simple calculation. Change the values and run it:

```pyrun
# How much of the monthly error budget did the ShopNow checkout incident use?
slo = 0.999            # 99.9% of checkout requests must succeed
window_days = 30
rps = 40               # average checkout requests per second
bad_minutes = 22       # 14:02 to 14:24: errors until the rollback worked
error_rate = 0.30      # 30% of checkout requests failed in that time

total = rps * 86400 * window_days
budget = total * (1 - slo)                      # failures we may have in 30 days
failed = rps * 60 * bad_minutes * error_rate     # failures this incident caused
burn = error_rate / (1 - slo)                   # how many times too fast we burned

print(f"Requests in 30 days:     {total:,.0f}")
print(f"Error budget (0.1%):     {budget:,.0f} failed requests")
print(f"Failed in this incident: {failed:,.0f}")
print(f"Budget used:             {failed / budget:.1%}")
print(f"Burn rate while broken:  {burn:.0f}x  (1x would use the budget in exactly 30 days)")
print(f"At {burn:.0f}x the whole budget would be gone in {30 * 24 * 60 / burn:.0f} minutes")
```

> **Tip:** Try `bad_minutes = 60`: the same incident with slower detection would use almost half of the month's budget. That is why fast detection and fast rollback matter so much. Error budgets are explained in [SRE Basics](#/tool/sre-basics).

## Finding causes: contributing factors and the 5 whys

> **In simple words:** Big incidents almost never have one single cause. They happen when several weak spots line up. Look for all the contributing factors, not "the one root cause". The "5 whys" is a simple tool to dig deeper, but it has limits.

### Trigger, contributing factors and "root cause"

| Term | Meaning | In the ShopNow example |
|---|---|---|
| **Trigger** | The event that started it | A timeout change merged and synced |
| **Contributing factor** | A condition that made the incident possible or worse | Shared values file, no canary for config, no latency check, no deploy markers |
| **Root cause** | The idea that there is one deepest cause | Misleading here: removing **any** of the factors would have prevented or shortened the incident |

Think of the "Swiss cheese" picture: every layer of protection (review, tests, canary, alerts) has holes. An incident happens when the holes in several layers line up. You fix it by making the holes smaller in **several** layers, not just one.

### The 5 whys

Start from the problem and ask "why?" again and again, usually about five times:

1. **Why did checkout fail?** Payment calls timed out after 200 ms.
2. **Why was the timeout 200 ms?** A config change set it.
3. **Why did a test change reach production?** The shared `values.yaml` applies to every environment.
4. **Why didn't the review catch it?** The diff was one line and didn't show which environments it affects.
5. **Why didn't a canary stop it?** Config changes skip the canary and go to all pods at once.

Each answer suggests an action item. That is the strength of the 5 whys: it is fast and anyone can do it.

### Its limits

- **It follows one chain.** Real incidents have several branches. Ask the 5 whys more than once, starting from different symptoms ("why did detection take 5 minutes?", "why did diagnosis take 12 minutes?").
- **It can stop at a person.** "Why? Because Sam made a mistake." That's not an answer, it's the place to ask "what made the mistake easy to make?"
- **Hindsight bias.** After the incident, the cause looks obvious. At the time, people had less information. Ask "what did you know at that moment, and what did the screen show you?"
- **It depends on who asks.** Different people get different chains. Do it as a group in the review meeting.

### Good questions for the review meeting

- What did you see, and what did you think was happening?
- What made you choose that action? What else did you consider?
- What information did you need that you didn't have?
- Where did the tools help, and where did they get in the way?
- If a new team member had been on call, what would have happened?
- Has something similar happened before? (Search old postmortems.)

## Action items that actually get done

> **In simple words:** A postmortem is only useful if its action items get done. Good action items are specific, small, owned by one person, tracked in the normal backlog, and have a due date. "Be more careful" is not an action item.

### Kinds of action items

| Type | Purpose | Example |
|---|---|---|
| **Prevent** | Stop this from happening again | Split the values file per environment |
| **Detect** | Find it faster next time | Deploy markers on dashboards, an alert on payment timeouts |
| **Mitigate** | Make it smaller or shorter next time | Canary for config changes, a one-click rollback |
| **Process** | Improve how people respond | Runbook step "check recent changes first", IC training |

A good postmortem has a mix of types. If every item is "prevent", ask what happens when a **different** cause hits the same weak spots.

### Good and bad action items

```compare
Weak action item | Strong action item
Be more careful with config changes | CI fails if a client timeout is below the callee's p99 latency
Investigate monitoring | Add a deploy marker to the checkout dashboard by 5 Dec
Improve the review process | Prod values file gets a CODEOWNERS rule: team-a must approve
Fix the timeout bug | Set payments timeout to 2,000 ms in prod and add a test for it
No owner: "the team" | One owner by name, who may ask others for help
```

### Rules that make them stick

- **One owner per item**, a person, not "the team". The owner may delegate the work but answers for it.
- **A ticket in the normal backlog**, not a list in a document that nobody opens again.
- **A priority and a due date.** P1 items from SEV1 incidents should usually be done within weeks, not quarters.
- **Small.** If an item is bigger than about two weeks of work, split it, so the first part ships soon.
- **Few.** Three to seven strong items beat twenty weak ones.
- **Review progress** every week or two in a team meeting, and show "% of postmortem action items done" next to your SLOs.
- **Use the error budget policy.** If the SLO is out of budget, reliability items go before new features. See [SRE Basics](#/tool/sre-basics).

> **Tip:** Hold a short "postmortem reading club" every month: one person presents an interesting postmortem (yours or a public one from another company) and the group discusses it. It spreads the lessons far beyond the team that had the incident.

## Incident metrics: MTTD, MTTA, MTTR, MTBF

> **In simple words:** Incident metrics measure time: how long until we noticed, until someone responded, until users were fine again, and how long between incidents. They are useful for spotting trends in your own process, but averages of a few incidents can easily mislead you.

| Metric | Stands for | Measures | From → to |
|---|---|---|---|
| **MTTD** | Mean time to detect | How fast monitoring notices | Impact starts → alert fires (or first report) |
| **MTTA** | Mean time to acknowledge | How fast a person responds | Alert fires → someone says "I'm on it" |
| **MTTM** | Mean time to mitigate | How fast users are OK again | Impact starts → users OK |
| **MTTR** | Mean time to recover / restore / resolve / repair | How long the incident lasts | Impact starts → resolved (teams define it differently!) |
| **MTBF** | Mean time between failures | How often incidents happen | Start of one incident → start of the next |

"Mean" is the average over many incidents. "R" means different things in different companies, so always write down **your** definition next to the number.

Here are 5 incidents with their timestamps (the last one is the ShopNow example). The script computes every metric, as the mean and as the median (the middle value):

```pyrun
from datetime import datetime, timedelta
from statistics import mean, median

# One row per incident. Times are UTC.
# started  = users started to feel it     detected  = the alert fired
# acked    = a person said "I'm on it"    mitigated = users were OK again
# resolved = the incident was declared over
incidents = [
    # id         started             detected acked   mitigated resolved
    ("INC-101", "2026-08-21 03:40", "03:52", "04:01", "04:35", "05:10"),
    ("INC-102", "2026-09-10 11:15", "11:16", "11:18", "11:31", "11:45"),
    ("INC-103", "2026-09-29 22:05", "22:40", "22:44", "01:50", "02:30"),
    ("INC-104", "2026-10-20 09:30", "09:33", "09:34", "09:52", "10:20"),
    ("INC-105", "2026-11-14 14:02", "14:07", "14:09", "14:24", "15:00"),
]

def times(row):
    """Turn the 'HH:MM' strings into datetimes. A time earlier than the one
    before it means we passed midnight, so add a day."""
    start = datetime.strptime(row[1], "%Y-%m-%d %H:%M")
    out, prev = [start], start
    for hhmm in row[2:]:
        h, m = map(int, hhmm.split(":"))
        t = prev.replace(hour=h, minute=m)
        if t < prev:
            t += timedelta(days=1)
        out.append(t)
        prev = t
    return out

def minutes(a, b):
    return (b - a).total_seconds() / 60

ttd, tta, ttm, ttr, starts = [], [], [], [], []
print(f"{'id':<8} {'detect':>7} {'ack':>5} {'mitigate':>9} {'resolve':>8}   (minutes)")
for row in incidents:
    s, d, a, m, r = times(row)
    starts.append(s)
    ttd.append(minutes(s, d)); tta.append(minutes(d, a))
    ttm.append(minutes(s, m)); ttr.append(minutes(s, r))
    print(f"{row[0]:<8} {ttd[-1]:>7.0f} {tta[-1]:>5.0f} {ttm[-1]:>9.0f} {ttr[-1]:>8.0f}")

print()
for name, vals in [("MTTD (start -> alert)", ttd), ("MTTA (alert -> ack)", tta),
                   ("MTTM (start -> users OK)", ttm), ("MTTR (start -> resolved)", ttr)]:
    print(f"{name:<26} mean {mean(vals):6.1f} min   median {median(vals):6.1f} min")

gaps = [minutes(a, b) / 60 / 24 for a, b in zip(starts, starts[1:])]
print(f"\nMTBF (start to next start): {mean(gaps):.1f} days over {len(gaps)} gaps")
worst = incidents[ttm.index(max(ttm))][0]
print(f"Note: {worst} alone pulls the mean far above the median. One bad night moves MTTx a lot.")
```

What you'll see: the mean time to mitigate is about 68 minutes, but the median is 22 minutes. One long night (INC-103) pulls the average up a lot. Try deleting that row and run it again.

### The limits of MTTx

- **Too few incidents.** With 5 or 10 incidents a quarter, the average jumps up and down by chance. A Google report, [Incident Metrics in SRE](https://sre.google/resources/practices-and-processes/incident-metrics-in-sre/), shows with simulations that MTTR-style averages are poorly suited for decisions or trends about production incidents.
- **Incidents are not alike.** A 5-minute blip and a 6-hour regional outage are both "one incident". Their average means little.
- **Definitions differ.** Does "R" stop at mitigated or resolved? Did detection start at the first error or at the first alert? Compare numbers only when the definitions match.
- **People game targets.** If MTTR is a target, incidents get closed too early or not declared at all. That hides problems instead of fixing them.

Better things to watch alongside (or instead of) MTTx:

- **SLOs and error budget** used per month: the user's view of reliability.
- **How each incident was detected**: by an alert or by a customer?
- **Repeat incidents**: did the same contributing factor show up again?
- **Action items done** on time, in %.
- **Incident load**: how many pages and hours of incident work per on-call shift.

## Practice: game days and drills

> **In simple words:** Teams that practice respond much better. Practice the process (roles, updates, rollback) when nothing is broken, so it feels normal when something is. Start with talking through a scenario, then move to breaking things on purpose in a safe way.

| Exercise | What happens | Good for | Effort |
|---|---|---|---|
| **Tabletop exercise** | A facilitator describes a made-up incident step by step. The team says what they would do | New teams, testing the process and templates | 1 hour, no risk |
| **Wheel of Misfortune** | Role-play from the Google SRE book: someone replays an old incident, a "victim" plays on-call and asks questions, the game master answers what they would see | Training new on-call engineers | 1 hour, no risk |
| **Game day** | Break something on purpose in staging (or production, with guardrails) and respond for real | Testing alerts, runbooks and failover | Half a day, some risk |
| **Disaster recovery test** | Restore a backup, fail over a database or a region for real | Proving that your recovery plan works | A day, planned carefully |

Game days and chaos experiments are covered in [Reliability Engineering: Advanced](#/tool/sre-reliability).

### How to run a tabletop exercise

1. **Pick a scenario** from a real past incident or a likely risk: "checkout errors after a deploy", "the database disk is full", "an AZ is down".
2. **Assign roles** for the drill: IC, ops lead, comms lead, scribe. Give the IC role to someone who has never done it.
3. **The facilitator reveals facts** step by step: "At 14:07 you get this page. What do you do?" "The logs show this. Now what?"
4. **Do the real actions on paper**: write the declaration message, the first status page update, the rollback command.
5. **Stop after 45 minutes** and discuss: what was unclear, which runbook was missing, which permission nobody had.
6. **Create action items** from the drill, just like from a real incident.

> **Tip:** Track who has been IC in a drill. A healthy team has many people who can lead an incident, not one hero who is called every time.

## Lab: run a practice incident

> **In simple words:** Practice time: write your severity table, break a small app on a local cluster, run the incident with roles and updates, then write a short postmortem and compute your metrics.

You need Docker, kind and kubectl (all ready on the [Practice lab](#/lab) machine). Work with 2 or 3 people if you can, so you can take different roles.

1. **Write your severity table.** Copy the SEV1 to SEV4 table from this guide and replace the examples with examples from your own product.
2. **Prepare the room.** Create a channel template (name format, pinned message with the declaration format) and save the update and status page templates where you can find them fast.
3. **Start a healthy app** on a local cluster:

```bash
kind create cluster --name incident-lab
kubectl create deployment web --image=nginx:1.27 --replicas=3
kubectl rollout status deployment/web
```

4. **Break it with a bad change** (one person does this without telling the others which change):

```bash
kubectl set image deployment/web nginx=nginx:this-tag-does-not-exist
kubectl get pods -w        # new pods show ErrImagePull / ImagePullBackOff
```

Notice that the old pods keep running: a rolling update only replaces old pods when new ones are ready. Discuss why this protects users.

5. **Run the incident.** The "on-call" declares it, becomes IC and assigns an ops lead and a comms lead. The ops lead finds the change with `kubectl rollout history deployment/web` and `kubectl describe deployment web`, announces the rollback, then runs `kubectl rollout undo deployment/web`. The comms lead posts at least an Investigating and a Resolved message. The scribe writes every step with a time.
6. **Write a 1-page postmortem** with the template: summary, timeline, at least three contributing factors, and three action items with owners.
7. **Compute your metrics.** Put your own timestamps into the MTTx script above and run it.
8. **Clean up:** `kind delete cluster --name incident-lab`.

### Cheat sheet

| Task | How |
|---|---|
| Decide if it's an incident | Users hurt (or soon), second team needed, customer-visible, or not fixed after an hour? Declare |
| Declare | Severity, short impact, IC name, channel, next update time |
| First questions | What do users see? Since when? What changed? How many? Getting worse? |
| Roles | IC leads, ops lead fixes, comms lead talks, scribe writes the timeline |
| First goal | Mitigate: roll back, flag off, fail over, scale, drain, degrade |
| Roll back a Deployment | `kubectl rollout undo deployment/<name> -n <ns>` (GitOps: revert in Git) |
| See what changed | `kubectl rollout history deployment/<name> -n <ns>`, deploy and config history |
| Internal update | Status, impact, cause, doing now, help needed, next update, who's who |
| Status page stages | Investigating → Identified → Monitoring → Resolved |
| Resolve | Normal for 30 to 60 minutes, nothing temporary left without a ticket |
| Postmortem | Draft within about 5 working days, blameless, timeline, contributing factors, action items |
| Action items | Specific, one owner, ticket, priority, due date, reviewed every week or two |
| Metrics | MTTD, MTTA, MTTM, MTTR, MTBF: define them, look at medians, don't make them targets |
| Practice | Tabletop, Wheel of Misfortune, game days, disaster recovery tests |
