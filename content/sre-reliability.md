# Reliability Engineering: Advanced

Everything in production fails sometimes: disks die, a data center zone loses power, a dependency gets slow, a deploy goes wrong, traffic doubles in ten minutes. Reliability engineering is the craft of building systems where users barely notice. This guide covers the patterns (redundancy, timeouts, retries, circuit breakers, load shedding), the Kubernetes settings that put them into practice, capacity planning, load and chaos testing, safe releases and disaster recovery. Small simulations you can run in the browser show **why** each pattern works.

> **Note:** This is the advanced guide of the SRE section. Read [SRE Basics](#/tool/sre-basics), [Alerting and On-call](#/tool/sre-alerting) and [Incident Response and Postmortems](#/tool/sre-incidents) first, and know Kubernetes basics: Deployments, Services and probes (see [Kubernetes](#/tool/kubernetes)).

> **Tip:** No kind or k6 on your laptop? Use the **cloud lab machine** in the [Practice lab](#/lab). It has Docker, kind, kubectl and Helm ready to go.

## Start here: reliability engineering in simple words

> **In simple words:** Things will break, so plan for it. Keep spares, so one broken part doesn't stop everything. Give up quickly on slow calls. Stop calling things that are broken. Protect yourself from too much traffic. Release changes in small, safe steps. And practice recovering before you need it.

### Watch how it works

```svg Watch it work: requests flow through a load balancer to pods in two Availability Zones, one zone fails and health checks move all traffic to the other, then a slow dependency trips a circuit breaker that gives a fast degraded answer until a test call shows it has recovered. The animation loops.
<svg viewBox="0 0 600 398" role="img" data-anim="sre-reliability" data-dur="43.52" data-starts="0 4.93 9.52 14.28 19.21 24.14 28.9 34 38.76" aria-label="Animated reliability patterns for the ShopNow checkout service. Normal day: users send requests to a load balancer, which spreads them over checkout pods in Availability Zone a and Availability Zone b. Zone failure: a power problem takes out AZ b, and requests sent there time out. The load balancer health checks to AZ b fail again and again, so its pods are marked unhealthy and get no more traffic. All traffic now goes to AZ a, which was built with spare capacity, N plus 1, and the Multi-AZ database keeps serving. Slow dependency: the payments-api starts answering in 5 seconds. Each call from checkout waits for its 1 second timeout and then fails. After 5 timeouts in a row the circuit breaker inside the checkout pods opens and stops calling payments-api. Checkout now gives a fast, degraded answer: it saves the order as payment pending and replies in about 80 milliseconds. Recovery: after 10 seconds the breaker goes half-open and lets one test call through. The test call is fast, so the breaker closes and full checkout is back.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<rect x="244" y="8" width="186" height="140" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 4"/>
<rect x="244" y="164" width="186" height="140" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-dasharray="3 4"/>
<polyline points="54,160 170,160" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="170,160 236,160 236,80 337,80" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="236,160 236,236 337,236" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="337,80 521,80" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="521,80 521,160" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="337,236 521,236" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="412,96 440,96 440,236" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<rect x="250" y="14" width="31.6" height="16" rx="5" class="dg-box"/><text x="254" y="24" font-size="11" class="dg-muted">AZ a</text>
<rect x="250" y="170" width="31.6" height="16" rx="5" class="dg-box"/><text x="254" y="180" font-size="11" class="dg-muted">AZ b</text>
<g><rect x="8" y="128" width="92" height="64" rx="25" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0" keyTimes="0;0.1133;0.3281;0.4414;0.6641;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="12" y="132" width="84" height="56" rx="22" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="54" y="156.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Users</text><text x="54" y="172" text-anchor="middle" font-size="11" class="dg-muted">browsers</text></g>
<g><rect x="110" y="128" width="120" height="64" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0" keyTimes="0;0.4414;0.6641;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="114" y="132" width="112" height="56" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="170" y="156.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Load balancer</text><text x="170" y="172" text-anchor="middle" font-size="11" class="dg-muted">health checks</text></g>
<g><rect x="258" y="46" width="158" height="68" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1;0;1" keyTimes="0;0.1133;0.2188;0.5547;0.6641;0.7813;0.8906" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="262" y="50" width="150" height="60" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="337" y="69" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">checkout pods</text><text x="337" y="84.5" text-anchor="middle" font-size="11" class="dg-muted">3 pods in AZ a</text><text x="337" y="99.5" text-anchor="middle" font-size="11" class="dg-muted">breaker inside</text></g>
<g><rect x="258" y="202" width="158" height="68" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.3281" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="262" y="206" width="150" height="60" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="337" y="225" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">checkout pods</text><text x="337" y="240.5" text-anchor="middle" font-size="11" class="dg-muted">3 pods in AZ b</text><text x="337" y="255.5" text-anchor="middle" font-size="11" class="dg-muted">breaker inside</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.1133" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="262" y="206" width="150" height="60" rx="9" fill="#e11d48"/><text x="337" y="240.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ AZ b down</text></g></g>
<g><rect x="450" y="48" width="142" height="64" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.4414" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="454" y="52" width="134" height="56" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="521" y="76.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Circuit breaker</text><text x="521" y="92" text-anchor="middle" font-size="11" class="dg-muted">CLOSED: calls go</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5547;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="454" y="52" width="134" height="56" rx="9" fill="#e11d48"/><text x="521" y="84.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">OPEN: fail fast</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7813;0.8906" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="454" y="52" width="134" height="56" rx="9" fill="#d97706"/><text x="521" y="84.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">HALF-OPEN: 1 test</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8906" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="454" y="52" width="134" height="56" rx="9" fill="#059669"/><text x="521" y="84.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">CLOSED: all good</text></g></g>
<g><rect x="450" y="128" width="142" height="64" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.4414;0.6641;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="454" y="132" width="134" height="56" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="521" y="156.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">payments-api</text><text x="521" y="172" text-anchor="middle" font-size="11" class="dg-muted">a dependency</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4414;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><rect x="454" y="132" width="134" height="56" rx="9" fill="#d97706"/><text x="521" y="164.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">slow: 5 s replies</text></g></g>
<g><rect x="450" y="204" width="142" height="64" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3281;0.4414" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/></rect><rect x="454" y="208" width="134" height="56" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="521" y="232.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Database</text><text x="521" y="248" text-anchor="middle" font-size="11" class="dg-muted">Multi-AZ</text></g>
<g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.2188" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="236" cy="200" r="9.5" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M232,196 L240,204 M240,196 L232,204" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5547;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="521" cy="122" r="9.5" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M517,118 L525,126 M525,118 L517,126" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0045;0.0453" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M54,160 L170,160" keyPoints="0;0;1;1" keyTimes="0;0.0045;0.0453;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0498;0.0997" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M170,160 L236,160 L236,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.0498;0.0997;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0498;0.0997" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M170,160 L236,160 L236,236 L337,236" keyPoints="0;0;1;1" keyTimes="0;0.0498;0.0997;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1186;0.166" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M170,160 L236,160 L236,236 L337,236" keyPoints="0;0;1;1" keyTimes="0;0.1186;0.166;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1713;0.2103" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M337,236 L236,236 L236,160 L170,160" keyPoints="0;0;1;1" keyTimes="0;0.1713;0.2103;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2242;0.2844" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M170,160 L236,160 L236,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.2242;0.2844;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2242;0.2844" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M170,160 L236,160 L236,236 L337,236" keyPoints="0;0;1;1" keyTimes="0;0.2242;0.2844;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3327;0.3848" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M54,160 L170,160 L236,160 L236,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.3327;0.3848;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3904;0.4323" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M412,96 L440,96 L440,236 L521,236" keyPoints="0;0;1;1" keyTimes="0;0.3904;0.4323;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4471;0.498" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M337,80 L521,80 L521,160" keyPoints="0;0;1;1" keyTimes="0;0.4471;0.498;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5037;0.5456" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M521,160 L521,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.5037;0.5456;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5602;0.6094" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M521,160 L521,80" keyPoints="0;0;1;1" keyTimes="0;0.5602;0.6094;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6687;0.7168" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M54,160 L170,160 L236,160 L236,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.6687;0.7168;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7227;0.7719" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M337,80 L236,80 L236,160 L170,160 L54,160" keyPoints="0;0;1;1" keyTimes="0;0.7227;0.7719;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7867;0.8305" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M521,80 L521,160" keyPoints="0;0;1;1" keyTimes="0;0.7867;0.8305;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8359;0.8775" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M521,160 L521,80" keyPoints="0;0;1;1" keyTimes="0;0.8359;0.8775;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8961;0.9398" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M337,80 L521,80 L521,160" keyPoints="0;0;1;1" keyTimes="0;0.8961;0.9398;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9453;0.9891" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><animateMotion path="M521,160 L521,80 L337,80" keyPoints="0;0;1;1" keyTimes="0;0.9453;0.9891;1" calcMode="linear" dur="43.52s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,322.5) scale(.8)"><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="326">request</text><g transform="translate(93.4,322.5) scale(.8)"><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g><text x="104.8" y="326">reply</text><g transform="translate(155.2,322.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="166.6" y="326">health check</text><g transform="translate(256.2,322.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="267.6" y="326">DB query</text><g transform="translate(334.8,322.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="346.2" y="326">timeout / error</text></g>
<rect x="12" y="338" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="338" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="43.52s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1133" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#6366f1"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="361" font-size="14" font-weight="800" fill="#6366f1">Requests are spread over 2 zones</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Normal day · 1/9</text><text x="60" y="382" font-size="12.5" class="dg-text">The load balancer sends each request to a healthy pod in AZ a or AZ b.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1133;0.2188" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#e11d48"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="361" font-size="14" font-weight="800" fill="#e11d48">AZ b goes down</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Zone failure · 2/9</text><text x="60" y="382" font-size="12.5" class="dg-text">A power problem takes out AZ b. Requests sent there time out.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2188;0.3281" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#e11d48"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="361" font-size="14" font-weight="800" fill="#e11d48">Health checks take AZ b out</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Zone failure · 3/9</text><text x="60" y="382" font-size="12.5" class="dg-text">Checks to AZ b fail again and again, so its pods get no more traffic.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3281;0.4414" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#e11d48"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="361" font-size="14" font-weight="800" fill="#e11d48">All traffic shifts to AZ a</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Zone failure · 4/9</text><text x="60" y="382" font-size="12.5" class="dg-text">AZ a was built with spare room (N+1). The Multi-AZ database keeps serving.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4414;0.5547" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#d97706"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="361" font-size="14" font-weight="800" fill="#d97706">payments-api gets slow</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Slow dependency · 5/9</text><text x="60" y="382" font-size="12.5" class="dg-text">Replies take 5 s. Each call waits for its 1 s timeout, then fails.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5547;0.6641" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#d97706"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="361" font-size="14" font-weight="800" fill="#d97706">The circuit breaker opens</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Slow dependency · 6/9</text><text x="60" y="382" font-size="12.5" class="dg-text">After 5 timeouts in a row it stops calling payments-api for a while.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6641;0.7813" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#d97706"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="361" font-size="14" font-weight="800" fill="#d97706">A fast, degraded answer</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Slow dependency · 7/9</text><text x="60" y="382" font-size="12.5" class="dg-text">Checkout saves the order as &quot;payment pending&quot; and replies in 80 ms.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7813;0.8906" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#059669"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="361" font-size="14" font-weight="800" fill="#059669">Half-open: one test call</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Recovery · 8/9</text><text x="60" y="382" font-size="12.5" class="dg-text">After 10 s the breaker lets one call through to see if payments is back.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8906" calcMode="discrete" dur="43.52s" repeatCount="indefinite"/><circle cx="36" cy="366" r="14" fill="#059669"/><text x="36" y="371" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="361" font-size="14" font-weight="800" fill="#059669">The breaker closes again</text><text x="578" y="361" text-anchor="end" font-size="10.5" class="dg-muted">Recovery · 9/9</text><text x="60" y="382" font-size="12.5" class="dg-text">The test call was fast, so calls flow again. Full checkout is back.</text></g>
</svg>
```

```steps
#6366f1 | Normal day | Requests are spread over 2 zones | The load balancer sends each request to a healthy pod in AZ a or AZ b.
#e11d48 | Zone failure | AZ b goes down | A power problem takes out AZ b. Requests sent there time out.
#e11d48 | Zone failure | Health checks take AZ b out | Checks to AZ b fail again and again, so its pods get no more traffic.
#e11d48 | Zone failure | All traffic shifts to AZ a | AZ a was built with spare room (N+1). The Multi-AZ database keeps serving.
#d97706 | Slow dependency | payments-api gets slow | Replies take 5 s. Each call waits for its 1 s timeout, then fails.
#d97706 | Slow dependency | The circuit breaker opens | After 5 timeouts in a row it stops calling payments-api for a while.
#d97706 | Slow dependency | A fast, degraded answer | Checkout saves the order as "payment pending" and replies in 80 ms.
#059669 | Recovery | Half-open: one test call | After 10 s the breaker lets one call through to see if payments is back.
#059669 | Recovery | The breaker closes again | The test call was fast, so calls flow again. Full checkout is back.
```

### The problem it solves

Most big outages are not one thing breaking. They are one thing breaking and **everything else reacting badly**:

- One zone goes down, and the remaining servers can't carry the extra load, so they fall over too.
- A dependency gets slow. Every request waits for it, threads fill up, and soon the healthy parts of the service stop answering as well. This is a **cascading failure**.
- A short blip makes thousands of clients retry at the same moment. The retries themselves keep the server down. This is a **retry storm**.
- A new version goes to 100% of users at once, and a bug hits everyone.
- The backups exist, but nobody has ever restored one, and it turns out they don't work.

Reliability engineering adds defenses at every layer, so a small failure stays small.

### A real-life comparison

Think of the electricity in a house. If one heater shorts out, a **circuit breaker** in the fuse box cuts power to that one circuit, so the rest of the house keeps its lights and the wiring doesn't catch fire. A hospital also has a **backup generator** (redundancy) and tests it every month (practice). And when the kitchen of a busy restaurant is full, the host stops seating new tables for a while and offers a shorter menu: that is **load shedding** and **graceful degradation**. Software reliability uses the same ideas.

### Layers of defense

```flow
🧩 | Redundancy | Spare copies across zones, so losing one doesn't matter
⏱️ | Timeouts and retries | Give up on slow calls, retry carefully with backoff and jitter
🔌 | Circuit breakers and bulkheads | Stop calling broken things, keep failures in their own box
🚦 | Overload protection | Rate limits, load shedding, graceful degradation
🚀 | Safe releases | Canary, blue/green, feature flags, automatic rollback
🛟 | Recovery | Backups, failover and disaster recovery you have actually tested
↻ Load tests, chaos experiments and postmortems show which layer to make stronger next
```

### Key words

| Word | Simple meaning |
|---|---|
| **Failure domain** | A group of things that fail together: a node, an Availability Zone (AZ), a region, a config |
| **Redundancy / N+1** | More than one copy, so one can fail. N+1 = enough for peak (N) plus one spare |
| **Timeout / retry / jitter** | Stop waiting after a set time; try again; add randomness to the wait between tries |
| **Idempotent** | Safe to do twice: the result is the same as doing it once |
| **Circuit breaker** | Stops calling a failing dependency for a while, and fails fast instead |
| **Bulkhead** | Separate pools of resources, so one problem can't use up everything |
| **Load shedding** | Refusing some requests on purpose when overloaded, to keep serving the rest |
| **Graceful degradation** | Giving a simpler answer instead of an error when part of the system is down |
| **Liveness / readiness probe** | Kubernetes checks: "should I restart this container?" / "should it get traffic?" |
| **Canary** | Sending a new version to a small part of traffic first |
| **RPO / RTO** | How much data you may lose / how long you may be down after a disaster |

### Check yourself

1. Why can a slow dependency be worse than a dead one?
2. What does jitter add to retries, and why?
3. What is the difference between a liveness and a readiness probe?

> **Tip:** Answers: 1) A dead dependency fails fast. A slow one makes every caller wait, so threads and connections fill up and the caller fails too. Timeouts and circuit breakers turn "slow" into "fast failure". 2) Randomness in the wait time, so clients that failed together don't all retry at the same moment. 3) Liveness failing makes Kubernetes restart the container. Readiness failing only removes the pod from the Service, so it gets no traffic until it is ready again.

