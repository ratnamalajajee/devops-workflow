# Dynatrace

Dynatrace is a SaaS observability platform. You install **one agent** on each host, and it finds your processes and services by itself, traces every request and sends everything to one data store. Its AI then turns a storm of alerts into **one problem with a root cause**, and Workflows send that problem to the right people. This guide explains every part in easy words, using the ShopNow `shop` app (`checkout` and `payments-api` on Kubernetes) as the example.

> **Note:** This guide is written for the **latest Dynatrace** (SaaS with Grail, DQL and apps such as Notebooks, Dashboards, Problems and Kubernetes), **Dynatrace Operator 1.11** and the DynaKube API **`dynatrace.com/v1beta6`**, as of December 2026. Dynatrace renames things often. In early 2026 the AI called **Davis AI** became **Dynatrace Intelligence**, but single alerts are still called **Davis events**. Pages and blog posts marked *Dynatrace Classic* use older menus and names.

> **Tip:** New to SLIs, SLOs and error budgets? Read [SRE Basics](#/tool/sre-basics) first. To practice, Dynatrace has a free trial and a public demo environment (the Playground), both linked from [What is Dynatrace](https://docs.dynatrace.com/latest/adopt/what-is-dynatrace). For the Kubernetes parts you need a real cluster: the [EKS cluster guide](#/tool/eks-cluster) builds one.

## Start here: Dynatrace in simple words

> **In simple words:** Dynatrace watches your whole system for you. One agent on each server finds every app and draws a live map of who calls whom. When something breaks, Dynatrace does not send you fifty alerts. It sends **one problem** that says what broke first and what it affects.

### Watch how it works

```svg Watch it work: OneAgent finds the shop services and builds the Smartscape map, every request becomes a trace, the database slows down, Dynatrace Intelligence turns three symptoms into one problem with the database as the root cause, a Workflow notifies on-call, and the problem closes after the fix. The animation loops.
<svg viewBox="0 0 600 410" role="img" data-anim="dynatrace" data-dur="43.35" data-starts="0 4.76 9.35 14.45 19.04 24.14 29.24 34 38.59" aria-label="Animated Dynatrace workflow for the ShopNow app on Kubernetes. Install once, see everything: the Dynatrace Operator runs OneAgent on every node. OneAgent finds the checkout service, payments-api and the orders database by itself. It sends what it found to Dynatrace, where Grail stores the data and Smartscape links checkout to payments-api to the database. Every checkout request becomes a trace: checkout calls payments-api, which calls the database, and OneAgent sends the trace to Dynatrace. Many alerts, one problem: a bad query makes the database slow and its CPU jumps to 95 percent. Soon checkout is slow and payments-api returns errors, so three anomalies appear. Dynatrace Intelligence follows the Smartscape links, sees that all three sit on one call path, and opens one problem in the Problems app with the database as the root cause. Notify and fix: the problem trigger starts a Workflow that posts to Slack and pages the on-call engineer. On-call rolls back the bad query, the database is fast again and the symptoms stop. When all its events have ended, the problem closes and the Workflow posts that it is resolved.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<rect x="8" y="8" width="298" height="246" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
<rect x="316" y="8" width="276" height="246" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
<polyline points="84,65 84,141 84,217" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="231,141 84,65" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="231,141 84,141" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="231,141 84,217" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="231,141 310,141 310,62 390,62" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="390,62 390,147" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="390,147 524,147" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<polyline points="524,147 524,220 524,290" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="524,290 84,290 84,217" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<rect x="14" y="14" width="167.3" height="16" rx="5" class="dg-box"/><text x="18" y="24" font-size="11" class="dg-muted">Kubernetes · namespace shop</text>
<rect x="322" y="14" width="102.4" height="16" rx="5" class="dg-box"/><text x="326" y="24" font-size="11" class="dg-muted">Dynatrace (SaaS)</text>
<g><rect x="20" y="36" width="128" height="58" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0" keyTimes="0;0.1098;0.2157;0.3333;0.4392;0.5569" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="24" y="40" width="120" height="50" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="84" y="61.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">checkout</text><text x="84" y="77" text-anchor="middle" font-size="11" class="dg-muted">starts an order</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4392;0.7843" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="24" y="40" width="120" height="50" rx="9" fill="#d97706"/><text x="84" y="69.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">slow: 4 s</text></g></g>
<g><rect x="20" y="112" width="128" height="58" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0" keyTimes="0;0.1098;0.2157;0.3333;0.4392;0.5569" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="24" y="116" width="120" height="50" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="84" y="137.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">payments-api</text><text x="84" y="153" text-anchor="middle" font-size="11" class="dg-muted">charges the card</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4392;0.7843" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="24" y="116" width="120" height="50" rx="9" fill="#e11d48"/><text x="84" y="145.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">errors: 12%</text></g></g>
<g><rect x="20" y="188" width="128" height="58" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0" keyTimes="0;0.1098;0.2157;0.5569;0.7843;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="24" y="192" width="120" height="50" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="84" y="213.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">database</text><text x="84" y="229" text-anchor="middle" font-size="11" class="dg-muted">orders DB</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3333;0.7843" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="24" y="192" width="120" height="50" rx="9" fill="#d97706"/><text x="84" y="221.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">slow · CPU 95%</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.7843" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="24" y="192" width="120" height="50" rx="9" fill="#059669"/><text x="84" y="221.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">fast again</text></g></g>
<g><rect x="166" y="96" width="130" height="90" rx="12" fill="#1496ff" fill-opacity=".18" stroke="#1496ff" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.3333" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="170" y="100" width="122" height="82" rx="9" class="dg-box" stroke="#1496ff" stroke-width="2.2"/><text x="231" y="130" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">OneAgent</text><text x="231" y="145.5" text-anchor="middle" font-size="11" class="dg-muted">1 per node</text><text x="231" y="160.5" text-anchor="middle" font-size="11" class="dg-muted">finds + traces</text></g>
<g><rect x="324" y="30" width="132" height="64" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.1098;0.3333;0.5569;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="328" y="34" width="124" height="56" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="390" y="58.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Grail</text><text x="390" y="74" text-anchor="middle" font-size="11" class="dg-muted">data + Smartscape</text></g>
<g><rect x="324" y="112" width="132" height="70" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4392;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="328" y="116" width="124" height="62" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="390" y="135" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Dynatrace</text><text x="390" y="152" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Intelligence</text><text x="390" y="167.5" text-anchor="middle" font-size="11" class="dg-muted">root cause AI</text></g>
<rect x="466" y="116" width="116" height="62" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.5569" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="462" y="112" width="124" height="70" rx="12" fill="#e11d48" fill-opacity=".18" stroke="#e11d48" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.5569;0.7843;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="466" y="116" width="116" height="62" rx="9" class="dg-box" stroke="#e11d48" stroke-width="2.2"/><text x="524" y="143.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Problems app</text><text x="524" y="159" text-anchor="middle" font-size="11" class="dg-muted">one problem</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5569;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="466" y="116" width="116" height="62" rx="9" fill="#d97706"/><text x="524" y="151.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Root cause: DB</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="466" y="116" width="116" height="62" rx="9" fill="#059669"/><text x="524" y="151.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Closed</text></g></g>
<rect x="466" y="196" width="116" height="48" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="462" y="192" width="124" height="56" rx="12" fill="#db2777" fill-opacity=".18" stroke="#db2777" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.6745;0.7843;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="466" y="196" width="116" height="48" rx="9" class="dg-box" stroke="#db2777" stroke-width="2.2"/><text x="524" y="216.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Workflows</text><text x="524" y="232" text-anchor="middle" font-size="11" class="dg-muted">notify + act</text></g>
<rect x="466" y="266" width="116" height="48" rx="22" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><rect x="462" y="262" width="124" height="56" rx="25" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/></rect><rect x="466" y="266" width="116" height="48" rx="22" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="524" y="286.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">On-call</text><text x="524" y="302" text-anchor="middle" font-size="11" class="dg-muted">Slack · PagerDuty</text></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0066;0.0439" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L84,65" keyPoints="0;0;1;1" keyTimes="0;0.0066;0.0439;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0329;0.0681" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L84,141" keyPoints="0;0;1;1" keyTimes="0;0.0329;0.0681;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0571;0.0944" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L84,217" keyPoints="0;0;1;1" keyTimes="0;0.0571;0.0944;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1162;0.2009" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L310,141 L310,62 L390,62" keyPoints="0;0;1;1" keyTimes="0;0.1162;0.2009;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2227;0.2745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M84,65 L84,141 L84,217" keyPoints="0;0;1;1" keyTimes="0;0.2227;0.2745;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2804;0.3216" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L310,141 L310,62 L390,62" keyPoints="0;0;1;1" keyTimes="0;0.2804;0.3216;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3397;0.4339" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M84,65 L84,141 L84,217" keyPoints="0;0;1;1" keyTimes="0;0.3397;0.4339;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4439;0.4745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L310,141 L310,62 L390,62" keyPoints="0;0;1;1" keyTimes="0;0.4439;0.4745;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4769;0.5039" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M390,62 L390,147" keyPoints="0;0;1;1" keyTimes="0;0.4769;0.5039;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4933;0.5216" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M390,62 L390,147" keyPoints="0;0;1;1" keyTimes="0;0.4933;0.5216;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5098;0.5404" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M390,62 L390,147" keyPoints="0;0;1;1" keyTimes="0;0.5098;0.5404;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5639;0.6039" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M390,62 L390,147" keyPoints="0;0;1;1" keyTimes="0;0.5639;0.6039;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6133;0.658" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M390,147 L524,147" keyPoints="0;0;1;1" keyTimes="0;0.6133;0.658;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6811;0.7689" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M524,147 L524,220 L524,290" keyPoints="0;0;1;1" keyTimes="0;0.6811;0.7689;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7907;0.8754" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M524,290 L84,290 L84,217" keyPoints="0;0;1;1" keyTimes="0;0.7907;0.8754;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8946;0.9275" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M231,141 L310,141 L310,62 L390,62" keyPoints="0;0;1;1" keyTimes="0;0.8946;0.9275;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9385;0.989" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><animateMotion path="M524,147 L524,220 L524,290" keyPoints="0;0;1;1" keyTimes="0;0.9385;0.989;1" calcMode="linear" dur="43.35s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,334.5) scale(.8)"><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="338">request / trace</text><g transform="translate(138.2,334.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="149.6" y="338">discover / map</text><g transform="translate(250.4,334.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="261.8" y="338">data</text><g transform="translate(306.6,334.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="318" y="338">anomaly / problem</text><g transform="translate(437.2,334.5) scale(.8)"><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g><text x="450.2" y="338">notification</text><g transform="translate(539.8,334.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="551.2" y="338">fix</text></g>
<rect x="12" y="350" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="350" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="43.35s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1098" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#1496ff"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="373" font-size="14" font-weight="800" fill="#1496ff">OneAgent starts on every node</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Install once, see everything · 1/9</text><text x="60" y="394" font-size="12.5" class="dg-text">It finds checkout, payments-api and the database by itself. No code change.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1098;0.2157" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#1496ff"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="373" font-size="14" font-weight="800" fill="#1496ff">It builds the Smartscape map</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Install once, see everything · 2/9</text><text x="60" y="394" font-size="12.5" class="dg-text">OneAgent sends what it found. Smartscape links each service to what it calls.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2157;0.3333" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#1496ff"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="373" font-size="14" font-weight="800" fill="#1496ff">Every request becomes a trace</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Install once, see everything · 3/9</text><text x="60" y="394" font-size="12.5" class="dg-text">checkout calls payments-api, which calls the DB. Each hop is one span.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3333;0.4392" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#d97706"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="373" font-size="14" font-weight="800" fill="#d97706">The database slows down</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Many alerts, one problem · 4/9</text><text x="60" y="394" font-size="12.5" class="dg-text">A bad query makes the orders DB slow. Its CPU jumps to 95%.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4392;0.5569" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#d97706"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="373" font-size="14" font-weight="800" fill="#d97706">Many symptoms appear</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Many alerts, one problem · 5/9</text><text x="60" y="394" font-size="12.5" class="dg-text">Checkout is slow, payments-api fails, DB CPU is high: 3 anomalies.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5569;0.6745" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#d97706"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="373" font-size="14" font-weight="800" fill="#d97706">Dynatrace Intelligence groups them</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Many alerts, one problem · 6/9</text><text x="60" y="394" font-size="12.5" class="dg-text">All 3 sit on one call path in Smartscape. One problem, root cause: the DB.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6745;0.7843" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#059669"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="373" font-size="14" font-weight="800" fill="#059669">A Workflow notifies on-call</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Notify and fix · 7/9</text><text x="60" y="394" font-size="12.5" class="dg-text">The problem trigger runs a Workflow: a Slack post and a PagerDuty page.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7843;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#059669"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="373" font-size="14" font-weight="800" fill="#059669">The fix lands</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Notify and fix · 8/9</text><text x="60" y="394" font-size="12.5" class="dg-text">On-call rolls back the bad query. The DB is fast again and symptoms stop.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8902" calcMode="discrete" dur="43.35s" repeatCount="indefinite"/><circle cx="36" cy="378" r="14" fill="#059669"/><text x="36" y="383" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="373" font-size="14" font-weight="800" fill="#059669">The problem closes</text><text x="578" y="373" text-anchor="end" font-size="10.5" class="dg-muted">Notify and fix · 9/9</text><text x="60" y="394" font-size="12.5" class="dg-text">All its events have ended, so the problem closes. The Workflow posts RESOLVED.</text></g>
</svg>
```

```steps
#1496ff | Install once, see everything | OneAgent starts on every node | It finds checkout, payments-api and the database by itself. No code change.
#1496ff | Install once, see everything | It builds the Smartscape map | OneAgent sends what it found. Smartscape links each service to what it calls.
#1496ff | Install once, see everything | Every request becomes a trace | checkout calls payments-api, which calls the DB. Each hop is one span.
#d97706 | Many alerts, one problem | The database slows down | A bad query makes the orders DB slow. Its CPU jumps to 95%.
#d97706 | Many alerts, one problem | Many symptoms appear | Checkout is slow, payments-api fails, DB CPU is high: 3 anomalies.
#d97706 | Many alerts, one problem | Dynatrace Intelligence groups them | All 3 sit on one call path in Smartscape. One problem, root cause: the DB.
#059669 | Notify and fix | A Workflow notifies on-call | The problem trigger runs a Workflow: a Slack post and a PagerDuty page.
#059669 | Notify and fix | The fix lands | On-call rolls back the bad query. The DB is fast again and symptoms stop.
#059669 | Notify and fix | The problem closes | All its events have ended, so the problem closes. The Workflow posts RESOLVED.
```

### The problem Dynatrace solves

Modern apps have many small services, containers that come and go, and many teams. With classic monitoring you get:

- An agent or exporter to set up for every technology, and dashboards to build by hand.
- Separate tools for metrics, logs and traces, which you connect in your head at 3 a.m.
- An **alert storm**: one slow database makes checkout slow, payment calls fail and CPU graphs red. Each fires its own alert, and you must guess which one is the cause.

Dynatrace's answer:

- **Install once, see everything.** OneAgent discovers processes and services and adds tracing to them automatically.
- **One place for all data.** Metrics, logs, traces, events and the dependency map all live in **Grail**, and one language, **DQL**, queries all of them.
- **One problem per incident.** **Dynatrace Intelligence** uses the dependency map to group related alerts and point to the root cause.

### A real-life comparison

Think of a hospital. Classic monitoring is like a separate alarm on every machine: heart rate, oxygen, blood pressure. When a patient gets worse, ten alarms ring at once and nobody knows where to start.

Dynatrace is like an experienced doctor who knows how the body is connected. She hears the same ten alarms, knows that the lungs feed oxygen to the heart, and says: "This is one problem. The cause is the lungs. Treat that first." **OneAgent** is the nurse who connects every sensor when the patient arrives, **Smartscape** is the doctor's map of the body, and **Dynatrace Intelligence** is the doctor's reasoning.

### How it works

```flow
🔎 | OneAgent discovers | One agent per host (on Kubernetes, one per node) finds processes and services and adds tracing automatically
🗄️ | Grail stores | Metrics, logs, traces (spans), events and the Smartscape map all go to one data store
🧠 | Dynatrace Intelligence analyzes | It learns what "normal" looks like, spots anomalies (Davis events) and groups them into problems with a root cause
🚨 | Workflows act | A problem trigger posts to Slack, sends email, pages on-call in PagerDuty, opens a ticket or runs a fix
✅ | The problem closes | When all its events have ended, the problem closes and the workflow can post "resolved"
↻ All the time: new hosts, pods and services are found and added to the map without any config change
```

### Key words

| Word | Simple meaning |
|---|---|
| **Environment** | Your own Dynatrace space, with an ID like `abc12345`. Its API address is `https://<environment-id>.live.dynatrace.com/api` |
| **OneAgent** | The one agent you install per host. It finds processes, collects metrics and logs, and traces requests |
| **Code module** | The part of OneAgent that loads inside an app process (Java, Node.js, .NET, Go…) to trace it |
| **ActiveGate** | A gateway in your network. It forwards agent data and calls APIs (like the Kubernetes API) for you |
| **Dynatrace Operator** | A Kubernetes operator that installs and updates OneAgent and ActiveGate in a cluster |
| **DynaKube** | The custom resource (a YAML file) that tells the Operator what to monitor and how |
| **Smartscape** | The live map of hosts, processes, services and the links between them |
| **PurePath** | Dynatrace's name for its distributed traces, with code-level detail |
| **Grail** | The data store for everything: logs, metrics, spans, events and the topology |
| **DQL** | Dynatrace Query Language: `fetch logs \| filter … \| summarize …` |
| **Davis event** | One detected anomaly, like "response time degradation on checkout" |
| **Problem** | A group of related Davis events that share one root cause, plus their impact |
| **Dynatrace Intelligence** | The AI layer (formerly Davis AI): baselines, root cause, forecasts and the chat assistant Dynatrace Assist |
| **Workflow** | An automation: a trigger (like "a problem opened") plus tasks (like "send a Slack message") |

### Check yourself

1. Your database slows down and you get one notification instead of ten. Which part of Dynatrace made that happen, and what did it use?
2. What is the difference between a Davis event and a problem?
3. Why do you usually not change your app's code to get traces from OneAgent?

> **Tip:** Answers: 1) Dynatrace Intelligence. It used the Smartscape map of dependencies (and the timing of the alerts) to group the anomalies into one problem. 2) A Davis event is one anomaly on one thing. A problem groups the related events that share one root cause. 3) OneAgent finds the processes and loads its code modules into them automatically. You only restart the processes (or pods) once.

