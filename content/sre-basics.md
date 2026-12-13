# SRE Basics: SLIs, SLOs, Error Budgets

Site Reliability Engineering (SRE) is a way to run software in production so that users can trust it, without slowing the team down. This guide starts from zero: what "reliable" means to a user, how to measure it with an **SLI**, how to set a target called an **SLO**, and how the **error budget** helps the team decide when to ship new features and when to fix reliability first. Then it covers toil, the four golden signals, observability, and how to start in a real team.

> **Note:** You don't need to install anything. The examples use **ShopNow**, a made-up online shop, and its `shop` app. The **try it** blocks run Python right in your browser, so you can calculate SLOs and error budgets yourself. The Prometheus queries are for later: you can try them with the [Prometheus and Grafana guide](#/tool/prometheus-grafana).

> **Tip:** This is the first guide of the SRE section. After it: [Alerting and On-call](#/tool/sre-alerting), [Incident Response and Postmortems](#/tool/sre-incidents) and [Reliability Engineering: Advanced](#/tool/sre-reliability).

## Start here: SRE in simple words

> **In simple words:** Users don't care about your servers. They care if the page opens, if it's fast, and if their payment works. SRE measures exactly that, sets a realistic target ("99.9% of checkouts work"), and treats the small rest (0.1%) as a **budget** the team may spend on changes. When the budget is gone, the team stops risky changes and fixes reliability first.

### Watch how it works

```svg Watch it work: requests flow from users to the shop app, monitoring counts good and bad ones into an SLI, the SLI is compared with the SLO, a bad release uses up the error budget, and the team freezes risky releases to fix reliability. The animation loops.
<svg viewBox="0 0 600 386" role="img" data-anim="sre-basics" data-dur="46.75" data-starts="0 4.25 8.5 13.09 17.68 22.1 26.86 31.96 36.55 41.65" aria-label="Animated SLI, SLO and error budget example for the ShopNow shop app. Serve users: shoppers send requests to the shop app, for example to the cart and checkout pages. The app answers. Most answers are fast and OK, a few are server errors or too slow. Measure: monitoring counts every request. A good request has no server error and is faster than 300 milliseconds; valid requests are all real user requests. The SLI is good divided by valid: 999,600 good out of 1,000,000 valid requests, which is 99.96 percent. The SLI is compared with the SLO, 99.9 percent good over 30 days, so the service is on target. Spend the budget: the error budget is the 0.1 percent that may fail, which is 1,000 requests. 400 are already used, so 60 percent of the budget is left. Then the team ships release v2.4 with a bug, and checkout fails for many users: 800 more requests fail, so 1,200 of the 1,000 allowed failures are used and the budget is at 0 percent. The SLI drops to 99.88 percent, under the SLO. Protect users: the error budget policy, agreed by product, development and SRE, says to freeze risky releases until reliability is fixed. The team rolls back, fixes the bug and adds tests. As old failures leave the 30-day window, the budget comes back and normal releases start again.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<polyline points="77,54 247,54" fill="none" stroke-linejoin="round" stroke="#94a3b8" stroke-width="2.2"/>
<polyline points="247,54 470,54" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="406,54 406,151" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="406,151 534,151" fill="none" stroke-linejoin="round" stroke="#0ea5e9" stroke-width="1.8" stroke-dasharray="2 3" stroke-opacity=".75"/>
<polyline points="406,151 406,220" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="352,255 247,255" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<polyline points="77,255 247,255" fill="none" stroke-linejoin="round" stroke="#db2777" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="247,255 247,54" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<g><rect x="8" y="20" width="138" height="68" rx="25" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0" keyTimes="0;0.1818;0.5745;0.6836" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="12" y="24" width="130" height="60" rx="22" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="77" y="50.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Users</text><text x="77" y="66" text-anchor="middle" font-size="11" class="dg-muted">ShopNow shoppers</text></g>
<g><rect x="168" y="20" width="158" height="68" rx="12" fill="#6366f1" fill-opacity=".18" stroke="#6366f1" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1" keyTimes="0;0.28;0.5745;0.6836;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="172" y="24" width="150" height="60" rx="9" class="dg-box" stroke="#6366f1" stroke-width="2.2"/><text x="247" y="50.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">shop app</text><text x="247" y="66" text-anchor="middle" font-size="11" class="dg-muted">/cart · /checkout</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5745;0.6836" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><rect x="172" y="24" width="150" height="60" rx="9" fill="#e11d48"/><text x="247" y="58.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">v2.4: checkout fails</text></g></g>
<g><rect x="348" y="20" width="244" height="68" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1818;0.3782" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="352" y="24" width="236" height="60" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="470" y="50.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Monitoring</text><text x="470" y="66" text-anchor="middle" font-size="11" class="dg-muted">counts good and bad requests</text></g>
<g><rect x="348" y="114" width="116" height="74" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.28;0.5745;0.6836;0.7818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="352" y="118" width="108" height="66" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="406" y="147.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">SLI</text><text x="406" y="163" text-anchor="middle" font-size="11" class="dg-muted">good ÷ valid</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.28;0.6836" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><rect x="352" y="118" width="108" height="66" rx="9" fill="#16a34a"/><text x="406" y="155.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">SLI 99.96%</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.6836" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><rect x="352" y="118" width="108" height="66" rx="9" fill="#e11d48"/><text x="406" y="155.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">SLI 99.88%</text></g></g>
<g><rect x="476" y="114" width="116" height="74" rx="12" fill="#0d9488" fill-opacity=".18" stroke="#0d9488" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.3782;0.4727;0.6836;0.7818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="480" y="118" width="108" height="66" rx="9" class="dg-box" stroke="#0d9488" stroke-width="2.2"/><text x="534" y="140" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">SLO</text><text x="534" y="155.5" text-anchor="middle" font-size="11" class="dg-muted">99.9% good</text><text x="534" y="170.5" text-anchor="middle" font-size="11" class="dg-muted">over 30 days</text></g>
<g><rect x="8" y="216" width="138" height="78" rx="12" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7818;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="12" y="220" width="130" height="70" rx="9" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="77" y="244" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Budget policy</text><text x="77" y="259.5" text-anchor="middle" font-size="11" class="dg-muted">agreed by product,</text><text x="77" y="274.5" text-anchor="middle" font-size="11" class="dg-muted">dev and SRE</text></g>
<g><rect x="168" y="216" width="158" height="78" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.5745;0.6836;0.7818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="172" y="220" width="150" height="70" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="247" y="251.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Dev + SRE team</text><text x="247" y="267" text-anchor="middle" font-size="11" class="dg-muted">ships releases</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7818;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><rect x="172" y="220" width="150" height="70" rx="9" fill="#e11d48"/><text x="247" y="259.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Releases frozen</text></g></g>
<rect x="352" y="220" width="236" height="70" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.4727" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><rect x="348" y="216" width="244" height="78" rx="12" fill="#d97706" fill-opacity=".18" stroke="#d97706" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4727;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><rect x="352" y="220" width="236" height="70" rx="9" class="dg-box" stroke="#d97706" stroke-width="2.2"/><text x="364" y="242" font-size="13" font-weight="800" class="dg-text">Error budget</text><text x="364" y="259" font-size="11" class="dg-muted">0.1% of 1,000,000 = 1,000 may fail</text><rect x="364" y="267" width="212" height="12" rx="6" fill="#94a3b8" fill-opacity=".25"/><rect x="364" y="267" width="127.2" height="12" rx="6" fill="#16a34a"><animate attributeName="width" values="127.2;0" keyTimes="0;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animate attributeName="fill" values="#16a34a;#e11d48" keyTimes="0;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><text x="576" y="242" text-anchor="end" font-size="12.5" font-weight="800" fill="#16a34a">60% left</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><text x="576" y="242" text-anchor="end" font-size="12.5" font-weight="800" fill="#e11d48">0% left</text></g></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3782;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="582" cy="124" r="9.5" fill="#059669" stroke="#fff" stroke-width="2"/><path d="M577.5,124 L581,127.5 L586.5,120.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6836;0.7818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="582" cy="124" r="9.5" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M582,119.5 V124.8 M582,127.6 V127.8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0055;0.0782" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M77,54 L247,54" keyPoints="0;0;1;1" keyTimes="0;0.0055;0.0782;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0964;0.1364" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,54 L77,54" keyPoints="0;0;1;1" keyTimes="0;0.0964;0.1364;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1364;0.1745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,54 L77,54" keyPoints="0;0;1;1" keyTimes="0;0.1364;0.1745;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1877;0.2663" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,54 L470,54" keyPoints="0;0;1;1" keyTimes="0;0.1877;0.2663;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2859;0.3644" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M406,54 L406,151" keyPoints="0;0;1;1" keyTimes="0;0.2859;0.3644;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3839;0.4595" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M406,151 L534,151" keyPoints="0;0;1;1" keyTimes="0;0.3839;0.4595;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4788;0.5603" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M406,151 L406,220" keyPoints="0;0;1;1" keyTimes="0;0.4788;0.5603;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5789;0.6182" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,255 L247,54" keyPoints="0;0;1;1" keyTimes="0;0.5789;0.6182;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6236;0.6673" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,54 L77,54" keyPoints="0;0;1;1" keyTimes="0;0.6236;0.6673;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6895;0.7681" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M406,151 L534,151" keyPoints="0;0;1;1" keyTimes="0;0.6895;0.7681;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7884;0.832" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M352,255 L247,255" keyPoints="0;0;1;1" keyTimes="0;0.7884;0.832;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8364;0.8778" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M77,255 L247,255" keyPoints="0;0;1;1" keyTimes="0;0.8364;0.8778;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8975;0.9847" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><animateMotion path="M247,255 L247,54" keyPoints="0;0;1;1" keyTimes="0;0.8975;0.9847;1" calcMode="linear" dur="46.75s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(20.4,310.5) scale(.8)"><circle r="7" fill="#6366f1" stroke="#fff" stroke-width="2"/></g><text x="31.8" y="314">request</text><g transform="translate(93.4,310.5) scale(.8)"><circle r="7" fill="#10b981" stroke="#fff" stroke-width="2"/></g><text x="104.8" y="314">answer</text><g transform="translate(160.8,310.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="172.2" y="314">error / stop</text><g transform="translate(261.8,310.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="273.2" y="314">count</text><g transform="translate(323.6,310.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="335" y="314">compare</text><g transform="translate(397.4,310.5) scale(.8)"><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g><text x="409.6" y="314">release</text><g transform="translate(472.8,310.5) scale(.8)"><g><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#db2777" stroke="#fff" stroke-width="1.6"/><path d="M-8,-5 L0,1 L8,-5" fill="none" stroke="#fff" stroke-width="1.4"/></g></g><text x="485.8" y="314">policy</text></g>
<rect x="12" y="326" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="326" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="46.75s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.0909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#6366f1"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="349" font-size="14" font-weight="800" fill="#6366f1">Users send requests</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Serve users · 1/10</text><text x="60" y="370" font-size="12.5" class="dg-text">Shoppers browse, add to cart and pay. Every click is one request.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0909;0.1818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#6366f1"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="349" font-size="14" font-weight="800" fill="#6366f1">The app answers</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Serve users · 2/10</text><text x="60" y="370" font-size="12.5" class="dg-text">Most answers are fast and OK. A few are server errors (5xx) or too slow.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1818;0.28" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#0d9488"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="349" font-size="14" font-weight="800" fill="#0d9488">Monitoring counts every request</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Measure · 3/10</text><text x="60" y="370" font-size="12.5" class="dg-text">Good = no server error and faster than 300 ms. Valid = real user requests.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.28;0.3782" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#0d9488"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="349" font-size="14" font-weight="800" fill="#0d9488">SLI = good ÷ valid</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Measure · 4/10</text><text x="60" y="370" font-size="12.5" class="dg-text">999,600 good out of 1,000,000 valid requests: the SLI is 99.96%.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3782;0.4727" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#0d9488"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="349" font-size="14" font-weight="800" fill="#0d9488">Compare the SLI with the SLO</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Measure · 5/10</text><text x="60" y="370" font-size="12.5" class="dg-text">The SLO is 99.9% good over 30 days. 99.96% is on target: users are happy.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4727;0.5745" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#d97706"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="349" font-size="14" font-weight="800" fill="#d97706">The error budget: 0.1% may fail</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Spend the budget · 6/10</text><text x="60" y="370" font-size="12.5" class="dg-text">0.1% of 1,000,000 = 1,000 failures allowed. 400 used, so 60% is left.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5745;0.6836" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#d97706"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="349" font-size="14" font-weight="800" fill="#d97706">A buggy release burns the budget</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Spend the budget · 7/10</text><text x="60" y="370" font-size="12.5" class="dg-text">Release v2.4 breaks checkout: 800 more requests fail. 1,200 of 1,000 used.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6836;0.7818" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#d97706"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="349" font-size="14" font-weight="800" fill="#d97706">The SLI drops below the SLO</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Spend the budget · 8/10</text><text x="60" y="370" font-size="12.5" class="dg-text">99.88% is under 99.9%. Users feel it, and the error budget is gone.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7818;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#e11d48"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="349" font-size="14" font-weight="800" fill="#e11d48">The policy says: freeze risky releases</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Protect users · 9/10</text><text x="60" y="370" font-size="12.5" class="dg-text">No new features for now. Reliability work comes first, as everyone agreed.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8909" calcMode="discrete" dur="46.75s" repeatCount="indefinite"/><circle cx="36" cy="354" r="14" fill="#e11d48"/><text x="36" y="359" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">10</text><text x="60" y="349" font-size="14" font-weight="800" fill="#e11d48">Fix reliability, then ship again</text><text x="578" y="349" text-anchor="end" font-size="10.5" class="dg-muted">Protect users · 10/10</text><text x="60" y="370" font-size="12.5" class="dg-text">Roll back, fix, add tests. As old failures leave the 30 days, budget returns.</text></g>
</svg>
```

```steps
#6366f1 | Serve users | Users send requests | Shoppers browse, add to cart and pay. Every click is one request.
#6366f1 | Serve users | The app answers | Most answers are fast and OK. A few are server errors (5xx) or too slow.
#0d9488 | Measure | Monitoring counts every request | Good = no server error and faster than 300 ms. Valid = real user requests.
#0d9488 | Measure | SLI = good ÷ valid | 999,600 good out of 1,000,000 valid requests: the SLI is 99.96%.
#0d9488 | Measure | Compare the SLI with the SLO | The SLO is 99.9% good over 30 days. 99.96% is on target: users are happy.
#d97706 | Spend the budget | The error budget: 0.1% may fail | 0.1% of 1,000,000 = 1,000 failures allowed. 400 used, so 60% is left.
#d97706 | Spend the budget | A buggy release burns the budget | Release v2.4 breaks checkout: 800 more requests fail. 1,200 of 1,000 used.
#d97706 | Spend the budget | The SLI drops below the SLO | 99.88% is under 99.9%. Users feel it, and the error budget is gone.
#e11d48 | Protect users | The policy says: freeze risky releases | No new features for now. Reliability work comes first, as everyone agreed.
#e11d48 | Protect users | Fix reliability, then ship again | Roll back, fix, add tests. As old failures leave the 30 days, budget returns.
```

### The problem SRE solves

Every software team has two jobs that pull in opposite directions:

- **Ship new features fast.** The business and the developers want this.
- **Keep the site stable.** Operations wants this. Every change is a risk, so the "safest" system is one that never changes.

Without a shared rule, this turns into an argument: "Can we release on Friday?" "No, the last release broke checkout!" Nobody can win, because nobody agreed on what "stable enough" means.

SRE replaces the argument with **numbers that everyone agreed on before**:

- The **SLI** measures what users feel, for example the share of checkouts that work.
- The **SLO** is the target, for example 99.9% of checkouts work over 30 days.
- The **error budget** is the allowed rest, here 0.1%. While budget is left, ship. When it's gone, fix reliability first.

### A real-life comparison

Think of a **monthly mobile data plan** with 10 GB. You don't need to save every megabyte: watch videos, use maps, enjoy it. But you check the meter. If you've used 9 GB by the 15th, you slow down. When it's empty, you stop streaming until the next month.

The error budget is that data plan. The **SLO** sets its size. The **SLI** is the meter. The **error budget policy** is the rule "when it's empty, we stop streaming", which here means "we stop risky releases".

### How it works

```flow
👥 | Users send requests | Every page view, add-to-cart and payment is one request to the shop app
📏 | Measure the SLI | Count good requests and valid requests. SLI = good ÷ valid, for example 99.96%
🎯 | Compare with the SLO | The target, for example 99.9% good over the last 30 days
💰 | Spend the error budget | The 0.1% that may fail: room for releases, experiments and bad luck
🛑 | Follow the policy | Budget gone? Freeze risky releases and fix reliability first
↻ The SLI is measured all the time, and the 30-day window keeps moving forward
```

### Key words

| Word | Simple meaning |
|---|---|
| **SRE** | Site Reliability Engineering: running production with software engineering and measuring it with SLOs. Also the job title of people who do this |
| **Reliability** | The system does what users expect when they need it: it's up, fast enough and correct |
| **SLI** (service level indicator) | A number that shows what users feel, usually *good events ÷ valid events*. Example: 99.96% of requests were good |
| **SLO** (service level objective) | Your target for an SLI over a time window. Example: *99.9% of checkouts succeed over 30 days* |
| **SLA** (service level agreement) | A promise in a contract, with a penalty (often money back) when it's broken |
| **Error budget** | 100% minus the SLO: how much may go wrong in the window. Example: 0.1% of requests |
| **Error budget policy** | The agreed rules for what happens when the budget runs low or runs out |
| **Toil** | Manual, repetitive work that a machine could do and that doesn't make anything better |
| **Golden signals** | Four things to watch on every service: latency, traffic, errors and saturation |
| **Observability** | How well you can understand what happens inside a system from the data it sends out: metrics, logs and traces |

### Check yourself

1. ShopNow's SLO is "99.9% of checkout requests succeed over 30 days". This month there were 2,000,000 checkout requests. How many may fail?
2. Why is 100% the wrong target?
3. The error budget is used up. What does the team do?

> **Tip:** Answers: 1) 0.1% of 2,000,000 = 2,000 requests. 2) It's impossible and very expensive, users can't notice the difference (their own Wi-Fi and phone fail more often), and the team could never change anything again. 3) What the error budget policy says. Usually: freeze risky releases and work on reliability until the service is back within its SLO.