## Failure domains and redundancy

> **In simple words:** A failure domain is a group of things that break together. Put copies of everything important in **different** failure domains, with enough spare capacity, so losing one domain leaves enough to serve all users.

| Failure domain | What can go wrong | How to survive it |
|---|---|---|
| **Process / pod** | Crash, memory leak, deadlock | Several replicas, liveness probes, restarts |
| **Node** | Hardware fault, kernel problem, node drained for an upgrade | Replicas spread over nodes, PodDisruptionBudgets |
| **Availability Zone** | Power or network problem in one data center group | Replicas in 2 or 3 AZs, Multi-AZ databases, load balancer across AZs |
| **Region** | A rare, large outage of a whole cloud region | A second region (see "Disaster recovery") |
| **Deploy / config** | A bad version or setting reaches every copy at once | Canary releases, automatic rollback |
| **Dependency** | A shared service (auth, payments, DNS) is down or slow | Timeouts, circuit breakers, fallbacks, caching |
| **Account / credentials** | Deleted resources, expired certificates, a compromised key | Separate accounts, backups in another account, certificate expiry alerts |

The last two rows are easy to forget. Ten replicas in three AZs don't help if all ten get the same bad config at the same second.

### N+1, N+2 and capacity per zone

- **N** is what you need at peak. **N+1** means you can lose one part and still carry peak. **N+2** means you can lose one part **while another is down for maintenance**.
- For zones, the rule is: to survive losing one AZ, each AZ must carry `peak / (number of AZs - 1)`.
  - With **2 AZs**, each one must carry 100% of peak: you pay for double capacity.
  - With **3 AZs**, each one must carry 50% of peak: 150% in total. This is why 3 AZs is the common choice.