## The big picture: how Dynatrace fits together

> **In simple words:** Data comes in (from OneAgent, OpenTelemetry or cloud APIs), gets cleaned on the way (OpenPipeline) and lands in one store (Grail). Every app, the AI and the automation then read from that same store.

```text
 OneAgent (per host/node) ────┐
 OpenTelemetry SDK/Collector ─┼─ HTTPS ─▶ OpenPipeline: parse, mask, enrich, route
 APIs read by ActiveGate ─────┘                     ▼
                                Grail: logs · metrics · spans · events · Smartscape
                                                    ▼
                                Dynatrace Intelligence: baselines, problems, root cause
                                                    ▼
                                Apps: Problems · Kubernetes · Logs · Notebooks · Workflows…
```

You work in **apps**. These are the ones this guide uses:

| App | Use it to |
|---|---|
| **Fleet Management** | Install OneAgents and ActiveGates and see their health |
| **Kubernetes** | See clusters, nodes, namespaces and workloads, with their health and alerts |
| **Services** and **Distributed Tracing** | See each service's requests, errors and response time, and open single traces |
| **Logs** | Search and analyze logs |
| **Smartscape** | Explore the live map of everything and how it's connected |
| **Problems** | See detected problems, their root cause and impact |
| **Notebooks** and **Dashboards** | Write DQL, build charts, share investigations |
| **Anomaly Detection** | Create your own alerts ("custom alerts") on any DQL query |
| **Service-Level Objectives** and **Site Reliability Guardian** | Track SLOs and check releases against objectives |
| **Workflows** | Automate: notify, open tickets, run fixes |