## What SRE is, and how it relates to DevOps

> **In simple words:** SRE means running production like a software problem: measure reliability with SLOs, automate repeated work, and share on-call duty with the developers. DevOps is the culture of "dev and ops work together"; SRE is one concrete way to do it.

SRE started at Google in 2003. Ben Treynor Sloss, who created the first SRE team, describes it like this: *"SRE is what happens when you ask a software engineer to design an operations team."* Instead of people clicking through the same fixes every week, engineers write software that does the work, and they use numbers (SLOs) to decide how much risk is acceptable.

What SREs do every day:

| Activity | Example at ShopNow |
|---|---|
| Define and measure SLOs | "99.9% of checkout requests succeed over 30 days" |
| Remove toil with automation | A script renews certificates, so nobody does it by hand |
| Take on-call shifts and handle incidents | Get paged when checkout fails, fix it, write a postmortem |
| Make releases safe | Canary releases and automatic rollback (see [Reliability Engineering: Advanced](#/tool/sre-reliability)) |
| Plan capacity | Make sure the Black Friday traffic fits |
| Build tools and platforms | Dashboards, deploy pipelines, self-service for developers |

A rule from the Google SRE book: SREs spend **at most 50%** of their time on operations work (tickets, on-call, manual tasks). The other half, at least, goes to engineering that makes the service better. If operations work grows above 50%, the extra work goes back to the developers until it's under control.

```compare
DevOps | SRE
A culture and a set of practices | A concrete role and way of working
"Remove the wall between dev and ops" | "Run operations with software engineering"
Focus on fast, small, automated delivery | Focus on reliability users can feel: SLOs and error budgets
Measures delivery (how often and how safely you deploy) | Measures user happiness (SLIs against SLOs)
Says what good looks like | Gives concrete tools to get there
```

Google sums up the link as *"class SRE implements interface DevOps"*: DevOps describes the ideas, SRE is one way to implement them. They don't compete. Most companies mix them.

| How teams organize SRE | What it looks like |
|---|---|
| **Central SRE team** | One SRE team supports many product teams and owns shared tools |
| **Embedded SREs** | An SRE sits inside a product team and works with its developers every day |
| **"You build it, you run it"** | Developers run their own services and use SRE practices (SLOs, on-call, postmortems). Common in smaller companies |

> **Note:** You don't need a team called "SRE" to use these ideas. A small DevOps team can start with **one SLO for one service**. That's what this guide teaches.

## Reliability is a feature, and 100% is the wrong target

> **In simple words:** If the site doesn't work, no other feature matters, so reliability is the most important feature. But aiming for 100% is a mistake: users can't notice it, it costs a fortune, and it stops all change. Pick a target that keeps users happy, and no higher.

### What does "reliable" mean to a user?

Ask a ShopNow shopper. They will never say "CPU" or "pods". They will say:

| The user says | The engineering word |
|---|---|
| "The page opens" | **Availability** |
| "It's quick" | **Latency** (how long a request takes) |
| "The price and the total are right" | **Correctness** |
| "I see the latest stock and prices" | **Freshness** |
| "My order history is still there" | **Durability** |

Those are the things to measure. Everything else (CPU, memory, disk) only matters when it hurts one of them.

### Why not 100%?

1. **Users can't tell the difference.** Their phone, Wi-Fi and internet provider fail more often than a good service does. The Google SRE book puts it this way: a user on a 99% reliable smartphone cannot tell the difference between 99.99% and 99.999% service reliability.
2. **Each extra "nine" costs much more than the last one.** More servers in more places, more people on call, slower and more careful releases. The SRE book warns that one more step of reliability may cost 100 times more than the step before.
3. **100% means no change.** Every release, config change and experiment is a risk. A 100% target leaves no room for any of them.
4. **It's impossible anyway.** Disks die, networks drop, cloud regions have bad days, and the services you depend on fail too.

> **Why:** The right target is "reliable enough that users are happy and stay". Every bit of reliability above that is money and speed you could have spent on features users want.

### The "nines" table

People describe targets by the number of nines: 99.9% is "three nines". Here is how much **full outage** each target allows:

| SLO | Per day | Per week | Per 30 days | Per year (365 days) |
|---|---|---|---|---|
| 99% ("two nines") | 14.4 min | 1.68 h | 7.2 h | 3.65 days |
| 99.5% | 7.2 min | 50.4 min | 3.6 h | 1.83 days |
| 99.9% ("three nines") | 1.44 min | 10.08 min | 43.2 min | 8.76 h |
| 99.95% | 43.2 s | 5.04 min | 21.6 min | 4.38 h |
| 99.99% ("four nines") | 8.64 s | 1.01 min | 4.32 min | 52.56 min |
| 99.999% ("five nines") | 0.86 s | 6.05 s | 25.92 s | 5.26 min |

Look at the jump: at 99.9% you have 43 minutes a month to find and fix a problem. At 99.99% you have about 4 minutes, which is less time than it takes a person to wake up, read the page and log in. Four nines and more need **automatic** recovery, not people.

Try it yourself. Change `slo` and `days`, then press **Run**:

```pyrun
# How much "bad time" does an SLO allow?
slo = 99.9        # your SLO in percent. Try 99, 99.5, 99.95, 99.99
days = 30         # the SLO window in days. Try 7, 28, 90

budget = 1 - slo / 100                 # the share that may be bad
minutes = days * 24 * 60 * budget      # allowed bad minutes in the window

print(f"SLO {slo}% over {days} days")
print(f"Error budget: {budget:.3%} of the time")
print(f"= {minutes:.1f} minutes ({minutes / 60:.2f} hours) of full outage")

print("\nThe same window with other targets:")
for target in (99, 99.5, 99.9, 99.95, 99.99, 99.999):
    m = days * 24 * 60 * (1 - target / 100)
    print(f"  {target:>7}%  ->  {m:9.2f} minutes")
```

What you'll see for the defaults: `Error budget: 0.100% of the time` and `= 43.2 minutes (0.72 hours) of full outage`.

### You can't be more reliable than what you depend on

If checkout needs **both** `payments-api` (99.9%) and the database (99.95%) to work, then in the best case checkout works when both work: 0.999 × 0.9995 = 0.9985, about **99.85%**. Checkout's SLO can't honestly be 99.99% unless it can survive those failures (retries, a fallback, a second provider). The [Reliability Engineering guide](#/tool/sre-reliability) shows how.

## SLI, SLO and SLA: three words, one idea

> **In simple words:** The **SLI** is the measurement ("99.96% of checkouts worked"). The **SLO** is your target for that measurement ("at least 99.9% over 30 days"). The **SLA** is a promise to customers in a contract, with a penalty if you break it.

| | What it is | ShopNow example | Who looks at it |
|---|---|---|---|
| **SLI** | A measurement | The share of checkout requests answered without a server error | Engineers, dashboards |
| **SLO** | An internal target for the SLI | 99.9% over the last 30 days | The whole team: product, developers, SRE |
| **SLA** | A contract with customers | 99.5% per calendar month, or business customers get part of the monthly fee back | Customers, sales, lawyers |

Three things to remember:

- **The SLA is looser than the SLO.** ShopNow promises 99.5% in the contract but aims for 99.9% inside. The SLO is the early warning: you start fixing things long before you owe anyone money.
- **Not every service has an SLA**, but every important service should have an SLO. Internal services too: the "users" of `payments-api` are the checkout service and the team that runs it.
- **An SLO is not a wish.** "We want five nines" is a wish. An SLO is a number the team can reach, measures every day, and acts on when it's missed.

### The SLI formula

Almost every SLI has the same shape:

```text
            good events
   SLI  =  ─────────────  × 100%
            valid events

   Example:  999,600 good checkout requests
            ─────────────────────────────── × 100%  =  99.96%
             1,000,000 valid checkout requests
```

Why a ratio? It's always between 0% and 100%, 100% is perfect, and you can compare any two services. It also makes the error budget easy: the budget is simply the bad events you're allowed.

### What is NOT a good SLI

| Bad SLI | Why it's bad | Better SLI |
|---|---|---|
| CPU usage is under 80% | Users don't feel CPU. At 95% CPU the site may be fine; at 20% it may be broken | Share of requests that succeed |
| The server answers ping | The server can be up while the app returns errors to everyone | Share of real requests without a server error |
| Average response time | One very slow request hides behind many fast ones (see percentiles below) | Share of requests faster than 300 ms |
| Number of errors per minute | 50 errors is a lot at night and nothing at peak time | Errors as a share of all requests |

## Choosing good SLIs

> **In simple words:** Start from what users do (their journeys through the site), then pick a few SLIs that show whether those journeys work. Usually that's availability and latency, sometimes quality or freshness.

### Start from user journeys

A **critical user journey** is something a user does that really matters to them and to the business. For ShopNow:

1. Search for a product.
2. Open a product page.
3. Add to cart.
4. **Check out and pay** (the most important one: no checkout, no money).
5. See my orders.

For each journey, ask: "How would a user notice that this is broken?" The answer is your SLI.

### The kinds of SLI

| SLI kind | Question it answers | A good event is | ShopNow example |
|---|---|---|---|
| **Availability** | Did it work? | A request answered without a server error | 99.9% of checkout requests don't get a 5xx |
| **Latency** | Was it fast enough? | A request answered faster than a threshold | 95% of product pages load in under 300 ms |
| **Quality** | Was the answer complete? | A full answer, not a reduced ("degraded") one | 99% of product pages show personal recommendations, not the "popular items" fallback |
| **Freshness** | Is the data up to date? | Data newer than a threshold | 99% of price changes show on the site within 10 minutes |
| **Correctness** | Is the result right? | The output matches what's expected | 99.99% of test orders placed by a robot have the right total |
| **Durability** | Is saved data still there? | Data can be read back later | Order records are never lost |

Different systems need different SLIs:

| Kind of system | Typical SLIs |
|---|---|
| Websites and APIs (request and answer) | Availability, latency, quality |
| Data pipelines and batch jobs | Freshness, correctness, coverage (did every record get processed?) |
| Storage | Durability, plus availability and latency of reads and writes |

### SLI specification and implementation

Write every SLI in two parts:

- **Specification**: what you want to know, in user words. *"The share of checkout requests that succeed."*
- **Implementation**: exactly how you count it. *"From the load balancer metrics: requests to `/checkout` with a status below 500, divided by all requests to `/checkout`, without health checks."*

The specification rarely changes. The implementation may change when you get better data.

> **Tip:** Start small: **one or two SLIs per journey**, usually availability and latency. Too many SLIs means nobody watches any of them. A good test: "If this number got worse, would users complain?" If not, it's not an SLI.

## Measuring SLIs: where the numbers come from

> **In simple words:** You can count good and bad requests in different places: in the app, at the load balancer, with a robot that tests the site, or in the user's browser. Each place sees a different part of the truth. Start with what you already have.

| Where you measure | How | Strong point | Weak point |
|---|---|---|---|
| **App metrics or logs** | The app counts requests on its `/metrics` page or writes access logs | Detailed: per page, per status code | Misses requests that never reached the app (load balancer or DNS down) |
| **Load balancer** | Metrics and logs from the load balancer or ingress | Sees every request, one setup for many services | Doesn't know if the answer was correct |
| **Synthetic checks** | A robot calls the site every minute, like a user would | Works even when there is no traffic (at night, new features) | It's not real users, and it's only a few requests |
| **Real user monitoring (RUM)** | Code in the browser or mobile app reports what the user saw | The closest to what users really feel | Noisy (bad Wi-Fi counts too), more work, privacy rules |

Good first choice: **load balancer or app metrics**, plus a synthetic check for important pages that get little traffic.

### Which requests are valid?

Decide what counts before you count:

- **Health checks** from Kubernetes or the load balancer are not users. Leave them out.
- **4xx answers** (404 Not Found, 401 Unauthorized) usually mean the *client* asked for something wrong. Count them as good, or leave them out. One exception: if *your* rate limiter answers **429 Too Many Requests** to real users, users are hurt, so many teams count it as bad.
- **5xx answers** (500, 502, 503) mean the server failed. These are bad.
- **Load tests and robots** you run yourself: leave them out, or they distort the SLI.

### Try it: an availability SLI from a real log

The browser has a small web server log in `data/access.log` (17 lines). This script skips health checks, counts 5xx as bad and everything else as good:

```pyrun
import re

# A line looks like this:
# 198.51.100.40 - - [01/Dec/2026:10:03:05 +0000] "GET /checkout HTTP/1.1" 502 166 "-" "Mozilla/5.0"
line_re = re.compile(r'"(\w+) (\S+) [^"]*" (\d{3}) .*"([^"]*)"$')

valid = good = 0
for line in open("data/access.log"):
    m = line_re.search(line.strip())
    if not m:
        continue
    method, path, status, agent = m.group(1), m.group(2), int(m.group(3)), m.group(4)
    if agent.startswith("kube-probe"):   # a Kubernetes health check, not a user
        continue
    valid += 1
    if status < 500:                     # 2xx, 3xx and 4xx: the server did its job
        good += 1
    else:
        print("bad request:", status, method, path)

sli = good / valid * 100
print(f"\nvalid requests: {valid}, good: {good}")
print(f"Availability SLI = {good}/{valid} = {sli:.1f}%")
slo = 99.0
print("Meets the 99% SLO" if sli >= slo else f"Below the {slo}% SLO: users are hurting")
```

What you'll see: four bad requests (a 502 on `/checkout`, two 503s on `/pay` and a 500 on `/orders`), 9 good out of 13 valid, and an SLI of **69.2%**. A real shop has millions of lines, but the counting is exactly the same.

> **Tip:** Now change the rules and run it again. Count 4xx as bad (`if status < 400`): the SLI drops, because scanners asking for `/wp-login.php` now count against you. Then include the health checks: the SLI goes up, because easy, always-green requests hide the real problems. **The definition changes the number**, so write the definition down.

### The same SLIs in Prometheus

If your app exposes Prometheus metrics (see [Monitor your own application](#/tool/prometheus-grafana)), the SLIs become queries. The label for the status code may be called `code`, `status` or `status_code` depending on your client library.

Availability, share of good checkout requests over the last 5 minutes:

```promql
sum(rate(http_requests_total{job="shop", handler="/checkout", code!~"5.."}[5m]))
/
sum(rate(http_requests_total{job="shop", handler="/checkout"}[5m]))
```

Latency, share of checkout requests faster than 300 ms (this needs a histogram bucket at exactly `0.3` seconds):

```promql
sum(rate(http_request_duration_seconds_bucket{job="shop", handler="/checkout", le="0.3"}[5m]))
/
sum(rate(http_request_duration_seconds_count{job="shop", handler="/checkout"}[5m]))
```

For the SLO itself you need the same ratio over the whole window (`[30d]`). Long ranges like that are heavy to calculate, so teams pre-calculate them with **recording rules**. The [Alerting and On-call guide](#/tool/sre-alerting) has a complete set.

### Percentiles, and why averages lie

Latency is not one number. Some requests are fast, some are slow. A **percentile** says "this share of requests were faster than X":

| Name | Meaning | Example |
|---|---|---|
| **p50** (median) | Half of the requests were faster than this | p50 = 120 ms |
| **p95** | 95 of 100 requests were faster than this | p95 = 280 ms |
| **p99** | 99 of 100 requests were faster; 1 in 100 was slower | p99 = 1.9 s |

The **average** mixes everything together. 98 fast requests and 2 very slow ones give an average that looks fine, while 2 of every 100 users wait seconds. A shopper who clicks 100 times a day meets that slow p99 about once a day, every day.

That's why a latency SLI is best written as **"share of requests faster than a threshold"**: it's a good ÷ valid ratio like availability, so it gets an error budget too. "95% of requests under 300 ms" and "p95 under 300 ms" describe the same goal.

Try it with 10,000 made-up checkout requests:

```pyrun
import math
import random
import statistics

random.seed(42)
# 10,000 made-up checkout response times in milliseconds:
# most are quick, a few are very slow (a slow database query, a timeout and retry...)
times = [random.lognormvariate(4.8, 0.4) for _ in range(9_800)]   # around 120 ms
times += [random.uniform(800, 3000) for _ in range(200)]           # the slow 2%

threshold = 300    # a request is "good" if it is faster than 300 ms
good = sum(1 for t in times if t < threshold)
print(f"Latency SLI: {good:,} of {len(times):,} requests under {threshold} ms = {good / len(times):.2%}")


def percentile(values, p):
    """The time that p% of requests were faster than (nearest-rank method)."""
    ordered = sorted(values)
    rank = math.ceil(p / 100 * len(ordered))
    return ordered[rank - 1]


print(f"\naverage: {statistics.mean(times):6.0f} ms   <- looks fine, hides the slow ones")
for p in (50, 90, 95, 99, 99.9):
    print(f"p{p:<5} : {percentile(times, p):6.0f} ms")
```

What you'll see: an SLI of 96.60%, an average of 166 ms and a p50 of 122 ms, but a p99 of about 1.8 seconds. The average hides the slow tail; the SLI shows the real share of happy requests. Change `threshold` to 1000 and see how the SLI moves.

## Setting SLOs

> **In simple words:** An SLO is a promise the team makes to itself. Base it on what users need and what the system does today. Start a little loose, write it down, get everyone to agree, and make it stricter later if users need more.

### Step by step

1. **Pick the journey and its SLIs**, for example checkout: availability and latency.
2. **Look at the last 4 weeks of data.** What do you reach today? Say checkout availability was between 99.93% and 99.97% each week.
3. **Ask if users are happy at that level.** Look at support tickets, complaints, abandoned carts. If users are happy at 99.93%, they don't need 99.99%.
4. **Set the SLO at, or a little below, what you reach today.** Here: 99.9%. Don't promise more than you deliver.
5. **Choose the window.** A rolling 30 days (or 28) is common; the SRE workbook recommends a four-week rolling window as a good general choice.
6. **Write it down and agree on it** with the product owner, the developers and SRE.
7. **Review it every quarter.** Too many complaints while you're inside the SLO? Make it stricter. Always far above it with no complaints? You could ship faster.

### Rolling or calendar window?

| | Rolling window (last 30 days) | Calendar window (this month) |
|---|---|---|
| How it works | Every day, the oldest day drops out and today comes in | Counts from the 1st to the end of the month |
| Good for | Running the service: it always shows the last 30 days users felt | Reports and SLA contracts |
| The catch | Budget comes back slowly, one day at a time | The budget is full again on the 1st, even right after a big outage |

### Latency with two thresholds

One threshold can hide the slow tail. Many teams use two latency SLOs for the same journey:

- 90% of checkout requests faster than 300 ms (the normal experience), **and**
- 99% faster than 1 second (nobody waits too long).

### Write an SLO document

A short page that everyone can find. Example:

```text
Service:        checkout (ShopNow shop app)
Owner:          team-a
User journey:   a signed-in shopper pays for the cart

SLI 1: availability
  Good:    checkout requests answered with a status below 500
  Valid:   all checkout requests from users (no health checks, no load tests)
  Source:  load balancer metrics
  SLO:     99.9% over a rolling 30 days       -> error budget: 0.1% of requests

SLI 2: latency
  Good:    checkout requests answered in under 1 second
  Valid:   same as above
  SLO:     99% over a rolling 30 days         -> error budget: 1% of requests

Agreed by:   product owner, team-a lead, SRE
Review:      every quarter (next: March)
Policy:      see the checkout error budget policy
```

> **Warning:** Two common mistakes. **The SLO is a business wish** ("five nines, like the big companies"): the team misses it every month, and soon everyone ignores it. **Too many SLOs**: ten SLOs per service means nobody knows which one matters. Start with one or two that really show user pain.

## Error budgets: permission to fail a little

> **In simple words:** The error budget is 100% minus the SLO: the amount of failure you're allowed. You spend it on releases, experiments, maintenance and bad luck. While budget is left, the team ships. When it's gone, reliability comes first.

### How big is the budget?

```text
error budget = 100% − SLO

SLO 99.9% over 30 days:
  in requests:  0.1% × 3,000,000 checkout requests  =  3,000 bad requests allowed
  in time:      0.1% × 30 days × 24 h × 60 min      =  43.2 minutes of full outage
```

The request version is more exact: an outage at 3 a.m. with few users spends less budget than the same outage at noon. The time version is easier to picture.

### What spends the budget

- A release with a bug.
- A config change that goes wrong.
- A dependency that fails: the cloud provider, the payment provider, another team's service.
- Planned maintenance that users notice.
- Plain bad luck: a disk dies, a node restarts.

### Why it helps

The error budget turns a fight into a shared decision:

| Situation | Without an error budget | With an error budget |
|---|---|---|
| A big release on Friday | Dev: "We need it!" Ops: "Too risky!" | 70% of the budget left: ship it, with a rollback plan |
| A risky database migration | Endless meetings | 15% left: wait until after the busy weekend |
| A bad month | Blame: "Your release broke it" | Budget gone: the policy says what to do, nobody argues |
| Months of perfect uptime | Everyone is happy, nobody asks why | Budget never used: maybe the SLO is too loose, or we could ship faster |

### Watching the budget go down

```text
Checkout error budget, rolling 30 days (3,000 bad requests allowed)

day  1   ████████████████████  100%
day  8   ████████████████░░░░   80%   a release with a small bug
day 15   ██████████████░░░░░░   70%
day 19   ███░░░░░░░░░░░░░░░░░   15%   payment provider down for 30 minutes
day 22   ░░░░░░░░░░░░░░░░░░░░    0%   policy: freeze risky releases
```

How fast you spend the budget is called the **burn rate**. A burn rate of 1 uses exactly the whole budget in the window; a burn rate of 10 uses it ten times faster. The [Alerting and On-call guide](#/tool/sre-alerting) builds alerts on that number.

### Try it: how much budget is left?

```pyrun
slo = 99.9                   # target: 99.9% of requests are good
window_days = 30
days_so_far = 18             # we are on day 18 of the 30-day window
requests_so_far = 4_200_000
bad_so_far = 2_900           # try 5_000 or 8_000

expected_total = requests_so_far / days_so_far * window_days   # simple guess for the whole window
budget_total = expected_total * (1 - slo / 100)                # bad requests allowed in the window
used = bad_so_far / budget_total

print(f"Expected requests in {window_days} days: {expected_total:,.0f}")
print(f"Error budget (bad requests allowed):  {budget_total:,.0f}")
print(f"Used so far: {bad_so_far:,} = {used:.0%} of the budget")
print(f"Left:        {max(budget_total - bad_so_far, 0):,.0f} bad requests ({max(1 - used, 0):.0%})")

time_passed = days_so_far / window_days
print(f"\n{time_passed:.0%} of the window has passed and {used:.0%} of the budget is used.")
if used >= 1:
    print("The budget is gone: follow the error budget policy (freeze risky releases).")
elif used > time_passed:
    print("Spending faster than time passes: be careful with risky changes.")
else:
    print("On track: keep shipping.")
```

What you'll see: 7,000,000 expected requests, a budget of 7,000 bad requests, 41% used after 60% of the time, so **on track**. Set `bad_so_far = 5_000` and the message changes to "spending faster than time passes".

> **Tip:** The budget is not a target to spend. But a budget that is never touched for months is a signal too: maybe the SLO is too loose, or the team is more careful than users need and could release faster.

## An error budget policy

> **In simple words:** A short document, agreed before anything goes wrong, that says what the team does when the budget runs low or runs out. Because everyone signed it on a calm day, nobody has to argue on a bad day.

The SRE workbook has an example policy, measured over a four-week window. Its main rules:

| Situation | What happens |
|---|---|
| The service is within its SLO | Releases go out as normal |
| The budget for the last four weeks is used up | All changes and releases stop, **except urgent bug fixes (P0) and security fixes**, until the service is back within its SLO |
| One incident used more than 20% of the budget in four weeks | The team writes a postmortem with at least one top-priority (P0) action item |
| The same kind of outage used more than 20% of the budget in a quarter | Fixing it becomes a top-priority item in the next quarter's plan |
| People disagree about the numbers or the rules | One named leader decides (in the workbook, the CTO) |

The workbook also says what the policy is **not**: it's not a punishment for missing the SLO. And stopping releases is a last resort, not the goal.

### Example: ShopNow's checkout policy

```text
Checkout error budget policy             Agreed by: product owner, team-a lead, SRE
SLO: 99.9% of checkout requests succeed, rolling 30 days

1. Budget more than 50% left:  release as normal.
2. Budget 25-50% left:         risky changes (database migrations, big refactors)
                               need a rollback plan and a second reviewer.
3. Budget under 25% left:      only small, low-risk releases. The team picks
                               reliability work for the next sprint.
4. Budget used up:             feature releases stop. Only P0 bug fixes and
                               security fixes ship, until checkout is back
                               within its SLO. Release freeze is announced in #shop.
5. One incident used >20%:     postmortem within 5 working days, with at least
                               one P0 action item.
6. Outage caused outside ShopNow (for example a cloud region down):
                               it still counts against the SLO (users felt it),
                               but the freeze is decided case by case.
7. Disagreements:              the head of engineering decides.
Review: every quarter.
```

> **Note:** The policy needs **all three groups** to agree: the product owner (who gives up features during a freeze), the developers (who do the reliability work) and SRE (who measures). A policy that only SRE signed won't be followed.

What the team works on during a freeze: fixing the cause from the postmortem, adding tests, making rollbacks faster, adding a canary stage, removing a single point of failure. The [Incident Response and Postmortems guide](#/tool/sre-incidents) and the [Reliability Engineering guide](#/tool/sre-reliability) cover this work.

## Toil: work that should be automated

> **In simple words:** Toil is boring, repeated, manual work that a machine could do, like restarting the same service every night by hand. A little is normal. Too much eats all the time you need for real improvements, so SRE teams measure it and keep it under a limit.

The Google SRE book describes toil with six traits. The more of them a task has, the more it's toil:

| Trait | Meaning | ShopNow example |
|---|---|---|
| **Manual** | A person has to do it | Logging in to restart the checkout pods |
| **Repetitive** | It comes back again and again | Every Monday morning |
| **Automatable** | A machine could do it | A script or a Kubernetes probe could do it |
| **Tactical** | You react to something; it wasn't planned | A ticket says "disk full on db-2" |
| **No lasting value** | Afterwards, the system is no better than before | Next week the disk is full again |
| **Grows with the service** | Twice the traffic or servers means twice the work | Every new server needs the same manual setup |

| Toil | Not toil |
|---|---|
| Renewing TLS certificates by hand every 90 days | Writing the automation that renews them |
| Copying logs from servers to answer the same question every week | Building a log search that everyone can use |
| Creating user accounts from tickets, one by one | A new problem nobody has seen before that needs real thinking |
| Clicking "approve" on every routine deploy | Designing a safer release process |

> **Note:** Meetings, planning and HR tasks are not toil. The SRE book calls them *overhead*. Toil is specifically the hands-on production work.

### Why cap it?

Google's goal is to keep toil **below 50%** of each SRE's time. In Google's own surveys, SREs reported spending about 33% of their time on toil. The biggest source was interrupts (non-urgent messages and requests about the service), then on-call response, then releases.

If toil is not capped, it grows with the service until the team does nothing else: no time for automation, so even more toil. Track it for one week: write down every manual task and how long it took. Then automate the biggest item first.

```pyrun
# Is this manual task worth automating?
minutes_per_run = 15      # one manual run, for example cleaning up a full disk
runs_per_week = 6
hours_to_automate = 24    # writing, testing and reviewing the script

hours_per_week = minutes_per_run * runs_per_week / 60
hours_per_year = hours_per_week * 52
payback_weeks = hours_to_automate / hours_per_week

print(f"Manual work: {hours_per_week:.1f} hours a week = {hours_per_year:.0f} hours a year")
print(f"Automating:  {hours_to_automate} hours, once")
print(f"Pays back after {payback_weeks:.0f} weeks")
print("Bonus: no typos at 3 a.m., and anyone on the team can run it.")
```

What you'll see: 1.5 hours a week, 78 hours a year, paid back after 16 weeks. The [Reliability Engineering guide](#/tool/sre-reliability) goes further into removing toil with automation.

## The four golden signals

> **In simple words:** If you can only watch four numbers for a service users talk to, watch these: how **long** requests take, how **many** requests come in, how many **fail**, and how **full** the system is. Together they show most problems.

The four golden signals come from the "Monitoring Distributed Systems" chapter of the Google SRE book:

| Signal | Question | ShopNow example | Watch out |
|---|---|---|---|
| **Latency** | How long do requests take? | p95 of checkout is 280 ms | Measure successful and failed requests **separately**: a fast error makes the average look good |
| **Traffic** | How much demand is there? | 450 requests per second | A sudden drop can be a problem too (users can't reach you) |
| **Errors** | How many requests fail? | 0.05% of requests get a 5xx | Include "wrong" answers too, such as a 200 with an empty cart, or answers slower than your limit |
| **Saturation** | How full is the system? | Database connection pool 85% used | Often the first warning: things get slow before they break |

In Prometheus, for the `shop` app (the [PromQL section](#/tool/prometheus-grafana) explains each part):

| Signal | PromQL |
|---|---|
| Latency (p95) | `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{job="shop"}[5m])))` |
| Traffic | `sum(rate(http_requests_total{job="shop"}[5m]))` |
| Errors (share) | `sum(rate(http_requests_total{job="shop", code=~"5.."}[5m])) / sum(rate(http_requests_total{job="shop"}[5m]))` |
| Saturation (memory vs limit, per pod) | `sum by (pod) (container_memory_working_set_bytes{namespace="shop", container!=""}) / sum by (pod) (kube_pod_container_resource_limits{namespace="shop", resource="memory"})` |

> **Tip:** Your SLIs usually come from the first three signals (latency and errors, divided by traffic). Saturation is rarely an SLI, but it's a great **early warning**: it tells you trouble is coming before users feel it.

## RED and USE methods

> **In simple words:** Two short checklists for dashboards. **RED** is for services that answer requests: Rate, Errors, Duration. **USE** is for resources like CPU, memory and disks: Utilization, Saturation, Errors. Use RED to see *that* users are hurting, and USE to find *which* resource is the cause.

| Method | For | The three letters | ShopNow example |
|---|---|---|---|
| **RED** (by Tom Wilkie) | Every service: the shop app, `checkout`, `payments-api` | **R**ate: requests per second. **E**rrors: failing requests per second. **D**uration: how long requests take | One dashboard row per service with these three graphs |
| **USE** (by Brendan Gregg) | Every resource: CPU, memory, disk, network, connection pools | **U**tilization: how busy (% of time or capacity). **S**aturation: extra work waiting (queues). **E**rrors: error events (disk errors, dropped packets) | One row per node or database host |

```compare
RED: services | USE: resources
Looks from the outside, like a user | Looks from the inside, like a mechanic
"Checkout is slow" | "The database disk queue is full"
Great for SLIs and alerts | Great for finding the cause
Rate, Errors, Duration | Utilization, Saturation, Errors
```

A typical hunt: the RED dashboard shows checkout **duration** went up at 14:05. The USE dashboard shows the database host's disk **saturation** rose at the same minute. Now you know where to look.

## Monitoring vs observability: metrics, logs and traces

> **In simple words:** **Monitoring** watches for problems you already know about ("alert when errors pass 1%"). **Observability** means your system sends out enough data that you can answer *new* questions about problems nobody expected. The data comes in three main kinds: metrics, logs and traces.

```compare
Monitoring | Observability
Known questions: "Is checkout failing?" | New questions: "Why do only Android users in Spain fail?"
Dashboards and alerts you build ahead of time | Rich data you can slice in any direction later
Tells you THAT something is wrong | Helps you find WHY
```

You need both: monitoring tells you to look, observability helps you find the answer.

### The three kinds of data

| Kind | What it is | Example | Good for | Common tools |
|---|---|---|---|---|
| **Metrics** | Numbers over time, cheap to store | `http_requests_total{code="500"}` went up | Dashboards, SLIs, alerts, trends | Prometheus, CloudWatch, Datadog |
| **Logs** | Text lines about single events | `payment failed: card declined, order=1042` | Details of one event, error messages | Loki, OpenSearch, CloudWatch Logs |
| **Traces** | The path of one request through all services, with timings | checkout → payments-api (4.8 s!) → database | Finding which service is slow or failing | Jaeger, Tempo, Datadog APM, Dynatrace |

### One bad checkout, three views

1. **Metric:** the alert says checkout errors rose to 3%. *That* something is wrong.
2. **Trace:** a failed checkout shows `payments-api` took 5 seconds and then timed out. *Where* it's wrong.
3. **Log:** the `payments-api` log for that request says `connection pool exhausted (max 20)`. *Why* it's wrong.

The trick that connects them: every log line carries the **trace ID**, so you can jump from a slow trace to its exact log lines:

```json
{"time": "2026-12-01T10:06:12Z", "level": "error", "service": "payments-api",
 "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736", "msg": "connection pool exhausted (max 20)"}
```

### OpenTelemetry

**OpenTelemetry** (OTel) is an open standard, a CNCF project, for creating and sending metrics, logs and traces. You add the OTel library to your app once, and the data can go to many back ends: Prometheus, Jaeger, Datadog, Dynatrace and others. That means you can change tools later without changing your app code.

Where to go next:

- Open source stack: [Prometheus and Grafana](#/tool/prometheus-grafana), and the full EKS setup with Loki logs and Jaeger traces in [EKS Monitoring Stack](#/tool/eks-monitoring-stack).
- AWS's own tool: [CloudWatch](#/tool/aws-cloudwatch).
- Commercial platforms: [Datadog](#/tool/datadog) and [Dynatrace](#/tool/dynatrace).

> **Cost:** Logs and traces can get expensive fast, especially in commercial tools that charge by volume. Metrics are cheap, but each new label value makes a new time series: never put user IDs or order IDs in metric labels (this is called **high cardinality**). Put those in logs and traces instead.

## Where to start in a real team

> **In simple words:** Don't try to do everything. Pick one important service, measure one or two SLIs from data you already have, agree on an SLO and a policy, and learn from a few weeks of real numbers. Then add more.

```flow
1️⃣ | Pick one service and one journey | The one that hurts most when it breaks, for example checkout
📊 | Measure 1–2 SLIs | From load balancer or app metrics you already collect. Availability and latency
👀 | Watch for 2–4 weeks | A simple dashboard: the SLI, the SLO line and the budget left
🤝 | Agree on the SLO and the policy | Product, developers and SRE sign the SLO document and the error budget policy
🔔 | Alert on budget burn | Page people when the budget burns fast, not when CPU is high
🔁 | Review every quarter | Adjust the SLO, add the next journey, automate the top toil
↻ Each quarter, one more service or journey gets an SLO
```

What comes next, in this section:

| Next step | Guide |
|---|---|
| Alerts that page only when users are hurt, runbooks, on-call | [Alerting and On-call](#/tool/sre-alerting) |
| What to do when it breaks, blameless postmortems | [Incident Response and Postmortems](#/tool/sre-incidents) |
| Timeouts, retries, safe releases, chaos testing, disaster recovery | [Reliability Engineering: Advanced](#/tool/sre-reliability) |
| SLOs in a commercial platform | [Datadog](#/tool/datadog) or [Dynatrace](#/tool/dynatrace) |

### Common mistakes

| Mistake | Better |
|---|---|
| SLOs for CPU, memory or "server up" | SLOs for what users feel: requests that work and are fast |
| Starting with 20 SLOs for 10 services | One or two SLOs for the most important journey |
| 99.99% because it sounds good | A target based on real data and user needs |
| The SLO lives in a document nobody reads | The SLI, SLO and budget on the team's main dashboard |
| A policy only SRE signed | Product, developers and SRE all agree, before trouble starts |
| Using the budget to blame people | Using it to decide together: ship or fix |
| Never changing the SLO | Review it every quarter |

## Lab: SLOs for the ShopNow checkout

> **In simple words:** Practice time. Design SLIs and SLOs for checkout, use the try-it blocks to calculate budgets, write a policy, and, if you have the Prometheus lab running, measure a real SLI.

1. **Journeys.** Write down five critical user journeys for ShopNow. For each one, write one sentence: "A user notices it's broken when…".
2. **SLI spec.** For the checkout journey, write one availability SLI and one latency SLI, each with a specification and an implementation (good, valid, where you measure).
3. **Budgets.** Use the downtime calculator: how many minutes per 30 days do 99.5%, 99.9% and 99.95% allow? Which one could your team really handle, if a person has to wake up and fix things?
4. **Valid requests.** In the access log block, count 4xx as bad, then include the health checks. Write down how the SLI changes each time, and which definition you would choose and why.
5. **Latency.** In the latency block, change the slow requests from 200 to 50, then to 500. Watch the average, p99 and the SLI. Which number tells you most about unhappy users?
6. **Budget left.** In the budget block, find the value of `bad_so_far` where the message changes from "on track" to "spending faster than time passes".
7. **Dependencies.** Checkout needs `payments-api` (99.95%), the database (99.99%) and the cart service (99.9%). What's the best checkout availability you can get if all three must work?
8. **Policy.** Write a five-line error budget policy for checkout. Who must agree to it?
9. **Toil diary.** For one week, write down every manual task you do and how long it takes. Put the biggest one into the toil calculator.
10. **Real metrics (optional).** Start the Docker Compose lab from the [Prometheus and Grafana guide](#/tool/prometheus-grafana). Prometheus counts its own HTTP requests in `prometheus_http_requests_total` (job `prometheus`, labels `code` and `handler`). Write the availability SLI for its API, `sum(rate(prometheus_http_requests_total{code!~"5.."}[5m])) / sum(rate(prometheus_http_requests_total[5m]))`, and graph it.

> **Tip:** Answer for task 7: 0.9995 × 0.9999 × 0.999 ≈ 0.9984, so about 99.84%. Checkout can only aim higher if it survives some of those failures, for example with retries or a fallback.

### Cheat sheet

| Term or task | Formula or example |
|---|---|
| SLI | good events ÷ valid events × 100% |
| Availability SLI | requests without a 5xx ÷ all valid requests |
| Latency SLI | requests faster than the threshold ÷ all valid requests |
| SLO | target for an SLI over a window: 99.9% over a rolling 30 days |
| SLA | contract promise with a penalty; looser than the SLO |
| Error budget | 100% − SLO (99.9% → 0.1%) |
| Budget in requests | (1 − SLO) × valid requests: 0.001 × 3,000,000 = 3,000 |
| Budget in time | (1 − SLO) × window: 0.001 × 30 days = 43.2 min |
| Budget used | bad events ÷ budget |
| Burn rate | error rate ÷ (1 − SLO); 1 = exactly on budget |
| Serial dependencies | multiply availabilities: 0.999 × 0.9995 ≈ 99.85% |
| 99.9% allows | 1.44 min/day, 10.08 min/week, 43.2 min/30 days, 8.76 h/year |
| 99.99% allows | 8.64 s/day, 4.32 min/30 days, 52.56 min/year |
| Golden signals | latency, traffic, errors, saturation |
| RED (services) | rate, errors, duration |
| USE (resources) | utilization, saturation, errors |
| Toil limit | below 50% of each SRE's time |
| Error budget policy | budget gone → freeze risky releases, only P0 and security fixes |