- **Static stability:** the spare capacity is already running **before** the failure. Don't plan to "scale up when an AZ fails": during a big AZ outage, many customers try to scale up at the same time, and the tools you need may be slow or busy.

### Series and parallel: the math of availability

When a request must pass through several parts **in a chain** (load balancer, then app, then database), all of them must work, so you **multiply** their availabilities. The chain is always weaker than its weakest part. When you have **spare copies** of one part, the part fails only if **all** copies fail at once. Run it and change the numbers:

```pyrun
# Availability of parts in a chain (series) and of spare copies (parallel)
MIN_PER_30_DAYS = 30 * 24 * 60

def series(*parts):
    """Every part must work: multiply the availabilities."""
    total = 1.0
    for a in parts:
        total *= a
    return total

def parallel(a, copies):
    """Works if at least one copy works (copies fail independently)."""
    return 1 - (1 - a) ** copies

def show(name, a):
    down = (1 - a) * MIN_PER_30_DAYS
    when = f"{down:6.1f} min" if down >= 1 else f"{down * 60:6.3f} s  "
    print(f"{name:<28} {a * 100:11.7f}%   down {when} per 30 days")

lb, app, db = 0.9999, 0.999, 0.9995
show("load balancer", lb)
show("one app copy", app)
show("database", db)
print()
show("LB -> 1 app -> DB (series)", series(lb, app, db))
for n in (2, 3):
    show(f"{n} app copies (parallel)", parallel(app, n))
show("LB -> 2 app copies -> DB", series(lb, parallel(app, 2), db))
print("\nThe chain is weaker than its weakest part. Spares help only the part they copy.")
```

What you'll see: the chain of three parts is down about 69 minutes a month, more than any single part. Two app copies make the app part almost perfect, but the whole chain is still limited by the database (about 26 minutes).

> **Warning:** The parallel formula assumes the copies fail **independently**. Copies with the same bad config, in the same zone, or with the same full disk fail **together**. That's why failure domains matter more than the number of copies.

### Hidden single points of failure

Look for one-of-a-kind parts that everything depends on: one NAT gateway, one database without a standby, one DNS provider, one secrets service, one CI runner that deploys everything, one person who knows how the system works. Draw the request path on a whiteboard and ask for every box: "what happens if this is gone for an hour?"

## Timeouts, retries, backoff and jitter

> **In simple words:** Every call over the network needs a timeout, so you never wait forever. Retry only errors that may go away by themselves, only a few times, with longer and **random** waits between tries. And make sure doing the same request twice is safe.

### Timeouts