A few more facts:

- **SaaS or Managed.** This guide uses SaaS (Dynatrace runs it for you). *Dynatrace Managed* is the self-hosted version, and many Managed pages still use the Classic setup.
- **Addresses.** The address in your browser contains `.apps.`. API calls and OpenTelemetry exports use `https://<environment-id>.live.dynatrace.com/...` instead, **without** `.apps.`.
- **Dynatrace Assist** is the built-in AI chat. It can turn a question in plain English into DQL, explain a query, and summarize a problem. Always read the query it writes before you trust the answer.

### Reading older tutorials

| You may see (older) | Today |
|---|---|
| **Davis AI**, "Davis problems" | **Dynatrace Intelligence**. Problems are still stored in Grail as `dt.davis.problems`, and single alerts are still *Davis events* |
| **Davis CoPilot** | **Dynatrace Assist** (permission names still start with `davis-copilot:`) |
| "Davis Anomaly Detection" app, "anomaly detector" | **Anomaly Detection** app, **custom alert** |
| Download OneAgent from **Discovery & Coverage** | **Fleet Management** > **Install** > **OneAgent** |
| "PaaS token" | An access token with the `InstallerDownload` scope, or a **platform token** |
| DynaKube `classicFullStack` | `cloudNativeFullStack` (classic full-stack is deprecated) |
| DynaKube `v1beta1` to `v1beta4` | `v1beta6` (Operator 1.8+) or `v1beta5`. The Operator converts older versions it still knows, but newer Operators drop them (`v1beta4` is gone after Operator 1.10), so update your YAML |

## OneAgent: install once, see everything

> **In simple words:** OneAgent is one program per host. After you install it, it finds every process, works out which ones are web servers, databases or Java apps, and starts measuring and tracing them. No config file per app.

What one OneAgent does on a host:

- Collects **host metrics**: CPU, memory, disks, network.
- **Discovers every process** and groups them (for example "all `payments-api` processes").
- **Instruments** supported processes automatically by loading code modules into them. New processes are instrumented automatically too.
- **Traces requests** from service to service (PurePath) and finds **services** from those traces.
- Collects **logs** (when log monitoring is on) and reports **process crashes**.
- Adds the **Real User Monitoring** JavaScript to the HTML pages your web servers send, so you see the user's side too.

```flow
📦 | Install OneAgent | One command on a host, or the Dynatrace Operator on Kubernetes
🔎 | Discover | It lists every process: nginx, java checkout.jar, node payments-api, postgres
🧩 | Instrument | It loads code modules into supported processes after their next restart
🗺️ | Map | Services and their calls appear in Smartscape, linked to processes and hosts
📈 | Learn normal | Dynatrace Intelligence builds baselines for response time, errors and load
↻ A new process or a new pod? It is found and added automatically
```

### Monitoring modes

You choose how deep OneAgent goes on each host. Deeper means more data and more cost.

| Mode | What you get | Installer value |
|---|---|---|
| **Full-Stack Monitoring** (default) | Everything: host, processes, disks, network, **tracing and code-level detail** | `fullstack` |
| **Infrastructure Monitoring** | Host, process details, disk, network and memory analysis. **No tracing** | `infra-only` |
| **Foundation & Discovery** | The lightest: topology discovery and basic host health (host, file systems, OS services) | `discovery` |

> **Tip:** Use Full-Stack on hosts that run your own services, like `checkout`. Use Infrastructure or Discovery on hosts where you only care that the machine is healthy, such as a build server.

### Install OneAgent on a Linux host

You need permission to download and install OneAgent, root access to start the installer, at least 256 MB of free memory, and outbound HTTPS from the host to Dynatrace (or to an ActiveGate, see the next step).

1. Open **Fleet Management** and select **Install** > **OneAgent**.
2. Choose **Host based**, deployment type **Linux**, your CPU architecture (`x86`, `ARM` (including AWS Graviton), `s390` or `PowerPC (LE)`) and a monitoring mode.
3. Select **Generate token**. This creates a token that can **only download installers** and is valid for **24 hours**.
4. Optionally set a network zone, a **host group**, tags and properties.
5. Copy the three commands the wizard shows and run them on the host: **download**, **verify signature**, **install**.

The install command looks like this. You can add options at the end:

```bash
# 1) Download: paste the wget command from the wizard
#    (it contains your environment address and the 24-hour token).
# 2) Verify: paste the "Verify signature" command from the wizard.
# 3) Install as root (Ubuntu). On RHEL use: su -c '/bin/sh Dynatrace-OneAgent-Linux-<version>.sh'
sudo /bin/sh Dynatrace-OneAgent-Linux-<version>.sh \
  --set-host-group=shop-prod \
  --set-monitoring-mode=fullstack
```

The installer puts OneAgent in `/opt/dynatrace/oneagent`, creates a `oneagent` service and a login-less user `dtuser` (parts that don't need root run as this user), checks the connection to Dynatrace, and sets things up so OneAgent can load into processes and report crashes. Root is only needed to **start** the install.

Check it:

```bash
systemctl status oneagent
cd /opt/dynatrace/oneagent/agent/tools
sudo ./oneagentctl --version
sudo ./oneagentctl --get-host-group        # shop-prod
sudo ./oneagentctl --get-monitoring-mode   # fullstack
```

What you'll see: within a few minutes the host appears in **Fleet Management** and in **Infrastructure & Operations**, with its processes listed.

> **Warning:** Processes that were **already running** are only monitored deeply after a **restart**. Restart your app services (for example `sudo systemctl restart checkout`) in a quiet moment. Until then you see the host and process metrics, but no traces from those processes.

> **Note:** Host group names may contain only letters, numbers, `-`, `_` and `.`, must not start with `dt.` and can be 100 characters long. To change it later, run `oneagentctl --set-host-group=<name> --restart-service`, then restart the monitored apps. To remove OneAgent, run `sudo /opt/dynatrace/oneagent/agent/uninstall.sh`.

## ActiveGate: the gateway in your network

> **In simple words:** ActiveGate is a small Dynatrace program that runs inside your network. Agents can send their data through it instead of each one going out to the internet, and it can collect data by calling APIs where you can't install an agent.

ActiveGate has a few jobs:

| Job | Example |
|---|---|
| **Route OneAgent traffic** | 300 hosts in a closed network send data to one ActiveGate. Only that ActiveGate needs a firewall rule to Dynatrace |
| **Monitor through APIs** | Read the Kubernetes API, VMware, SNMP devices, databases (with extensions) and some cloud services |
| **Run synthetic monitors** | Test your website from your own network (a private location) |
| **Accept data** | Receive OpenTelemetry (OTLP) data or API calls close to your apps |

For SaaS you only need an **Environment ActiveGate**. (A *Cluster ActiveGate* is a Dynatrace Managed thing.) You can install it on a Linux or Windows host from **Fleet Management** > **Install** > **ActiveGate**, or run it as a container.

| Situation | Do you need an ActiveGate? |
|---|---|
| A few hosts that can reach Dynatrace over HTTPS | No, OneAgent connects directly |
| Many hosts behind one firewall exit, or no internet access | Yes, for routing |
| Kubernetes | Yes. The Dynatrace Operator creates one for you |
| Devices or software where you can't install OneAgent | Yes, to run extensions that call their APIs |

On Kubernetes the ActiveGate runs as a pod called `dynakube-activegate-0`. Its **capabilities** decide its jobs: `routing` (forward agent data) and `kubernetes-monitoring` (read the Kubernetes API) are the usual pair.

## Kubernetes with the Dynatrace Operator

> **In simple words:** On Kubernetes you don't install OneAgent by hand. You install the Dynatrace Operator with Helm, give it two tokens, and apply one YAML file called a DynaKube. The Operator then runs OneAgent on every node, starts an ActiveGate, and adds tracing to your pods as they start.

New to pods, namespaces and Helm? Read the [Kubernetes guide](#/tool/kubernetes) first.

### Pick how much to monitor

| Option | What you get | In the DynaKube | Billed by |
|---|---|---|---|
| **Kubernetes platform monitoring** | Clusters, nodes, workloads, Kubernetes events and metrics. No app traces | Only an `activeGate` with `kubernetes-monitoring` | Number of pods |
| **+ Application observability** | Also traces and code-level detail inside your app containers. No host monitoring | `oneAgent.applicationMonitoring` | Pods, plus container-hours (or container memory) |
| **+ Full-Stack monitoring** | Also host, process, disk and network monitoring of the nodes | `oneAgent.cloudNativeFullStack` | Total host memory (GiB-hours) |

There is also `oneAgent.hostMonitoring` (only the nodes, no app injection). The old `classicFullStack` mode is deprecated.

> **Note:** On **EKS with Bottlerocket** nodes (and on GKE Autopilot), Full-Stack is not available. Use Application observability there.

### What the Operator runs

| Pod | Its job |
|---|---|
| `dynatrace-operator-…` | Reads your DynaKube and creates and updates everything else |
| `dynatrace-webhook-…` | Checks DynaKube YAML, converts older API versions, and **injects** OneAgent code modules into new pods |
| `dynatrace-oneagent-csi-driver-…` (one per node) | Stores the OneAgent files on each node so all pods can share them. Not needed if you use image volumes |
| `dynakube-oneagent-…` (one per node) | OneAgent for the node itself (Full-Stack only) |
| `dynakube-activegate-0` | Routes data to Dynatrace and reads the Kubernetes API |

### The two tokens

| Token | Used for | Secret key |
|---|---|---|
| **Operator token** | Lets the Operator manage the OneAgent and ActiveGate lifecycle and read settings | `apiToken` |
| **Data Ingest token** | Sends extra metrics, logs and traces from the cluster | `dataIngestToken` |

The easiest way to get both: open the **Kubernetes** app, select **Add cluster**, and follow the steps. **Generate token** creates the tokens (platform tokens, which need Operator 1.10+), and **Download dynakube.yaml** gives you a file with the DynaKube **and** a Secret holding the tokens. To create them by hand, use a service user with the **Kubernetes Operator** and **Kubernetes Ingest** policies; the [tokens page](https://docs.dynatrace.com/latest/ingest/setup-on-k8s/deployment/tokens-permissions) lists the exact scopes.

> **Warning:** The downloaded `dynakube.yaml` contains real tokens. Never commit it to Git. Keep the DynaKube in Git and create the Secret separately, by hand or with a secrets tool.

### Install step by step

You need `kubectl` connected to the cluster with enough rights (cluster-admin is easiest), Helm 3, and outbound HTTPS from the `dynatrace` namespace to your environment.

**1. Install the Operator with Helm.** The chart comes from an OCI registry, so there is no `helm repo add`:

```bash
helm install dynatrace-operator oci://public.ecr.aws/dynatrace/dynatrace-operator \
  --create-namespace \
  --namespace dynatrace \
  --atomic

kubectl -n dynatrace wait pod --for=condition=ready \
  --selector=app.kubernetes.io/name=dynatrace-operator,app.kubernetes.io/component=webhook \
  --timeout=300s
```

> **Note:** With Helm 4, use `--rollback-on-failure` instead of `--atomic`. Without Helm, apply the release manifest: `kubectl create namespace dynatrace`, then `kubectl apply -f https://github.com/Dynatrace/dynatrace-operator/releases/download/v1.11.0/kubernetes-csi.yaml`. On Kubernetes 1.35+ the docs recommend **image volumes** instead of the CSI driver: add `--set "csidriver.enabled=false"` to the Helm command and the annotation `feature.dynatrace.com/mount-code-modules-via-image-volume: 'true'` to the DynaKube.

**2. Create the Secret with the two tokens.** The Operator looks for a Secret with the **same name as the DynaKube** (here `dynakube`), unless you set `spec.tokens`:

```bash
kubectl -n dynatrace create secret generic dynakube \
  --from-literal="apiToken=<OPERATOR_TOKEN>" \
  --from-literal="dataIngestToken=<DATA_INGEST_TOKEN>"
```

**3. Write the DynaKube.** This is the docs' cloud-native full-stack sample, with two changes for ShopNow: tracing is injected only into the `shop` namespace, and container logs are collected.

```yaml
apiVersion: dynatrace.com/v1beta6
kind: DynaKube
metadata:
  name: dynakube              # the Secret with the same name holds the tokens
  namespace: dynatrace
spec:
  # API address of your environment, with /api at the end (no ".apps.")
  apiUrl: https://<ENVIRONMENTID>.live.dynatrace.com/api

  # Add Kubernetes names and labels to logs, metrics and spans
  metadataEnrichment:
    enabled: true

  oneAgent:
    cloudNativeFullStack:
      # Inject code modules only into pods in the "shop" namespace.
      # (OneAgent still runs on every node to monitor the node itself.)
      namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: shop
      tolerations:
        - effect: NoSchedule
          key: node-role.kubernetes.io/control-plane
          operator: Exists

  activeGate:
    capabilities:
      - routing                # forward OneAgent data
      - kubernetes-monitoring  # read the Kubernetes API
    resources:
      requests:
        cpu: 500m
        memory: 512Mi
      limits:
        cpu: 1000m
        memory: 1.5Gi

  # Collect container logs (stdout/stderr) with the OneAgent log module
  logMonitoring: {}
```

**4. Apply it and check.**

```bash
kubectl apply -f dynakube.yaml
kubectl get dynakube -n dynatrace
kubectl get pods -n dynatrace
```

What you'll see (names shortened): the DynaKube `STATUS` becomes `Running`, and you get one OneAgent pod and one CSI driver pod per node, plus the ActiveGate, the Operator and two webhook pods:

```text
NAME       APIURL                                           STATUS    AGE
dynakube   https://<ENVIRONMENTID>.live.dynatrace.com/api   Running   45s

NAME                                  READY   STATUS
dynakube-activegate-0                 1/1     Running
dynakube-oneagent-b88rn               1/1     Running
dynatrace-oneagent-csi-driver-qxfwx   4/4     Running
dynatrace-operator-7dc8dc7d8c-wmh4z   1/1     Running
dynatrace-webhook-7bb6957fb5-l8fsq    1/1     Running
```

**5. Restart the app.** The webhook changes pods only when they are **created**. Pods that were running before the install have no code modules yet:

```bash
kubectl rollout restart deployment -n shop
kubectl get pods -n shop
```

A few minutes later the **Kubernetes** app shows the cluster, and **Services** and **Distributed Tracing** show `checkout` and `payments-api` with requests, errors and response times.

> **Tip:** Not `Running`? Check `kubectl describe dynakube dynakube -n dynatrace` and `kubectl logs -n dynatrace deploy/dynatrace-operator`. Common causes: an `apiUrl` with `.apps.` in it, a token without the right permissions, or blocked egress. All fields are in the [DynaKube parameters reference](https://docs.dynatrace.com/latest/ingest/k8s-reference/dynakube-parameters); more samples are on [GitHub](https://github.com/Dynatrace/dynatrace-operator/tree/v1.11.0/assets/samples/dynakube).

To remove everything later, delete the DynaKube first and wait, then uninstall the Operator:

```bash
kubectl delete dynakube -n dynatrace --all
kubectl -n dynatrace wait pod --for=delete -l app.kubernetes.io/managed-by=dynatrace-operator --timeout=300s
kubectl rollout restart deployment -n shop     # releases the CSI volumes in app pods
helm uninstall dynatrace-operator -n dynatrace
```

## Smartscape: the live map of everything

> **In simple words:** Smartscape is a map that draws itself. It shows every host, process and service, and arrows for "runs on" and "calls". Dynatrace keeps it up to date all the time and uses it to find root causes.

Smartscape links things in two directions:

- **Vertical** ("runs on"): a service runs in a process, which runs in a container or pod, on a host, in a cluster, in a cloud region.
- **Horizontal** ("calls"): `checkout` calls `payments-api`, which calls the orders database.

```text
            horizontal: who calls whom
  checkout ───────▶ payments-api ───────▶ orders DB
     │                    │                   │      vertical:
  pod checkout-…     pod payments-api-…   pod postgres-0     what runs on what
     │                    │                   │
  node ip-10-0-1-12  node ip-10-0-2-31    node ip-10-0-3-7
     └─────────────── cluster shop-eks ───────┘
```

The links come from OneAgent (what runs where, and who talks to whom), from traces, and from cloud and Kubernetes integrations. Nobody draws them by hand, so the map is right even when pods move every few minutes.

Why this matters:

- **Root cause.** When the database and checkout are both slow, the map says checkout *depends on* the database, not the other way round.
- **Impact.** The same map shows what is affected when something breaks: which services, which frontends, how many users.
- **Context.** Logs, metrics and spans point to the entity they came from, so you can jump from a slow service to its pod, node and logs.

In the latest Dynatrace the topology is stored in Grail (**Smartscape on Grail**), so you can query it with DQL. Nodes have types such as `HOST`, `CONTAINER` or `K8S_NAMESPACE`, and edges have types such as `runs_on` and `calls`. For example, count containers per host:

```dql
smartscapeNodes CONTAINER
| summarize by:references[runs_on.host], count()
```

> **Note:** Smartscape keeps nodes for **35 days** after they were last seen. Querying Smartscape is included in the license, so these queries don't add cost.

## Distributed traces (PurePath)

> **In simple words:** A trace is the full story of one request. When a user clicks "Pay", the trace shows checkout, then payments-api, then the database query, with how long each step took and where it failed. Dynatrace calls its traces PurePaths.

A **trace** is made of **spans**. Each span is one step: one incoming request, one outgoing call, one database query. OneAgent creates the spans automatically for supported technologies and passes the trace ID from service to service, so one click becomes one connected trace.

What a checkout trace looks like in **Distributed Tracing**:

```text
POST /api/checkout                         checkout        2,340 ms
├─ POST /api/payments                      payments-api    2,210 ms
│  ├─ SELECT … FROM orders WHERE …         orders DB       2,150 ms   ◀ slow
│  └─ POST https://psp.example.com/charge  (external)         45 ms
└─ INSERT INTO order_events …              orders DB          12 ms
```

From one trace you can open the **logs** written during that request, the **exception** with its stack trace, and the **code-level** hot spots (which method used the time). With Full-Stack you can also see **SQL statements** and, if turned on, their bind values.

You can search traces with filters in the app, or with DQL over all spans. Traces from OneAgent and from OpenTelemetry (see below) land in the same place, and can connect when the trace context is passed along between services.

> **Tip:** Traces answer "*where* did the time go for *this* request?". Metrics answer "*how many* requests were slow?". Logs answer "*what exactly* did the code say?". Dynatrace keeps all three linked, so start from whichever one you have and jump to the others.

## Grail and DQL: ask your data anything

> **In simple words:** Grail is one big store for all your data. DQL is how you ask it questions: start with `fetch`, then send the rows through `filter`, `summarize` and `sort` with pipes, like a Linux command line.

Grail stores logs, spans, metrics, events (including Davis events and problems) and the Smartscape topology. Logs don't need an index or a fixed schema up front: fields are worked out when you query (*schema on read*). Data lives in **buckets**, and each bucket has its own **retention** (how many days it is kept).

A DQL query is read-only. It starts with a command that loads data, then pipes the result through more commands:

```dql
fetch logs
| filter loglevel == "ERROR"
| summarize numErr = count()
```

If you don't set a time range, the one picked in the app is used (2 hours by default when there is none). Set it in the query with `from:` and `to:`, for example `fetch logs, from:now() - 24h, to:now() - 2h`.

### Six queries for ShopNow

**1. Which shop workloads write the most errors?** (logs)

```dql
fetch logs, from:now() - 2h
| filter k8s.namespace.name == "shop" and loglevel == "ERROR"
| summarize errors = count(), by:{k8s.workload.name}
| sort errors desc
```

**2. Errors over time, as a chart.** `makeTimeseries` turns log records into a time series:

```dql
fetch logs
| filter loglevel == "SEVERE" or loglevel == "ERROR"
| makeTimeseries count = count(), by:loglevel, interval:5m
```

**3. How fast is each checkout endpoint?** (spans)

```dql
fetch spans
| filter span.kind == "server" and service.name == "checkout" and isNotNull(http.route)
| summarize { count(), avg(duration), p99 = percentile(duration, 99) }, by:{ http.route }
```

**4. Show me failed requests, so I can open their traces.**

```dql
fetch spans
| filter request.is_root_span == true
| filter request.is_failed == true
| fields trace.id, span.id, start_time, response_time = duration, endpoint.name
| limit 100
```

**5. Which database statements run most?**

```dql
fetch spans
| filter isNotNull(db.namespace) AND span.kind == "client"
| summarize by:{db.system, db.operation.name, db.query.text}, count = count()
| sort count desc
| limit 10
```

**6. Metrics: CPU per host and p99 response time per service.** Metrics use `timeseries` instead of `fetch`:

```dql
timeseries usage = avg(dt.host.cpu.usage), by: dt.entity.host
```

```dql
timeseries p99 = percentile(dt.service.request.response_time, 99), by:{dt.entity.service}
| limit 5
```

> **Note:** `dt.service.request.response_time` is stored in **microseconds**. A p99 of `70000` means 70 ms.

And one more, because you'll use it every day: **all open problems** (duplicates hidden):

```dql
fetch dt.davis.problems
| filter not(dt.davis.is_duplicate)
| filter event.status == "ACTIVE"
| fields id = display_id, title = event.name, status = event.status
```

### Where you write DQL

| Place | Use it for |
|---|---|
| **Notebooks** | Investigations: queries, charts and notes in one document you can share. Name one `[TSG] …` and it becomes a *troubleshooting guide* that the Problems app can suggest |
| **Dashboards** | Tiles for the team's screen: charts, tables, SLO tiles |
| **Anomaly Detection** | A custom alert from any query that returns a time series |
| **Workflows** | The **Execute DQL Query** action, for reports or checks |
| **SLOs and guardians** | The SLI or objective is a DQL query |

> **Cost:** Reading data has a price too (for logs, *Query* is one of the billed dimensions, next to *Ingest & Process* and *Retain*). Keep the time range short, filter early and return only the fields you need. Queries that Dynatrace Assist runs for you count as well.

## Logs: collect, process, find

> **In simple words:** Dynatrace collects your logs automatically (OneAgent reads them on hosts and in Kubernetes), cleans them on the way in, and links each log line to the service, pod and trace it came from.

Ways to get logs in:

| Source | How |
|---|---|
| Hosts with OneAgent | OneAgent finds log files on the host. **Log ingest rules** decide which ones are sent (new environments are set up to ingest logs by default) |
| Kubernetes, Full-Stack | The OneAgent **log module** on each node reads container `stdout`/`stderr`. Add `logMonitoring: {}` to the DynaKube |
| Kubernetes, platform or application observability | The **Kubernetes Log module**, a DaemonSet managed by the Operator |
| Apps and shippers | The log ingestion API, OpenTelemetry (OTLP), Fluent Bit, Fluentd, Logstash, cloud log forwarders |

> **Note:** The Kubernetes log modules read **containerd** and **CRI-O** container logs, and only what the container writes to `stdout`/`stderr`.

On the way in, **OpenPipeline** processes every record. You can:

- **Parse** fields out of the text (for example the HTTP status code).
- **Mask** secrets and personal data before they are stored.
- **Drop** noisy lines you don't want to pay for.
- **Extract metrics or events** from logs, such as "count of `payment declined` lines", and alert on them.
- **Route** records to buckets with different retention, such as 10 days for debug logs and a year for audit logs.

Logs are linked to their **context**: Kubernetes metadata (namespace, workload, pod), the process and host, and the **trace** of the request that wrote them. That is why the Problems app can show "logs from the affected entities" and the trace view can show "logs for this request".

> **Cost:** Logs are billed in three parts: **Ingest & Process**, **Retain**, and **Query**, all measured in GiB. Dropping noise in OpenPipeline and choosing short retention for debug logs are the two biggest savings.

## OpenTelemetry: bring your own instrumentation

> **In simple words:** OpenTelemetry (OTel) is the open, vendor-neutral way to create traces, metrics and logs. Dynatrace accepts OTel data directly, so services you've instrumented with OTel show up next to the ones OneAgent monitors.

Use OTel instead of (or next to) OneAgent when a service already has OTel instrumentation, when you can't install agents (some serverless and managed platforms), or when you want to keep the option of sending the same data elsewhere.

Dynatrace takes **OTLP over HTTP** at these addresses:

| Signal | URL |
|---|---|
| Traces | `https://<environment-id>.live.dynatrace.com/api/v2/otlp/v1/traces` |
| Metrics | `https://<environment-id>.live.dynatrace.com/api/v2/otlp/v1/metrics` |
| Logs | `https://<environment-id>.live.dynatrace.com/api/v2/otlp/v1/logs` |

The simplest setup is environment variables in the app (the SDK adds `/v1/traces` and so on by itself):

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=https://<environment-id>.live.dynatrace.com/api/v2/otlp
OTEL_EXPORTER_OTLP_HEADERS="Authorization=Bearer <your-platform-token>"
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

The token needs the scopes `openpipeline:logs:ingest`, `openpipeline:metrics:ingest` and `openpipeline:traces:ingest`.

For many services, send everything to an **OpenTelemetry Collector** first. It batches data, can mask fields, and converts gRPC to HTTP. Dynatrace also ships its own supported **Dynatrace OTel Collector** distribution. A Collector config from the docs:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  cumulative_to_delta:
    max_staleness: 25h

exporters:
  otlp_http:
    endpoint: '${env:DT_ENDPOINT}'
    headers:
      Authorization: 'Bearer ${env:DT_PLATFORM_TOKEN}'

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: []
      exporters: [otlp_http]
    metrics:
      receivers: [otlp]
      processors: [cumulative_to_delta]
      exporters: [otlp_http]
    logs:
      receivers: [otlp]
      processors: []
      exporters: [otlp_http]
```

> **Warning:** Three things trip people up. The Dynatrace OTLP API does **not** accept gRPC (let the Collector convert it) and does not accept JSON (use binary protobuf). Metrics must be **delta**, which is why the `cumulative_to_delta` processor is there. And the address must not contain `.apps.`, or you get HTTP 404.

## Dynatrace Intelligence: from many alerts to one problem

> **In simple words:** Dynatrace learns what normal looks like for every service and host. When several things go wrong together, it looks at the Smartscape map to see how they're connected, groups them into one problem, and tells you which one started it.

### Step 1: anomalies become Davis events

Dynatrace learns **baselines** automatically: normal response time, error rate and load for each service. When a value leaves its normal range, it raises a **Davis event**, such as "response time degradation". Other events come from hosts (CPU saturation, disk full), Kubernetes (workloads that crash and restart) and your own **custom alerts** (a DQL query with a static or auto-adaptive threshold, made in the **Anomaly Detection** app or in Settings).

Informational events matter too: **deployments** and **configuration changes** are recorded as events, so a problem can show "what changed just before it started".

### Step 2: events become one problem

Grouping by time alone is not enough. If `checkout` and `payments-api` are both slow, maybe checkout has its own bug. So Dynatrace uses **all the context**: the Smartscape map (vertical and horizontal), the transactions (traces), and the timing. Events that are connected in the topology and close in time are merged into **one problem**. Then it ranks the contributors and picks the **root cause**, down to the process, the code method or garbage collection if it can.

```flow
⚠️ | Many anomalies | DB CPU 95% · DB response time up · payments-api failure rate up · checkout slow
🗺️ | Check the map | Smartscape: checkout → payments-api → orders DB, all on one call path
⏱️ | Check the timing | The DB was first, then payments-api, then checkout, within minutes
🧩 | One problem | All four events merge into problem P-… instead of four alerts
🎯 | Root cause and impact | Root cause: orders DB. Impact: 2 services, the checkout page, its users and SLOs
📣 | One notification | After a short processing time, the problem triggers workflows once
```

Details worth knowing, from the root cause docs:

- A new problem first shows **Processing** while Dynatrace decides whether it belongs to a bigger one. This usually takes **up to 3 minutes**, and no alerts go out during it. (A custom alert can skip this when you need speed over grouping.)
- A problem stays **open** while any of its events is open. It **closes** when all events have closed, or when someone closes it by hand. A closed problem is **never reopened**: new events make a new problem.
- After a problem has been open for **90 minutes**, no new events are merged into it.
- Directly connected alerts that start more than about **15 minutes** apart become separate problems.
- Sometimes two problems turn out to have the same root cause. The later one is marked as a duplicate (`dt.davis.is_duplicate`), which is why the query above hides duplicates.

### Step 3: read the problem

Open the problem in the **Problems** app. Its **Overview** has four parts:

| Part | What it tells you |
|---|---|
| **Impact** | Every affected entity: frontends, services, infrastructure, synthetic tests. Also how many SLOs and users may be affected |
| **Root cause** | The root-cause entity and its stack: the process, the host and the Kubernetes workload it runs in |
| **Visual resolution path** | A small graph of frontends, services and backends with issues, showing how the analysis walked to the root cause |
| **Automation and remediation** | Which workflows this problem started (notifications, tickets, fixes) and whether they worked |

From there, jump to the traces, logs or the Kubernetes workload, ask **Dynatrace Assist** to summarize the problem, or open a suggested troubleshooting guide.

### Try it: a toy version of the grouping

This tiny model is **not** Dynatrace's real algorithm. It only shows the two core ideas: group anomalies that are linked on the map and close in time, then pick the "deepest" broken thing as the root cause.

```pyrun
# A toy model of "many alerts -> one problem". It is NOT Dynatrace's real
# algorithm, just the core idea in a few lines:
#  1. Two anomalies belong together if their services are linked in the
#     dependency map (one calls the other) and they started close in time.
#  2. The root cause is the unhealthy service that calls nothing unhealthy:
#     the "deepest" broken thing. If there are several, the earliest wins.

calls = {                      # who calls whom (like Smartscape's "calls" links)
    "checkout": ["payments-api", "search"],
    "payments-api": ["orders-db"],
    "search": [],
    "orders-db": [],
}
events = [                     # (minute it started, service, what was seen)
    (0, "orders-db", "CPU saturation 95%"),
    (1, "orders-db", "response time degradation"),
    (3, "payments-api", "failure rate increase"),
    (4, "checkout", "response time degradation"),
    (40, "search", "failure rate increase"),
]
WINDOW = 15                    # minutes; the latest Dynatrace engine uses about 15

def linked(a, b):
    return a == b or b in calls[a] or a in calls[b]

group = list(range(len(events)))          # tiny union-find
def find(i):
    while group[i] != i:
        i = group[i]
    return i
for i, (ti, si, _) in enumerate(events):
    for j, (tj, sj, _) in enumerate(events):
        if i < j and abs(ti - tj) <= WINDOW and linked(si, sj):
            group[find(j)] = find(i)

problems = {}
for i, ev in enumerate(events):
    problems.setdefault(find(i), []).append(ev)

print(f"Without grouping: {len(events)} alerts. With grouping: {len(problems)} problem(s).\n")
for n, evs in enumerate(problems.values(), 1):
    broken = {s for _, s, _ in evs}
    roots = [ev for ev in evs if not set(calls[ev[1]]) & broken]
    root = min(roots)
    print(f"Problem {n}: started at minute {evs[0][0]}, {len(evs)} event(s)")
    print(f"  root cause : {root[1]} ({root[2]})")
    print(f"  affected   : {', '.join(sorted(broken))}")
    for t, s, what in evs:
        print(f"    minute {t:>2}  {s:<13} {what}")
    print()
```

> **Tip:** Change the `search` event to minute 6 and run it again. It joins problem 1, because checkout calls search, and the toy can't tell the failure is unrelated. Real Dynatrace uses far more context (baselines, the actual transactions, timing windows) to make that call.

## Workflows: from a problem to the on-call phone

> **In simple words:** A workflow is "when this happens, do that". The most common one: when a problem opens, post it to the team's Slack channel and page the on-call engineer; when it closes, say it's resolved.

A workflow has a **trigger** and one or more **tasks**:

| Trigger | Starts the workflow when… |
|---|---|
| **On demand** | Someone runs it, or an API call starts it |
| **Event: problem trigger** | A problem opens or closes (filter by category, entity tags or a custom query) |
| **Event: Davis event trigger** | A specific Davis event happens (more alerts, for special cases) |
| **Event: event trigger** | Any matching event arrives, for example a `deployment finished` event from CI/CD |
| **Schedule** | A fixed time or interval, like a weekly report |

Tasks use **actions**: Slack, Microsoft Teams, email, Jira, ServiceNow, PagerDuty (through the **PagerDuty Connector**), **HTTP Request** (any webhook), **Run JavaScript**, **Execute DQL Query**, **Site Reliability Guardian**, and AI actions.

There are two kinds of workflow:

- **Simple workflow:** one trigger and one task, such as "problem → Slack". Simple workflows don't consume workflow hours.
- **Standard workflow:** many tasks, conditions, retries, loops and parallel steps, such as "problem → look up the owner → page them → open a Jira ticket → run a fix".

### How a problem reaches on-call

```flow
⚠️ | Davis events | Anomalies on the DB, payments-api and checkout
🧩 | One problem | Dynatrace Intelligence groups them and finishes processing
⚡ | Problem trigger | The workflow listens for problems in the shop's services
💬 | Slack and PagerDuty | One task posts to #shop-alerts, one sends an event to PagerDuty, which pages on-call
🧑‍💻 | On-call works it | They open the problem link: root cause, impact, traces, logs
✅ | Problem closes | The trigger fires again with status CLOSED: post "RESOLVED" and resolve the PagerDuty incident
```

Set the problem trigger's **Problem state** to **active or closed**, and the workflow runs twice: once when the problem opens and once when it closes. Tasks read the problem with **Jinja** expressions. This Slack message header is from the docs tutorial:

```text
{
  "blocks": [
    {
      "type": "header",
      "text": {
        "type": "plain_text",
        "text": "{{ 'RESOLVED' if event()['event.status'] == 'CLOSED' else 'OPEN' }} - {{ event()['event.name'] }}",
        "emoji": true
      }
    }
  ]
}
```

Other fields you can use include `event()['display_id']` (like `P-12345678`), `event()['affected_entity_ids']` and `event()['event.description']`: any field of the problem record in `dt.davis.problems`.

> **Tip:** Route by **ownership**, not by guessing. The **Ownership** feature assigns teams to entities, and events can carry a team ID (`dt.owner`), so one workflow can send each problem to the team that owns the root-cause service. Use the trigger's filters so `team-a` only gets problems for its own services.

How to design the alerts themselves (what deserves a page, routing, runbooks, on-call health) is tool-independent: see [Alerting and On-call](#/tool/sre-alerting). What to do once you're paged is in [Incident Response and Postmortems](#/tool/sre-incidents).

## SLOs and Site Reliability Guardian

> **In simple words:** An SLO says how reliable a service must be ("99.5% of checkout requests succeed over 30 days"). Dynatrace calculates it with a DQL query and shows how much error budget is left. Site Reliability Guardian uses the same kind of checks to decide whether a new release is good enough.

### SLOs in Dynatrace

In the **Service-Level Objectives** app you create an SLO from a template, or with your own DQL query. The query returns the **SLI** as a percentage from 0 to 100, where 100 is perfect. Then you set the **target** (like 99.5), an optional **warning** level, and the **evaluation period** (like the last 30 days).

There are two styles:

- **Request-based:** good requests divided by all requests. It adjusts to traffic by itself.
- **Time-slice-based:** each minute (or other interval) is good or bad, and the SLI is the share of good minutes.

A request-based SLI for checkout, based on the docs' examples:

```dql
timeseries {
    total = sum(dt.service.request.count),
    failures = sum(dt.service.request.failure_count)
  },
  by: { dt.smartscape.service }
| fieldsAdd serviceName = getNodeName(dt.smartscape.service)
| filter serviceName == "checkout"
| fieldsAdd sli = (((total[] - failures[]) / total[]) * 100)
| fieldsRemove total, failures
```

The **error budget** is the gap between the SLO status and the target. The **burn rate** says how fast you're spending it. Dynatrace's docs compute it as `(100 - SLI) / (100 - target)`. To alert on it, create a **custom alert** with your SLI query plus the burn-rate line. With a 1-hour look-back, the docs suggest starting with a threshold of **10 to 14** for "fast burn".

```pyrun
# SLO: 99.5% of checkout requests succeed over 30 days.
# burn rate = (100 - SLI) / (100 - target); 1.0 = spending exactly as fast as allowed.
import random

TARGET = 99.5            # percent
PERIOD_H = 30 * 24       # evaluation period in hours
ALERT_AT = 10            # burn-rate threshold for the 1-hour custom alert

random.seed(7)
# One SLI value per hour for the last 12 hours (percent of good requests).
sli = [round(random.uniform(99.85, 99.99), 2) for _ in range(12)]
sli[7], sli[8], sli[9] = 96.0, 93.5, 98.9        # the database incident

print(f"Error budget: {100 - TARGET:.1f}% of requests, the same as about "
      f"{(100 - TARGET) / 100 * PERIOD_H * 60:.0f} minutes of full outage in 30 days\n")
print("hour   SLI %   burn rate   budget used   alert?")
used = 0.0
for h, s in enumerate(sli):
    burn = (100 - s) / (100 - TARGET)
    share = burn / PERIOD_H * 100          # % of the 30-day budget spent this hour
    used += share
    flag = "PAGE" if burn >= ALERT_AT else ""
    print(f"{h:>4}  {s:6.2f}   {burn:9.1f}   {share:9.2f} %   {flag}")
print(f"\nThese 12 hours used {used:.1f}% of the 30-day error budget.")
print(f"At a steady burn rate of {ALERT_AT}, the whole budget is gone in "
      f"{PERIOD_H / ALERT_AT / 24:.0f} days ({PERIOD_H / ALERT_AT:.0f} hours).")
```

> **Tip:** Hour 7 (burn rate 8) did not page, but it was clearly bad. That is why the [Alerting and On-call](#/tool/sre-alerting) guide recommends multi-window, multi-burn-rate alerts: a fast-burn page plus a slower-burn ticket. Add the event properties the docs recommend to the custom alert (`event.type`, `slo.name`, `dt.owner`) so the burn-rate event joins the right problem and reaches the right team.

### Site Reliability Guardian: is this release good?

A **guardian** is a set of **objectives** for one service or app. Each objective has a DQL **indicator** (for example "p95 response time of checkout"), an operator (lower is better, or higher is better) and **warning** and **failure** thresholds. Thresholds can be fixed or **auto-adaptive**: after at least 5 validations, the guardian learns the normal range by itself. A template called **Four golden signals** (latency, traffic, errors, saturation) gets you started.

A **validation** checks every objective for a time window. Each objective gets **pass**, **warning**, **fail**, **error** (the query failed) or **info** (no thresholds). The **worst** objective decides the overall result.

```flow
🚀 | Deploy | CI/CD deploys payments-api 2.4.0 to staging
📨 | Send an event | The pipeline sends a "deployment finished" SDLC event to Dynatrace
⚡ | Workflow trigger | Event trigger: event.kind == "SDLC_EVENT" AND event.type == "deployment" AND event.status == "finished"
🛡️ | Guardian runs | It checks the objectives over the last 2 hours, for example error rate and p95 latency
✅ | Result | Pass → promote to production. Fail → roll back. The result is stored as a "validation finished" event
```

Your pipeline (GitHub Actions, GitLab, Argo CD and others have integrations) sends the deployment event and later reads the result with DQL, then decides to promote or roll back. This is the "automatic rollback on SLO" idea from [Reliability Engineering: Advanced](#/tool/sre-reliability), done with Dynatrace data.

## Cost and licensing basics

> **In simple words:** You sign a yearly contract with Dynatrace for a minimum amount. Every capability you use (monitoring hosts, storing logs, running queries) is measured in its own unit and priced from your rate card, and you spend that amount down over the year.

The model is called the **Dynatrace Platform Subscription (DPS)**:

- **Annual commitment:** a minimum yearly spend, usually on a 1 to 3 year agreement.
- **Rate card:** your price for each capability. It's part of your contract and visible in **Account Management**.
- **Consumption:** what you use is metered in each capability's unit and turned into cost using the rate card.
- **On-demand usage:** if you use more than your commitment, you keep working and pay monthly at the same rates. There are no penalty-style overages.

How the main things are measured (no prices here; they depend on your contract):

| Capability | Measured by |
|---|---|
| **Full-Stack Monitoring** (OneAgent, and Kubernetes Full-Stack) | Memory of the monitored hosts, in GiB-hours |
| **Infrastructure Monitoring**, **Foundation & Discovery** | Their own units, listed on your rate card |
| **Kubernetes platform monitoring** | Number of pods |
| **Container Application Monitoring** | Container-hours |
| **Logs** | GiB for Ingest & Process, Retain and Query |
| **Traces, metrics, OpenTelemetry data** | Included in DPS and billed by consumption, per type |
| **Workflows** | Standard workflows use workflow hours; simple workflows don't |
| **AI features** | Agentic and generative AI used outside the UI (workflow actions, API, MCP) and the queries it runs |
| **Optional** | Real User Monitoring, synthetic tests, Application Security, each with its own unit |

Ways to keep the bill under control:

1. Pick the **monitoring mode per host**: Full-Stack only where you need traces.
2. On Kubernetes, inject only where needed (`namespaceSelector`) and pick the cheapest option that answers your questions.
3. **Drop** noisy logs in OpenPipeline and keep debug logs for a short time.
4. Write **narrow queries**, especially in dashboards that refresh all day.
5. Use the forecasts, alerts and cost allocation in **Account Management** to see who uses what.

> **Cost:** The free trial is the safe place to learn. In a paid environment, ask your Dynatrace admin for the rate card before you turn on Full-Stack on every host or send all debug logs.

## Dynatrace vs Datadog

> **In simple words:** Both are mature SaaS platforms that do metrics, logs, traces, alerting and SLOs. Dynatrace leans on automatic discovery and causal AI on one data store. Datadog leans on many separate products you turn on one by one, joined by tags. Which is better depends on your team, your data volumes and your budget.

```compare
Dynatrace | Datadog
One OneAgent per host discovers processes and instruments them automatically | The Datadog Agent per host, plus tracing libraries; Single Step Instrumentation can add them automatically
Smartscape builds the dependency map from OneAgent and trace data | A service map from traces; data is tied together with tags such as env, service and version
Causal AI groups related alerts into one problem with a root cause, by default | Monitors alert one by one; Event Management correlation and Watchdog (anomalies and root cause analysis) group and explain them
One query language, DQL, over logs, spans, metrics, events and topology in Grail | Each product has its own search and query views, linked by tags
One platform subscription: annual commitment, consumption against a rate card | Priced per product: per host for infrastructure and APM, by volume for logs (ingested, then indexed or Flex)
Logs stored without indexes; you pay to ingest, retain and query | Logs are ingested, then indexed (or kept in Flex Logs) for search; each step is billed
Fewer knobs: much works out of the box, but you must learn its apps and DQL | Very quick to start and a huge integrations catalog, but more pieces to configure and connect
```

| Situation | Often a better fit |
|---|---|
| Large, complex estate with many teams; you want topology and root cause with little per-service setup | **Dynatrace** |
| You want to start small fast, pick products one by one, and use many ready-made integrations | **Datadog** |
| You are standardizing on OpenTelemetry | **Either**: both accept OTLP. Compare their costs for *your* data volumes |
| Very high log volumes | Model **both** cost structures with real numbers before you choose |
| Small team, tight budget, happy to run it yourself | Open source: [Prometheus and Grafana](#/tool/prometheus-grafana) |

> **Tip:** Don't decide from feature lists. Run a trial of each on the same app (ShopNow is enough), break the same thing in both, and compare: how long until you knew the root cause, how many alerts you got, and what a month would cost. See the [Datadog guide](#/tool/datadog) for the Datadog side.

## Lab: ShopNow on Dynatrace

> **In simple words:** Practice time: install OneAgent on a VM and the Operator on a cluster, find the shop's traces and map, break something on purpose, and watch one problem, one notification and one SLO react.

1. **Get an environment.** Start a Dynatrace free trial. Find your environment ID and write down your API address: `https://<environment-id>.live.dynatrace.com/api` (no `.apps.`).
2. **OneAgent on a VM.** On a small Linux VM, install OneAgent with host group `shop-lab` and check it with `oneagentctl --get-host-group`. Install and restart nginx, then find the host, the nginx process and its service in Dynatrace.
3. **The Operator on Kubernetes.** On an EKS cluster ([EKS cluster guide](#/tool/eks-cluster)) with the `shop` app in the `shop` namespace, install the Operator, create the `dynakube` Secret and apply this guide's DynaKube. Wait for `Running`, then restart the shop deployments.
4. **Find a trace.** In **Distributed Tracing**, open one `POST /api/checkout` trace. Find the `payments-api` span and the database query under it. Open the logs for that request.
5. **Walk the map.** In **Smartscape**, find the path checkout → payments-api → database, and go down from `payments-api` to its pod and node.
6. **Write DQL.** Create a notebook called `[TSG] shop checkout`. Add the error-logs-per-workload query, the checkout endpoints query, and the open-problems query. Change the error query to show the last 24 hours as a chart with `makeTimeseries`.
7. **Notify.** Create a **simple workflow**: problem trigger, state **active or closed**, filtered to your services, with a Slack (or email) task using the message from this guide.
8. **Break it.** Run `kubectl scale deployment payments-api -n shop --replicas=0`. In **Problems**: how many Davis events are grouped, what is the root cause, what is in **Impact**? Did you get one message or many? Scale it back and wait for the problem to close and the RESOLVED message.
9. **SLO.** Create an SLO for checkout availability (target 99.5%, 7 days) from the SLI query above. Add a burn-rate custom alert with a 1-hour look-back and a threshold of 10. Repeat step 8 and watch the error budget drop.
10. **Guardian.** Create a guardian from the **Four golden signals** template for `payments-api`. Run a validation by hand after a deploy. Change one threshold so it fails, and read the result.
11. **Clean up.** Delete the DynaKube and wait, run `helm uninstall dynatrace-operator -n dynatrace`, uninstall OneAgent on the VM with `sudo /opt/dynatrace/oneagent/agent/uninstall.sh`, delete the VM, and delete the tokens you created.

### Cheat sheet

| Task | Command or place |
|---|---|
| Install OneAgent on Linux | **Fleet Management** > **Install** > **OneAgent**, then `sudo /bin/sh Dynatrace-OneAgent-Linux-<version>.sh --set-host-group=<group>` |
| OneAgent status and settings | `systemctl status oneagent`; `/opt/dynatrace/oneagent/agent/tools/oneagentctl --get-host-group` |
| Install the Operator | `helm install dynatrace-operator oci://public.ecr.aws/dynatrace/dynatrace-operator --create-namespace --namespace dynatrace --atomic` |
| Token Secret | `kubectl -n dynatrace create secret generic dynakube --from-literal="apiToken=<OPERATOR_TOKEN>" --from-literal="dataIngestToken=<DATA_INGEST_TOKEN>"` |
| DynaKube status | `kubectl get dynakube -n dynatrace`; `kubectl get pods -n dynatrace` |
| Get traces into old pods | `kubectl rollout restart deployment -n <namespace>` |
| Remove the Operator | `kubectl delete dynakube -n dynatrace --all`, wait, then `helm uninstall dynatrace-operator -n dynatrace` |
| Error logs | `fetch logs \| filter loglevel == "ERROR" \| summarize count(), by:{k8s.workload.name}` |
| Slow endpoints | `fetch spans \| filter span.kind == "server" \| summarize p99 = percentile(duration, 99), by:{service.name, http.route}` |
| Open problems | `fetch dt.davis.problems \| filter not(dt.davis.is_duplicate) \| filter event.status == "ACTIVE"` |
| Notify on problems | **Workflows** > simple workflow > problem trigger (active or closed) > Slack / PagerDuty task |
| Burn rate | `(100 - SLI) / (100 - target)`; 1-hour custom alert, start at 10–14 |