- **Every** network call needs a timeout: HTTP clients, database drivers, queue clients. Many libraries have no timeout (or a very long one) by default.
- **Choose it from data.** Look at the latency of the service you call. AWS's Builders' Library article [Timeouts, retries and backoff with jitter](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) describes picking a high percentile (for example p99.9) of the downstream latency, so only a tiny share of good calls is cut off.
- **Too low** cuts off good requests (the ShopNow incident in [Incident Response](#/tool/sre-incidents) was exactly this). **Too high** lets slow calls pile up.
- **Pass the deadline along.** If the user's request has 2 seconds left, the calls it makes shouldn't each wait 5 seconds. gRPC does this with deadlines. With HTTP, send the remaining time in a header and respect it.

### Retries

Retries help with short, random problems (a dropped connection, one overloaded pod). They hurt when the problem is overload, because each retry is **more** load.

| Retry these | Don't retry these |
|---|---|
| Timeouts and connection errors | `400 Bad Request`, `401`, `403`, `404`: trying again gives the same answer |
| `503 Service Unavailable`, `502`, `504` | Errors from a request that isn't idempotent (unless it has an idempotency key) |
| `429 Too Many Requests`, after the time in `Retry-After` | Anything, once your retry budget is used up |

Rules that keep retries safe:

- **Few tries:** usually 2 or 3 in total. Google's SRE book describes giving up after a request has failed 3 times.
- **Retry at one layer only.** If 5 layers each try 3 times, one user click can become `3^5 = 243` calls to the bottom layer. The AWS article above recommends retrying at a single point in the stack.
- **A retry budget:** limit retries to a share of normal traffic. Google's SRE book describes retrying only while retries are below 10% of a client's requests. AWS SDKs use a token bucket for the same purpose.
- **Exponential backoff:** wait longer after each failure, for example 0.1 s, 0.2 s, 0.4 s, 0.8 s, up to a cap.
- **Jitter:** make each wait random. The common "full jitter" formula is `wait = random(0, min(cap, base * 2 ** attempt))`. See the AWS post [Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/).

### See a retry storm

1,000 clients fail together because of a short server blip. Each retries up to 8 times with exponential backoff. The server can answer 100 requests per 0.1 second. Without jitter, every client retries at exactly the same moments, so each wave overloads the server again. With full jitter, the retries spread out:

```pyrun
import random
random.seed(7)

# A server blip at t=0 makes 1000 clients fail together. Each client retries
# with exponential backoff: wait BASE * 2**n seconds (at most CAP), up to TRIES times.
# The server can answer CAPACITY requests per 0.1 s; extra requests in that slot fail.
CLIENTS, BASE, CAP, TRIES, CAPACITY, SLOT = 1000, 0.1, 3.2, 8, 100, 0.1

def run(jitter):
    pending = {}                                  # slot number -> list of next-try numbers
    def schedule(slot, n):
        wait = min(CAP, BASE * 2 ** n)
        if jitter:
            wait = random.uniform(0, wait)        # "full jitter"
        later = max(slot + 1, int(slot + wait / SLOT))
        pending.setdefault(later, []).append(n)
    for _ in range(CLIENTS):
        schedule(0, 0)
    ok = gave_up = tries = peak = 0
    busy = {}
    while pending:
        slot = min(pending)
        group = pending.pop(slot)
        random.shuffle(group)
        tries += len(group)
        peak = max(peak, len(group))
        busy[slot] = busy.get(slot, 0) + len(group)
        ok += min(len(group), CAPACITY)
        for n in group[CAPACITY:]:                # these failed: server too busy
            if n + 1 < TRIES:
                schedule(slot, n + 1)
            else:
                gave_up += 1
    last = max(busy) * SLOT
    print(f"{'Full jitter' if jitter else 'No jitter':<12} got through: {ok:4d}   gave up: {gave_up:3d}   "
          f"retries sent: {tries:5d}   busiest 0.1 s: {peak:4d}   done at {last:4.1f} s")
    return busy

print(f"Server capacity: {CAPACITY} requests per 0.1 s\n")
plain, spread = run(jitter=False), run(jitter=True)

def per_second(busy, sec):
    slots = range(sec * 10, sec * 10 + 10)
    n = sum(busy.get(s, 0) for s in slots)
    hot = any(busy.get(s, 0) > CAPACITY for s in slots)
    return f"{n:5d} {'overloaded' if hot else '':<10}"

print("\nRequests arriving in each second:")
print("second   no jitter          full jitter")
for sec in range(13):
    print(f"{sec:4d}s  {per_second(plain, sec)}   {per_second(spread, sec)}")
```

What you'll see: without jitter, only 800 of 1,000 clients get through, 200 give up, the server is hit by 5,200 retries in synchronized waves (at 0, 1, 3, 6, 9 and 12 seconds) and it takes over 12 seconds. With full jitter, all 1,000 get through in about 3 seconds, with about a third fewer retries. The first retry still lands together (its wait is tiny), but after that the waves dissolve. Try `CAPACITY = 50` or `TRIES = 4`.

### Idempotency: make retries safe

A retry can reach the server even when the first try **also** reached it (the answer got lost on the way back). For reading data, that's harmless. For "charge the customer 50 dollars", it's a disaster.

- **Idempotent** operations give the same result when done twice: `GET`, `PUT` (set to a value), `DELETE`.
- For operations that create something, use an **idempotency key**: the client makes a unique ID for the action and sends it with every retry (many payment APIs use a header such as `Idempotency-Key`). The server stores the ID with the result. When the same ID comes again, it returns the stored result instead of charging again.

## Circuit breakers and bulkheads

> **In simple words:** A circuit breaker watches calls to a dependency. When too many fail, it "opens" and stops calling for a while, returning a fast fallback instead. Later it lets one test call through, and if that works it "closes" again. Bulkheads split resources into separate compartments, so one slow dependency can't use up everything.

### The three states

| State | What happens to calls | Moves to |
|---|---|---|
| **Closed** (normal) | Calls go through. Failures are counted | **Open** when failures pass a limit (for example 5 in a row, or 50% in 10 seconds) |
| **Open** | No calls at all. The caller gets an error or a fallback **at once** | **Half-open** after a wait (for example 10 seconds) |
| **Half-open** | One (or a few) test calls go through | **Closed** if they work, back to **Open** if they fail |

Why this helps: while the breaker is open, the caller doesn't wait for timeouts, doesn't use threads or connections, and doesn't add load to a dependency that is trying to recover.

Here is a tiny circuit breaker. `payments-api` is broken from 15 to 38 seconds. Run it and watch the state changes:

```pyrun
class CircuitBreaker:
    def __init__(self, fail_limit=5, open_seconds=10):
        self.fail_limit = fail_limit      # failures in a row before we open
        self.open_seconds = open_seconds  # how long to stay open
        self.state, self.fails, self.opened_at = "CLOSED", 0, 0.0

    def allow(self, now):
        if self.state == "OPEN" and now - self.opened_at >= self.open_seconds:
            self.move("HALF_OPEN", now)   # time to try one test call
        return self.state != "OPEN"

    def record(self, ok, now):
        if ok:
            self.fails = 0
            if self.state == "HALF_OPEN":
                self.move("CLOSED", now)
        else:
            self.fails += 1
            if self.state == "HALF_OPEN" or self.fails >= self.fail_limit:
                self.move("OPEN", now)
                self.opened_at = now

    def move(self, new, now):
        print(f"t={now:5.1f}s  {self.state:>9} -> {new}")
        self.state, self.fails = new, 0

def payments_ok(now):
    return not (15 <= now < 38)           # payments-api is broken from 15 s to 38 s

TIMEOUT, FAST = 1.0, 0.08                 # seconds: a failed call waits the full timeout
cb = CircuitBreaker()
calls = fallbacks = 0
waited = 0.0
t = 0.0
while t < 60:                             # one checkout request every 0.5 s
    if cb.allow(t):
        calls += 1
        ok = payments_ok(t)
        waited += FAST if ok else TIMEOUT
        cb.record(ok, t)
    else:
        fallbacks += 1                    # degraded answer: "payment pending"
        waited += 0.001
    t += 0.5

no_breaker = sum(TIMEOUT if not payments_ok(i * 0.5) else FAST for i in range(120))
print(f"\nWith breaker: {calls} calls to payments-api, {fallbacks} fast fallbacks, "
      f"{waited:.1f} s spent waiting")
print(f"No breaker:   120 calls, {no_breaker:.1f} s spent waiting on a broken service")
```

What you'll see: the breaker opens at 17 s (after 5 timeouts), tests at 27 s and 37 s (still broken, so it opens again), and closes at 47 s. Callers spend about 12 seconds waiting instead of 52. Notice the trade-off: payments was healthy again at 38 s, but the breaker only noticed at 47 s. A shorter `open_seconds` recovers faster but tests a sick service more often.

### What to return when the breaker is open

A breaker is only as good as its **fallback**:

| Fallback | Example |
|---|---|
| Cached or older data | Show yesterday's product recommendations |
| A safe default | "Shipping: calculated at the next step" |
| Accept now, finish later | Save the order as "payment pending" and finish the payment from a queue |
| A clear, fast error | `503` with `Retry-After`, so the client doesn't wait 30 seconds |

Circuit breakers come in libraries (for example Resilience4j for Java and Polly for .NET) or in a service mesh such as Istio, which can eject unhealthy endpoints (outlier detection) and limit connections per service.

### Bulkheads

A ship is split into watertight compartments called bulkheads: a hole floods one compartment, not the whole ship. In software:

- **Separate connection pools or thread pools per dependency.** If `payments-api` is slow, it can use at most its own 20 connections, and calls to `inventory` still work.
- **Separate deployments for different jobs.** Run the public checkout API and the nightly report job as different Deployments, so a heavy report can't starve checkout.
- **Per-customer limits and cells.** One noisy customer can't use all capacity. Large systems go further and split users into independent copies of the whole stack (cells), so one bad cell affects only some users.

## Overload: rate limiting, load shedding and graceful degradation

> **In simple words:** Every system has a maximum. When more traffic arrives than you can handle, it's better to say "no" quickly to some requests than to say "yes" slowly to all of them and then crash. Choose **which** requests to refuse, and give simpler answers when parts are down.

### Why overload is dangerous

When a server is busier, requests wait in queues. The busier it gets, the faster the wait grows. In a simple queueing model (one server, random arrivals), the average time in the system is `service time / (1 - utilization)`:

| Utilization | Average time in the system |
|---|---|
| 50% | 2 × the service time |
| 80% | 5 × |
| 90% | 10 × |
| 95% | 20 × |

So a service that answers in 100 ms when half busy takes about a second at 90% busy. Clients time out and retry, which adds even more load. That is how one overloaded service becomes an outage.

### The tools

| Tool | Where | What it does | ShopNow example |
|---|---|---|---|
| **Rate limiting** | At the edge (API gateway, load balancer) or in the app | Caps requests per client, per API key or per IP, usually with a token bucket. Over the limit: `429 Too Many Requests` with `Retry-After` | Each partner API key gets 50 requests per second |
| **Load shedding** | In the server | When the server is too busy (queue too long, CPU too high), it rejects new work at once with `503`, before doing any expensive work | Reject new requests when more than 200 are waiting |
| **Priority shedding** | In the server | Under load, drop low-priority work first | Drop "recently viewed" requests before "place order" |
| **Client-side throttling** | In the client | The client notices that many requests are rejected and stops sending some itself | See the formula below |
| **Graceful degradation** | Anywhere | Turn off expensive, optional features to protect the core one | Hide recommendations and reviews during a traffic spike |

Google's SRE book (chapter "Handling Overload") describes **client-side adaptive throttling**. Each client counts, over the last two minutes, how many requests it sent (`requests`) and how many the backend accepted (`accepts`). It then rejects new requests itself with this probability:

```text
reject probability = max(0, (requests - K × accepts) / (requests + 1))
```

With `K = 2` (the value the book prefers), a client stops sending most of its traffic once the backend rejects more than half, which takes pressure off a struggling backend.

> **Tip:** Load shedding must be **cheap**. Rejecting a request should cost almost nothing (check the queue length first, before parsing the body or calling the database). A server that spends a lot of work on each rejection is still overloaded.

## Health checks: liveness, readiness and startup

> **In simple words:** Health checks are small "are you OK?" questions that the platform asks your app again and again. Kubernetes uses them to restart stuck containers and to send traffic only to pods that are ready. Load balancers use them to stop sending traffic to bad servers or whole zones.

### Kubernetes probes

| Probe | Question | When it fails | Typical check |
|---|---|---|---|
| **startupProbe** | "Has the app finished starting?" | Kubernetes waits. After `failureThreshold` failures it restarts the container. Liveness and readiness don't run until startup succeeds | Same endpoint as liveness, with a long total time for slow starters |
| **livenessProbe** | "Is the process stuck?" | The kubelet **restarts** the container | A cheap endpoint that only checks the process itself (not the database) |
| **readinessProbe** | "Can this pod take traffic right now?" | The pod is **removed from the Service** (no traffic), but not restarted. It keeps running during the whole life of the pod | App is warmed up and can serve |

The default probe timings are `periodSeconds: 10`, `timeoutSeconds: 1`, `failureThreshold: 3`, `successThreshold: 1` and `initialDelaySeconds: 0`.

### Mistakes that cause outages

- **A liveness probe that checks the database.** When the database is slow, every pod fails liveness and gets restarted at the same moment. Restarts don't fix the database, and now the app is down too. Liveness should only check the process itself.
- **A readiness probe that checks a shared dependency.** If every pod checks the same database and it has a short blip, **all** pods become not ready, and the Service has no endpoints at all. Users get errors instead of slow answers. Check shared dependencies carefully, or not at all, in readiness.
- **No startup probe for slow apps.** A JVM app that needs 90 seconds to start gets killed by liveness after 30 seconds, again and again (CrashLoopBackOff).
- **A 1-second timeout on a heavy endpoint.** Under load the health endpoint gets slow, probes fail, and healthy pods are restarted exactly when you need them most. Keep health endpoints tiny.

For probe problems in practice, see "Probe failures: Running but not Ready" in [Kubernetes Troubleshooting](#/tool/k8s-troubleshooting).

### Load balancer and DNS health checks

The load balancer also checks every target (pod or instance) and stops sending traffic to targets that fail several checks in a row. If **all** targets in one AZ fail, that zone gets no traffic, which is what happens in the animation. See "Health checks, stickiness and other settings" in [Elastic Load Balancing](#/tool/aws-elb). Route 53 health checks do the same at the DNS level, between regions (see [Route 53](#/tool/aws-route53)). For a zone that is "half sick" (slow but passing checks), AWS's Application Recovery Controller has **zonal shift**, which moves traffic for supported resources away from one AZ for a time you choose (from one minute up to three days).

### Graceful shutdown

When Kubernetes stops a pod (deploy, scale down, node drain), it sends `SIGTERM`, waits `terminationGracePeriodSeconds` (30 seconds by default), then kills it. A well-behaved app on `SIGTERM`: fails readiness so no new traffic arrives, finishes the requests it already has, closes connections, then exits. Without this, every deploy drops some requests.

## Kubernetes reliability settings

> **In simple words:** Kubernetes has built-in reliability features, but you have to switch them on: requests and limits so pods get the CPU and memory they need, probes, spreading pods over zones and nodes, a disruption budget so maintenance never takes too many pods down, and autoscaling for traffic changes.

### Requests and limits

| Setting | Meaning | Advice |
|---|---|---|
| `requests.cpu` / `requests.memory` | What the scheduler reserves for the pod. The HPA's CPU percentage is measured against `requests.cpu` | Set them for every container, from real usage (for example the p95 of a normal day) |
| `limits.memory` | The most memory the container may use. Above it, it is killed (`OOMKilled`) | Many teams set it equal to the memory request, so memory use is predictable |
| `limits.cpu` | The most CPU it may use. Above it, it is slowed down (throttled), not killed | Optional. Throttling can add latency, so many teams skip CPU limits for latency-sensitive apps |

### A reliable Deployment

The `checkout` Deployment of ShopNow with requests, probes, zone and node spreading, and a rolling update that never removes a pod before its replacement is ready:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  namespace: shop
spec:
  # no "replicas": the HorizontalPodAutoscaler below sets the number of pods
  selector:
    matchLabels:
      app: checkout
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0        # never go below the current number of ready pods
      maxSurge: 25%            # add new pods first, then remove old ones
  template:
    metadata:
      labels:
        app: checkout
    spec:
      terminationGracePeriodSeconds: 30
      topologySpreadConstraints:
      - maxSkew: 1                                  # zones differ by at most 1 pod
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: DoNotSchedule            # a hard rule for zones
        labelSelector:
          matchLabels:
            app: checkout
      - maxSkew: 1
        topologyKey: kubernetes.io/hostname
        whenUnsatisfiable: ScheduleAnyway           # a soft rule for nodes
        labelSelector:
          matchLabels:
            app: checkout
      containers:
      - name: checkout
        image: registry.example.com/shop/checkout:1.8.0
        ports:
        - containerPort: 8080
        resources:
          requests:
            cpu: 250m
            memory: 256Mi
          limits:
            memory: 256Mi
        startupProbe:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 5
          failureThreshold: 24     # up to 2 minutes to start
        livenessProbe:
          httpGet:
            path: /healthz         # checks only the process itself
            port: 8080
          periodSeconds: 10
          timeoutSeconds: 2
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /ready           # "can I serve traffic right now?"
            port: 8080
          periodSeconds: 5
          failureThreshold: 2
```

About `topologySpreadConstraints`:

- `topologyKey` is a node label. `topology.kubernetes.io/zone` groups nodes by AZ, `kubernetes.io/hostname` by node.
- `maxSkew: 1` means the number of matching pods in any two groups may differ by at most one.
- `DoNotSchedule` is a hard rule: the pod stays `Pending` rather than break it. `ScheduleAnyway` is a preference.
- Spreading is only checked when pods are **scheduled**. After a zone comes back, or after a scale-down, the pods are not moved by themselves, so the spread can stay uneven until the next rollout. The Kubernetes docs suggest a tool such as the Descheduler to rebalance.

> **Note:** Leave `replicas` out of a Deployment when an HPA manages it. Otherwise every `kubectl apply` (or Argo CD sync) resets the number of pods to the value in the file, fighting the autoscaler. A new Deployment without `replicas` starts with 1 pod until the HPA scales it to `minReplicas`.

### PodDisruptionBudget: limit voluntary disruptions

A **PodDisruptionBudget** (PDB) tells Kubernetes how many pods of an app may be down at the same time because of **voluntary** disruptions: node drains, cluster upgrades, the cluster autoscaler removing a node. It does not protect against involuntary ones like a node crashing.

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: checkout
  namespace: shop
spec:
  maxUnavailable: 1                          # drains evict at most 1 checkout pod at a time
  unhealthyPodEvictionPolicy: AlwaysAllow    # pods that are not ready may always be evicted
  selector:
    matchLabels:
      app: checkout
```

- The Kubernetes docs recommend `maxUnavailable` over `minAvailable` for apps run by a Deployment, because it adjusts by itself when the number of replicas changes.
- `unhealthyPodEvictionPolicy: AlwaysAllow` (stable since Kubernetes 1.31) lets drains evict pods that are running but not ready, for example in `CrashLoopBackOff`. With the default (`IfHealthyBudget`), a broken app can block node drains and cluster upgrades.
- Never set `maxUnavailable: 0` (or `minAvailable` equal to the replicas): no pod could ever be evicted, and node maintenance gets stuck.

### HorizontalPodAutoscaler

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: checkout
  namespace: shop
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: checkout
  minReplicas: 6          # 2 per zone: enough to survive losing one zone at normal traffic
  maxReplicas: 30
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60      # % of requests.cpu, leaves headroom for spikes
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100                  # may double the pods...
        periodSeconds: 30           # ...every 30 seconds
    scaleDown:
      stabilizationWindowSeconds: 300   # wait 5 minutes of lower load before removing pods
      policies:
      - type: Pods
        value: 2
        periodSeconds: 60
```

How the HPA decides: every 15 seconds (by default) it computes `desired = ceil(current × current value / target value)`. With 6 pods at 90% CPU and a target of 60%, it asks for `ceil(6 × 90 / 60) = 9` pods. It ignores changes within a tolerance of 10% to avoid flapping, and by default waits 300 seconds before scaling down.

> **Warning:** CPU-based autoscaling needs `requests.cpu` on every container, or the HPA can't compute a percentage and does nothing. And it reacts in minutes, not seconds: new pods must be scheduled, pulled and pass readiness. Keep enough `minReplicas` for sudden spikes, and remember that new **nodes** (from the cluster autoscaler or Karpenter) take even longer.

## Capacity planning: headroom, Little's law and forecasting

> **In simple words:** Capacity planning answers "how many pods (or servers) do we need, now and in six months, with enough spare room to survive a failure and a traffic spike?" Measure what one pod can handle, use simple math to find how many you need, and check it again as traffic grows.

### The steps

1. **Measure peak traffic**, not the average: the busiest minute of the busiest day (and known events like sales).
2. **Measure what one pod can do**, with a load test (next section), at the latency your SLO needs.
3. **Add headroom** (spare capacity above the peak) for spikes and for losing a zone (N+1).
4. **Forecast** growth: organic growth, launches, marketing events.
5. **Check the limits around you**: database connections, cloud service quotas, IP addresses in subnets, third-party rate limits. They often run out before CPU does.
6. **Review** it every quarter, and after every big change in traffic or latency.

### Little's law

**Little's law** links three numbers for any system that is in a steady state:

```text
L  =  λ  ×  W
in-flight requests  =  arrival rate (per second)  ×  time each request spends inside (seconds)
```

If 400 requests arrive per second and each one takes 0.12 seconds, then on average `400 × 0.12 = 48` requests are inside the service at any moment. If each pod can work on 8 requests at once, you need at least 6 pods running at 100%. Run the calculation with headroom, zone failure and growth:

```pyrun
from math import ceil

# Little's law: L = lambda x W
# in-flight requests = arrival rate (per second) x time each one takes (seconds)
peak_rps = 400          # lambda: requests per second at the busiest hour
latency_s = 0.120       # W: average time a request spends in the service
per_pod = 8             # requests one pod can work on at the same time
zones = 3

in_flight = peak_rps * latency_s
print(f"In flight at peak: {peak_rps} x {latency_s} s = {in_flight:.0f} requests")

normal_target = 0.60    # keep pods at or below 60% busy on a normal day
failover_max = 0.90     # with one zone lost, up to 90% busy is OK for a while

pods_normal = ceil(in_flight / (per_pod * normal_target))
pods_survivors = ceil(in_flight / (per_pod * failover_max))     # needed in the zones left
pods_az_safe = ceil(pods_survivors / (zones - 1)) * zones       # same count in every zone
pods = max(pods_normal, pods_az_safe)
print(f"Pods for 60% busy:        {pods_normal}")
print(f"Pods to survive 1 zone:   {pods_az_safe} ({pods_az_safe // zones} per zone)")
print(f"Run: {pods} pods, {ceil(pods / zones)} per zone")

print("\nSame traffic, but a dependency gets slow (pods 100% busy, no headroom at all):")
for w in (0.12, 0.5, 1.0, 5.0):
    print(f"  latency {w:4.2f} s -> {peak_rps * w:5.0f} in flight -> {ceil(peak_rps * w / per_pod):4d} pods just to keep up")

growth = 0.08           # traffic grows 8% a month
print("\nForecast with 8% growth a month:")
for month in (3, 6, 12):
    rps = peak_rps * (1 + growth) ** month
    need = max(ceil(rps * latency_s / (per_pod * normal_target)),
               ceil(ceil(rps * latency_s / (per_pod * failover_max)) / (zones - 1)) * zones)
    print(f"  in {month:2d} months: {rps:5.0f} req/s -> {need} pods")
```

What you'll see: 12 pods (4 per zone) cover today's peak with headroom and survive a zone failure. The middle table is the important lesson: **if latency goes from 0.12 s to 1 s, you need 8 times more pods for the same traffic**. That is Little's law explaining cascading failures, and why timeouts and circuit breakers are capacity tools too.

> **Cost:** Headroom costs money every hour. Use the numbers to have an honest discussion: "in this example, surviving a zone failure at peak costs 2 more pods than 60% headroom alone (12 instead of 10)". Cheaper options exist, such as shedding optional features during a zone outage, but decide that **before** the outage.

## Load testing with k6

> **In simple words:** A load test sends fake but realistic traffic to your service to see how much it can handle and where it breaks, before real users find out. k6 is a free, open-source load testing tool from Grafana Labs: you write the test in JavaScript and run it from the command line.

### Kinds of load tests

The k6 documentation names six types:

| Type | Load | Question it answers |
|---|---|---|
| **Smoke** | A few users, short | Does the script work? Is the system OK with minimal load? |
| **Average-load** | Normal expected traffic | Do we meet the SLO on a normal day? |
| **Stress** | Above normal, up to peak and beyond | What happens at our busiest hour? |
| **Spike** | A sudden, short burst | Do we survive a flash sale or a TV ad? |
| **Soak** | Normal load for hours | Memory leaks, full disks, connection leaks? |
| **Breakpoint** | Rising until it breaks | Where is the limit, and how does it fail? |

### Install and write a test

```bash
# macOS
brew install k6
# Windows
winget install k6 --source winget
# Docker (any system)
docker pull grafana/k6
```

On Debian or Ubuntu, add the k6 apt repository as shown in the [k6 install guide](https://grafana.com/docs/k6/latest/set-up/install-k6/), then `sudo apt-get install k6`.

Save this as `checkout-load.js`. It uses an **arrival-rate** executor: k6 starts a fixed number of requests per second, whether or not the server keeps up (an "open model", like real users who don't wait for each other):

```javascript
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

export const options = {
  scenarios: {
    checkout: {
      executor: 'ramping-arrival-rate',
      startRate: 10,          // requests per timeUnit at the start
      timeUnit: '1s',
      preAllocatedVUs: 50,    // virtual users ready to send requests
      maxVUs: 200,
      stages: [
        { target: 50, duration: '1m' },   // ramp up to 50 requests per second
        { target: 50, duration: '3m' },   // stay there
        { target: 0, duration: '30s' },   // ramp down
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],      // less than 1% errors
    http_req_duration: ['p(95)<300'],    // 95% of requests faster than 300 ms
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/`);
  check(res, { 'status is 200': (r) => r.status === 200 });
}
```

Run it:

```bash
k6 run -e BASE_URL=http://localhost:3333 checkout-load.js
```

At the end k6 prints a summary with every metric (`http_req_duration` with avg, p(90) and p(95), `http_req_failed`, `iterations` and more) and marks each threshold as passed or failed. If a threshold fails, **k6 exits with a non-zero code**, so a CI pipeline step fails. That makes thresholds a simple performance gate before a release. A threshold written as an object with `abortOnFail: true` also stops the test early when it fails, which protects shared environments.

> **Tip:** Write thresholds that match your SLOs (for example "p95 below 300 ms, errors below 0.1%"). Then a load test answers a business question, "will we meet the SLO at Black Friday traffic?", not just "how fast is it?"

> **Warning:** Only load test systems that you own, and tell the team (and your cloud provider's rules, if they ask for notice) before a big test. Load tests can cost money (autoscaling, data transfer) and can trigger real alerts and pages. For practice, run a demo app such as QuickPizza on your own machine (see the lab).

## Chaos engineering

> **In simple words:** Chaos engineering means breaking things **on purpose**, in a controlled way, to check that your system survives as you expect. You start with a guess ("if one pod dies, users won't notice"), make the failure happen, watch, and stop at once if users get hurt. Every surprise is a weakness you found before a real outage did.

### The principles

The [Principles of Chaos Engineering](https://principlesofchaos.org/) describe the method:

1. **Define the steady state**: a measurable sign that the system works for users, such as "checkout success rate above 99.9% and p95 below 300 ms".
2. **Make a hypothesis**: "the steady state will continue when X fails".
3. **Introduce real-world events**: kill pods, add latency, fill a disk, block a dependency, lose a zone.
4. **Try to disprove the hypothesis** by comparing the experiment with the steady state.
5. **Minimize the blast radius**: start small (one pod, in staging), have a stop button, then grow.
6. Run experiments in production when you are confident, and **automate** them so they run again and again.

### An experiment plan

Write this down before every experiment:

```text
Name:          Kill one checkout pod during normal traffic
Hypothesis:    Checkout success stays above 99.9% and p95 below 300 ms when 1 of 6 pods is killed
Steady state:  checkout success rate and p95 latency (dashboard link), measured 15 min before
Blast radius:  1 pod in namespace shop, staging first, then production at low traffic
Stop when:     success rate below 99.5% for 2 minutes, or anyone on the team says stop
Rollback:      delete the experiment object; Kubernetes recreates the pod anyway
Watchers:      the experiment owner + the on-call engineer, who is told in advance
Result:        (fill in) what happened, surprises, action items
```

### Chaos Mesh on Kubernetes

[Chaos Mesh](https://chaos-mesh.org/) is an open-source (CNCF) chaos tool for Kubernetes. Experiments are Kubernetes objects. Kill one random `checkout` pod:

```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: PodChaos
metadata:
  name: kill-one-checkout-pod
  namespace: shop
spec:
  action: pod-kill          # also: pod-failure, container-kill
  mode: one                 # pick one matching pod at random
  selector:
    namespaces:
      - shop
    labelSelectors:
      app: checkout
```

Add 2 seconds of network delay to `payments-api` for 5 minutes, to test timeouts and the circuit breaker:

```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata:
  name: slow-payments
  namespace: shop
spec:
  action: delay
  mode: all
  selector:
    namespaces:
      - shop
    labelSelectors:
      app: payments-api
  delay:
    latency: '2s'
    correlation: '100'
    jitter: '0ms'
  duration: '5m'
```

Delete the object to stop an experiment early: `kubectl delete networkchaos slow-payments -n shop`.

### AWS Fault Injection Service (FIS)

**AWS FIS** runs fault experiments against AWS resources. An **experiment template** has:

- **Actions**: what to break. Examples from the FIS action list: `aws:ec2:stop-instances`, `aws:ec2:terminate-instances`, `aws:eks:pod-delete`, `aws:eks:pod-network-latency`, `aws:rds:failover-db-cluster`, `aws:network:disrupt-connectivity`, `aws:fis:inject-api-throttle-error`.
- **Targets**: which resources, found by tags, filters (for example one AZ) and a selection mode (`ALL`, `COUNT(n)` or `PERCENT(n)`).
- **Stop conditions**: CloudWatch alarms. If an alarm goes into the ALARM state, FIS stops the experiment. A stopped experiment can't be resumed.
- **An IAM role** that FIS uses to perform the actions.

A template that stops one `checkout` instance in one AZ for 5 minutes, and stops early if the checkout SLO alarm fires:

```json
{
  "description": "Stop one checkout instance in us-east-1a for 5 minutes",
  "targets": {
    "checkoutInstance": {
      "resourceType": "aws:ec2:instance",
      "resourceTags": { "app": "checkout" },
      "filters": [{ "path": "Placement.AvailabilityZone", "values": ["us-east-1a"] }],
      "selectionMode": "COUNT(1)"
    }
  },
  "actions": {
    "stopOne": {
      "actionId": "aws:ec2:stop-instances",
      "parameters": { "startInstancesAfterDuration": "PT5M" },
      "targets": { "Instances": "checkoutInstance" }
    }
  },
  "stopConditions": [
    { "source": "aws:cloudwatch:alarm",
      "value": "arn:aws:cloudwatch:us-east-1:123456789012:alarm:checkout-slo-fast-burn" }
  ],
  "roleArn": "arn:aws:iam::123456789012:role/fis-experiment-role"
}
```

FIS also has a **scenario library** with ready-made multi-step experiments, for example **AZ Availability: Power Interruption**, which injects the expected symptoms of a complete power loss in one Availability Zone, and **Cross-Region: Connectivity**.

> **Note:** **LitmusChaos** is another open-source CNCF chaos tool for Kubernetes, with a web portal and a hub of ready-made experiments. Chaos Mesh, LitmusChaos and FIS overlap a lot. Pick one that fits where your workloads run, and spend your energy on good hypotheses and stop conditions, not on the tool.

> **Tip:** Run experiments as a **game day**: the team breaks something together and practices the incident response at the same time (alerts, runbooks, roles, updates), then writes a short report. See "Practice: game days and drills" in [Incident Response](#/tool/sre-incidents).

## Safe releases: canary, blue/green and automatic rollback

> **In simple words:** Most outages start with a change. So release changes in small steps: first to a few users, watch the numbers, then to more. If the numbers get worse, roll back automatically. Feature flags let you turn a feature off in seconds without a deploy.

**Progressive delivery** means the new version reaches users in steps (for example 10%, 30%, 60%, 100%), metrics are checked at each step, and bad numbers mean automatic rollback. A bug then hits a small share of users for a few minutes, instead of everyone until someone notices.

| Strategy | How it works | Good for | Watch out for |
|---|---|---|---|
| **Rolling update** | Replace pods a few at a time (Kubernetes default) | Most apps | No real control of traffic share, no automatic metric check |
| **Blue/green** | Run the new version (green) next to the old one (blue), test it, then switch all traffic at once | Fast, complete switch and rollback | Needs double capacity during the switch. Database changes must work for both |
| **Canary** | Send a small share of traffic to the new version, check metrics, increase step by step | Catching bugs that only real traffic shows | Needs good metrics, and enough traffic for the canary's numbers to mean something |
| **Feature flags** | Ship code switched off, turn it on for some users from a flag service | Separating "deploy" from "release", fast kill switches | Old flags pile up. Delete flags after full rollout |

### Canary with automatic rollback: Argo Rollouts

[Argo Rollouts](https://argo-rollouts.readthedocs.io/) is a Kubernetes controller from the Argo project that adds canary and blue/green strategies. A `Rollout` replaces the `Deployment`, and an `AnalysisTemplate` says which metric to check. If the analysis fails, the rollout is **aborted**: the canary weight goes back to zero and the stable version gets all the traffic. It works well together with [Argo CD](#/tool/argocd).

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: error-rate
  namespace: shop
spec:
  args:
  - name: service
  metrics:
  - name: error-rate
    interval: 1m                       # measure every minute while the rollout runs
    failureLimit: 1                    # a second failed measurement fails the analysis
    successCondition: result[0] < 0.01 # less than 1% of requests may fail
    provider:
      prometheus:
        address: http://prometheus-server.monitoring.svc:80
        query: |
          sum(rate(http_requests_total{service="{{args.service}}",code=~"5.."}[2m]))
          /
          sum(rate(http_requests_total{service="{{args.service}}"}[2m]))
---
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: checkout
  namespace: shop
spec:
  replicas: 10
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      containers:
      - name: checkout
        image: registry.example.com/shop/checkout:1.9.0
        ports:
        - containerPort: 8080
  strategy:
    canary:
      analysis:                        # background analysis: runs during the steps below
        templates:
        - templateName: error-rate
        startingStep: 1                # start after the first setWeight
        args:
        - name: service
          value: checkout
      steps:
      - setWeight: 10
      - pause: {duration: 5m}
      - setWeight: 30
      - pause: {duration: 5m}
      - setWeight: 60
      - pause: {duration: 10m}
```

Notes:

- `failureLimit` is how many failed measurements are allowed before the analysis fails (default 0). The query returns a list, so the condition reads `result[0]`.
- Without a traffic router (a service mesh or a supported ingress), Argo Rollouts reaches the weight by changing the **number** of canary pods, so 10% of 10 replicas is 1 pod, and weights are approximate.
- The query above measures **all** checkout pods together. In real setups, filter it to the canary pods, or compare canary and stable, so the stable pods don't hide a bad canary.
- Use the SLO in the analysis: if the canary would burn the error budget too fast, roll back. That is "automatic rollback on SLO".

Watch and control it with the kubectl plugin:

```bash
kubectl argo rollouts get rollout checkout -n shop --watch
kubectl argo rollouts promote checkout -n shop     # skip the current pause
kubectl argo rollouts abort checkout -n shop       # stop and go back to stable
```

### Feature flags and kill switches

- Wrap risky new features in a flag. If a feature misbehaves, turn it off in seconds: no build, no deploy.
- Keep **kill switches** for expensive optional features (recommendations, search suggestions), so the on-call engineer can shed them during overload.
- Test both "on" and "off", give each flag an owner, and delete it after full rollout.
- [OpenFeature](https://openfeature.dev/) is a CNCF project that gives one standard API for many flag tools, so you can change the tool without changing the code.

### Database changes: expand and contract

A rollback of code is easy. A rollback of a database change is hard. Use **expand and contract**: first add the new column or table in a way the old code ignores (expand), deploy code that writes both, move the data, switch reads, and only weeks later remove the old column (contract). At every step, the previous version of the app still works, so you can always roll back the code.

## Disaster recovery: RPO, RTO and the four strategies

> **In simple words:** Disaster recovery (DR) is your plan for a really big failure: a whole region down, a deleted database, ransomware. Two numbers drive the plan: how much data you may lose (RPO) and how long you may be down (RTO). Lower numbers cost more. A plan you haven't tested is only a hope.

| Term | Question | Example |
|---|---|---|
| **RPO** (recovery point objective) | How much data, measured in time, may we lose? | RPO 5 minutes: after recovery, at most the last 5 minutes of orders are missing |
| **RTO** (recovery time objective) | How long may the service be down? | RTO 1 hour: checkout works again within 1 hour |

### The four strategies

AWS's guidance for multi-region DR describes four strategies, in order of rising cost and complexity. The typical RPO and RTO values come from the AWS Well-Architected Reliability guidance ([REL13-BP02](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_disaster_recovery.html)):

| Strategy | What runs in the recovery region | Typical RPO | Typical RTO | Cost |
|---|---|---|---|---|
| **Backup and restore** | Only backups. Infrastructure is rebuilt from code when needed | Hours | 24 hours or less | Lowest |
| **Pilot light** | Data is replicated and live (databases, storage). App servers are not running, but can be created quickly | Minutes | Tens of minutes | Low |
| **Warm standby** | A smaller but fully working copy of the whole system, always running. Scale it up to take full traffic | Seconds | Minutes | Higher |
| **Multi-site active/active** | Full copies in two or more regions, all serving users at the same time | Near zero | Potentially zero | Highest |

The [AWS disaster recovery whitepaper](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html) explains the difference between pilot light and warm standby simply: pilot light can't serve requests until you take action first, while warm standby can take traffic right away, at reduced capacity. A warm standby scaled to full size is called **hot standby**.

### Rules for real DR

- **Replication is not a backup.** Replication copies mistakes and corruption to the other region in seconds. You also need point-in-time backups, ideally in another account that the main account can't delete (see "Copy backups to another Region and account" and "Vault Lock" in [AWS Backup](#/tool/aws-backup)).
- **Infrastructure as code** is part of DR. Without it, "restore" means weeks of clicking.
- **Fail over with data plane actions**, not control plane ones. AWS's guidance is to rely on things that keep working during a big event (for example Route 53 health checks, or ARC routing controls), not on creating or changing resources in the middle of the disaster.
- **Decide who decides.** Automatic failover can fire on a false alarm and cause data loss, so many teams use a manual decision with automated steps (one command or button). Plan the **failback** to the main region too.
- **Test it.** Restore a backup into a fresh environment every month and time it. Run a failover drill at least once or twice a year. Compare the real numbers with your RPO and RTO.
- **Multi-AZ first.** For most teams, running in 3 AZs with Multi-AZ databases (see [Amazon RDS](#/tool/aws-rds)) plus tested cross-region backups is the right first step. Multi-region active/active is complex and expensive; choose it only when the business really needs it.

## Production readiness review

> **In simple words:** Before a new service gets real users (or gets support from the on-call team), walk through a checklist together: SLOs, alerts, runbooks, capacity, redundancy, releases, backups, security. It finds the gaps while fixing them is still cheap.

Google's SRE teams use a **production readiness review** (PRR) before they take on a service. A light version works for any team. Copy this checklist and add your own rules:

| Area | Ready when... |
|---|---|
| **SLOs** | SLIs and SLOs are defined, measured and on a dashboard. An error budget policy exists ([SRE Basics](#/tool/sre-basics)) |
| **Alerts** | SLO burn-rate alerts page the right rotation. Every alert has a runbook ([Alerting and On-call](#/tool/sre-alerting)) |
| **Runbooks** | How to roll back, scale, fail over, restart, and where the logs are |
| **Redundancy** | At least 2 replicas (better 3) across zones, topology spread, PodDisruptionBudget, Multi-AZ database |
| **Health checks** | Liveness, readiness and startup probes that follow the rules in this guide. Graceful shutdown works |
| **Resources** | Requests set for every container, memory limits, an HPA with tested min and max |
| **Dependencies** | Listed, with timeouts, retry rules, circuit breakers and fallbacks for each. Which ones are hard dependencies? |
| **Capacity** | Load-tested to peak plus headroom. Quotas and database connection limits checked |
| **Releases** | Canary or blue/green with automatic rollback, or at least a one-command rollback. Feature flags for risky features |
| **Data** | Backups on, restore tested, RPO and RTO agreed |
| **Security** | Secrets in a secret store, least-privilege access, images scanned |
| **Chaos** | At least one game day (pod loss, dependency latency) done, with findings fixed |
| **Ownership** | An owning team, an on-call rotation, an escalation path, a place for postmortems |

## Eliminating toil with automation

> **In simple words:** Toil is manual, repetitive work that a machine could do, like restarting a stuck job every night. It grows with the system and leaves no time for real improvements. Measure it, then automate the biggest pieces step by step, carefully, because automation can break things too.

Toil is explained in [SRE Basics](#/tool/sre-basics) (Google's SRE book suggests keeping it below 50% of an SRE's time). Here is how to actually reduce it.

### 1. Measure it

For two weeks, every on-call engineer notes each manual task: what, how long, how often. Then sort by **total time per month**. The top 3 items are your automation backlog.

### 2. Climb the automation ladder

You don't have to jump to full automation at once. Each step pays off:

| Step | Example: "disk on a log server fills up" |
|---|---|
| 1. Written runbook | A runbook page with the exact cleanup commands |
| 2. Script | `cleanup-logs.sh --host <name> --dry-run` does the steps |
| 3. Self-service | Anyone runs it safely from a chat button or a CI job |
| 4. Automatic | A scheduled job deletes logs older than 7 days |
| 5. Designed away | Logs are shipped to central storage; the node keeps none |

### 3. Automate safely

Automation runs fast and everywhere, so its mistakes do too:

- **Dry run first**, log every action, and make it idempotent (safe to run twice).
- **Limit the blast radius and the rate**: one host or pod at a time, for example "restart at most 2 pods per 10 minutes". An unlimited auto-restarter can restart everything during a dependency outage.
- **Have an off switch** for the on-call engineer, and **alert when automation fires too often**: it may be hiding a real problem.

Common toil that teams automate away: certificate renewal (cert-manager), scaling (HPA, cluster autoscaler), rollback on bad metrics (Argo Rollouts), disk cleanup, dependency updates (bots that open pull requests), access requests, and creating new environments from code ([Terraform](#/tool/terraform), [Helm](#/tool/helm-environments)).

## Lab: make a service survive failures

> **In simple words:** Practice time: run a small app on a 3-zone kind cluster with probes, spreading and a disruption budget, drain a node and kill pods while traffic flows, run a k6 load test, and size the service with Little's law.

You need Docker, kind, kubectl and Helm (all ready on the [Practice lab](#/lab) machine), and k6.

1. **Create a cluster with 3 "zones".** kind can put labels on nodes. Save as `kind-3az.yaml` and run `kind create cluster --name rel-lab --config kind-3az.yaml`:

```yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
- role: worker
  labels:
    topology.kubernetes.io/zone: zone-a
- role: worker
  labels:
    topology.kubernetes.io/zone: zone-b
- role: worker
  labels:
    topology.kubernetes.io/zone: zone-c
```

2. **Deploy a test app** with probes, zone spreading and a PDB. [podinfo](https://github.com/stefanprodan/podinfo) is a small demo app with `/healthz`, `/readyz` and `/delay/{seconds}` endpoints. Save as `web.yaml` and run `kubectl apply -f web.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 6
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: DoNotSchedule
        labelSelector:
          matchLabels:
            app: web
      containers:
      - name: podinfo
        image: stefanprodan/podinfo:6.17.0
        ports:
        - containerPort: 9898
        livenessProbe:
          httpGet:
            path: /healthz
            port: 9898
        readinessProbe:
          httpGet:
            path: /readyz
            port: 9898
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 9898
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web
spec:
  maxUnavailable: 1
  unhealthyPodEvictionPolicy: AlwaysAllow
  selector:
    matchLabels:
      app: web
```

3. **Check the spread, then "lose" zone-a.** `kubectl get pods -o wide` shows 2 pods on each worker. In a second terminal, run `kubectl get pods -o wide -w`. Then drain the zone-a node: `kubectl drain rel-lab-worker --ignore-daemonsets --delete-emptydir-data`. What you should see:

- The first evicted pod's replacement stays `Pending`. The cordoned node still counts as zone-a (taints are ignored in spread math by default), and with 0 pods there, a third pod in zone-b or zone-c would break `maxSkew: 1`.
- Now 1 pod is unavailable, so the PDB blocks the next eviction. `kubectl drain` keeps retrying with "Cannot evict pod as it would violate the pod's disruption budget". Press Ctrl+C.
- Discuss: during a real zone outage, do you want this hard rule? Change the zone rule to `whenUnsatisfiable: ScheduleAnyway`, apply, and drain again: now the pods move to the other zones. Finish with `kubectl uncordon rel-lab-worker`.

4. **Send traffic while you break things.** Run `kubectl port-forward svc/web 3333:80` in one terminal, then run the k6 script from this guide with `-e BASE_URL=http://localhost:3333` in another. While it runs, delete one pod: `kubectl delete $(kubectl get pods -l app=web -o name | head -n 1)`. Or install Chaos Mesh with Helm (kind uses containerd, see the [Chaos Mesh Helm guide](https://chaos-mesh.org/docs/production-installation-using-helm/)) and apply the `PodChaos` from this guide with namespace `default` and label `app: web`. Did the thresholds still pass?
5. **Test a slow dependency.** Change the k6 script to call `/delay/2` and set the threshold to `p(95)<1000`. Watch the test fail, then explain the result with Little's law: how many requests are in flight at 50 requests per second when each takes 2 seconds? (The same law explains why k6 now needs about 100 virtual users.)
6. **Size it.** Measure how many requests per second one pod can serve at your latency target (a breakpoint test against a single replica), then put your numbers into the Little's law script and decide how many pods you need for 3 zones.
7. **Optional: canary.** Install Argo Rollouts and its kubectl plugin ([installation page](https://argo-rollouts.readthedocs.io/en/stable/installation/)), turn `web` into a `Rollout` with the canary steps from this guide (skip the analysis if you have no Prometheus), change the image tag, watch with `kubectl argo rollouts get rollout web --watch`, then try `abort`.
8. **Write it up** like a game day report: hypothesis, what you did, what happened, what surprised you, two action items.
9. **Clean up:** `kind delete cluster --name rel-lab`.

> **Tip:** QuickPizza, the demo app used in the k6 docs, also runs locally: `docker run --rm -it -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest`.

### Cheat sheet

| Topic | Remember |
|---|---|
| Zones | To survive losing 1 of N zones, each zone carries `peak / (N - 1)`. 3 zones = 150% total capacity |
| Availability math | Series: multiply. Parallel: `1 - (1 - a)^n`, only if failures are independent |
| Timeouts | On every call, from the callee's high-percentile latency, passed down as a deadline |
| Retries | Only transient errors, 2-3 tries, one layer, a retry budget, exponential backoff + full jitter |
| Full jitter | `wait = random(0, min(cap, base * 2 ** attempt))` |
| Idempotency | Retries must be safe: use idempotency keys for create and pay operations |
| Circuit breaker | Closed → Open (fail fast) → Half-open (one test) → Closed. Needs a good fallback |
| Overload | Rate limit (429), shed load early (503), drop low priority first, degrade gracefully |
| Probes | Liveness: process only, restarts. Readiness: traffic on/off. Startup: for slow starters |
| PDB | `policy/v1`, `maxUnavailable: 1`, `unhealthyPodEvictionPolicy: AlwaysAllow` |
| Spread | `topologySpreadConstraints` with `topology.kubernetes.io/zone`, `maxSkew: 1` |
| HPA | `autoscaling/v2`, needs `requests.cpu`, `desired = ceil(current × current/target)` |
| Little's law | in-flight = arrival rate × latency. Slower dependency = more pods needed |
| k6 | `k6 run -e BASE_URL=... test.js`, thresholds fail the run with a non-zero exit code |
| Chaos | Steady state, hypothesis, small blast radius, stop conditions, then grow |
| Canary | Argo Rollouts `Rollout` + `AnalysisTemplate`; failed analysis = abort to stable |
| DR | Backup/restore (hours) → pilot light → warm standby → active/active (near zero). Test restores |
| Readiness review | SLOs, alerts, runbooks, redundancy, probes, capacity, releases, backups, chaos, owner |
