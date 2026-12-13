# Crossplane

Crossplane turns your Kubernetes cluster into a **control plane for the cloud**. You describe an S3 bucket, a database or a whole "app environment" as Kubernetes YAML, and Crossplane creates it in AWS (or Azure, Google Cloud…). It then **keeps checking** that the cloud still matches your YAML, and puts back anything someone changed by hand. Later you build your own simple APIs, such as "AppBucket", so app teams can ask for cloud resources without learning every AWS setting.

> **Note:** This guide is written for **Crossplane v2** (v2.5 at the time of writing) and the AWS provider **v2.10**. Many older tutorials online use Crossplane v1 ideas such as *claims* and cluster-wide resources. The section "Reading older tutorials" shows what changed.

> **Tip:** You should know Kubernetes basics first: `kubectl apply`, namespaces, YAML and what a CRD is. See the [Kubernetes guide](#/tool/kubernetes). No Docker or kind on your laptop? Use the **cloud lab machine** in the [Practice lab](#/lab). It has Docker, kind, kubectl, Helm and the AWS CLI ready to go.

## Start here: Crossplane in simple words

> **In simple words:** You write a YAML file that says "I want an S3 bucket like this". Crossplane, running inside Kubernetes, creates the bucket in AWS and then watches it all day. If someone changes it by hand, Crossplane changes it back. Delete the YAML object, and the bucket is deleted too.

### Watch how it works

```svg Watch it work: you create a Bucket object, the AWS provider builds the real S3 bucket and reports READY, a change made by hand is put back, and deleting the object deletes the bucket. The animation loops.
<svg viewBox="0 0 600 382" role="img" data-anim="crossplane" data-dur="37.4" data-starts="0 4.59 9.01 13.43 18.19 22.61 27.2 32.3" aria-label="Animated Crossplane managed resource. Build it: you run kubectl create with bucket.yaml, a Bucket object in the default namespace with region us-east-2 and the tag team: web. The AWS provider pod, provider-aws-s3, watches Bucket objects and finds the new one. It reads the AWS credentials from the ClusterProviderConfig named default, which points to a Secret. It calls the AWS API, creates the S3 bucket xp-first-7tfcj and puts the tag team: web on it. It writes the status back, so kubectl get shows READY True and SYNCED True. Drift: someone deletes the tag by hand in the AWS console, but the Bucket object still says team: web. On its next check, every 10 minutes by default, the provider reads the real bucket, sees the difference and adds the tag again, with no plan and no apply. Delete: kubectl delete removes the Bucket object, and the provider deletes the S3 bucket in AWS.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<rect x="144" y="10" width="246" height="280" rx="12" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
<rect x="408" y="10" width="186" height="280" rx="12" fill="none" stroke="#ff9900" stroke-width="2" stroke-dasharray="7 4"/>
<polyline points="70,74 267,74" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="267,74 267,176" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="267,253 267,176" fill="none" stroke-linejoin="round" stroke="#eab308" stroke-width="1.8" stroke-dasharray="3 3" stroke-opacity=".75"/>
<polyline points="267,176 501,176" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="392,176 392,80 501,80" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="501,254 501,176" fill="none" stroke-linejoin="round" stroke="#e11d48" stroke-width="1.6" stroke-dasharray="3 4" stroke-opacity=".6"/>
<rect x="150" y="16" width="114.2" height="16" rx="5" class="dg-box"/><text x="154" y="26" font-size="11" class="dg-muted">Kubernetes cluster</text>
<rect x="466" y="17" width="122" height="18" rx="5" class="dg-box"/><text x="584" y="29" text-anchor="end" font-size="13" font-weight="800" fill="#ff9900">AWS · us-east-2</text>
<g><rect x="8" y="42" width="124" height="64" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1" keyTimes="0;0.1227;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="12" y="46" width="116" height="56" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="70" y="70.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">You</text><text x="70" y="86" text-anchor="middle" font-size="11" class="dg-muted">kubectl create</text></g>
<g><rect x="158" y="38" width="218" height="72" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1;0;1" keyTimes="0;0.2409;0.4864;0.6045;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="162" y="42" width="210" height="64" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="267" y="63" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Bucket object</text><text x="267" y="78.5" text-anchor="middle" font-size="11" class="dg-muted">namespace default</text><text x="267" y="93.5" text-anchor="middle" font-size="11" class="dg-muted">tag team: web</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4864;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="162" y="42" width="210" height="64" rx="9" fill="#16a34a"/><text x="267" y="78.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">READY True · SYNCED True</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="162" y="42" width="210" height="64" rx="9" fill="#e11d48"/><text x="267" y="78.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<g><rect x="158" y="142" width="218" height="68" rx="12" fill="#f59e0b" fill-opacity=".18" stroke="#f59e0b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.1227;0.6045;0.7273" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="162" y="146" width="210" height="60" rx="9" class="dg-box" stroke="#f59e0b" stroke-width="2.2"/><text x="267" y="165" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">AWS provider pod</text><text x="267" y="180.5" text-anchor="middle" font-size="11" class="dg-muted">provider-aws-s3</text><text x="267" y="195.5" text-anchor="middle" font-size="11" class="dg-muted">checks every 10 minutes</text></g>
<g><rect x="158" y="224" width="218" height="58" rx="12" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2409;0.3591" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="162" y="228" width="210" height="50" rx="9" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="267" y="249.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">ClusterProviderConfig</text><text x="267" y="265" text-anchor="middle" font-size="11" class="dg-muted">default → AWS key Secret</text></g>
<rect x="424" y="52" width="154" height="56" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3591" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="420" y="48" width="162" height="64" rx="12" fill="#16a34a" fill-opacity=".18" stroke="#16a34a" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3591;0.4864;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="424" y="52" width="154" height="56" rx="9" class="dg-box" stroke="#16a34a" stroke-width="2.2"/><text x="501" y="76.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">S3 bucket</text><text x="501" y="92" text-anchor="middle" font-size="11" class="dg-muted">xp-first-7tfcj</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="424" y="52" width="154" height="56" rx="9" fill="#e11d48"/><text x="501" y="84.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<rect x="424" y="148" width="154" height="56" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3591" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="420" y="144" width="162" height="64" rx="12" fill="#16a34a" fill-opacity=".18" stroke="#16a34a" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.3591;0.4864;0.6045;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="424" y="148" width="154" height="56" rx="9" class="dg-box" stroke="#16a34a" stroke-width="2.2"/><text x="501" y="172.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Tags</text><text x="501" y="188" text-anchor="middle" font-size="11" class="dg-muted">team: web</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6045;0.7273" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="424" y="148" width="154" height="56" rx="9" fill="#d97706"/><text x="501" y="180.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">Tag deleted by hand</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><rect x="424" y="148" width="154" height="56" rx="9" fill="#e11d48"/><text x="501" y="180.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<g><rect x="420" y="226" width="162" height="56" rx="25" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6045;0.7273" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/></rect><rect x="424" y="230" width="154" height="48" rx="22" class="dg-box" stroke="#64748b" stroke-width="2.2"/><text x="501" y="250.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">AWS console</text><text x="501" y="266" text-anchor="middle" font-size="11" class="dg-muted">someone clicks</text></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0074;0.1055" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M70,74 L267,74" keyPoints="0;0;1;1" keyTimes="0;0.0074;0.1055;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1298;0.2244" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,74 L267,176" keyPoints="0;0;1;1" keyTimes="0;0.1298;0.2244;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.248;0.3425" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,253 L267,176" keyPoints="0;0;1;1" keyTimes="0;0.248;0.3425;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><g><circle cx="-4" r="5" fill="#eab308" stroke="#fff" stroke-width="1.6"/><rect x="0" y="-2" width="10" height="4" rx="1" fill="#eab308" stroke="#fff" stroke-width="1.2"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3667;0.4202" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,176 L392,176 L392,80 L501,80" keyPoints="0;0;1;1" keyTimes="0;0.3667;0.4202;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4227;0.4711" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,176 L501,176" keyPoints="0;0;1;1" keyTimes="0;0.4227;0.4711;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4935;0.588" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,176 L267,74" keyPoints="0;0;1;1" keyTimes="0;0.4935;0.588;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6119;0.7101" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M501,254 L501,176" keyPoints="0;0;1;1" keyTimes="0;0.6119;0.7101;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7355;0.7845" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M501,176 L267,176" keyPoints="0;0;1;1" keyTimes="0;0.7355;0.7845;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7955;0.8473" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,176 L501,176" keyPoints="0;0;1;1" keyTimes="0;0.7955;0.8473;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8691;0.9045" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M70,74 L267,74" keyPoints="0;0;1;1" keyTimes="0;0.8691;0.9045;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9073;0.9386" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,74 L267,176" keyPoints="0;0;1;1" keyTimes="0;0.9073;0.9386;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9427;0.9864" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><animateMotion path="M267,176 L392,176 L392,80 L501,80" keyPoints="0;0;1;1" keyTimes="0;0.9427;0.9864;1" calcMode="linear" dur="37.4s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(21.2,306.5) scale(.8)"><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g><text x="33.4" y="310">your YAML</text><g transform="translate(106.2,306.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="117.6" y="310">watch / status</text><g transform="translate(219.2,306.5) scale(.8)"><g><circle cx="-4" r="5" fill="#eab308" stroke="#fff" stroke-width="1.6"/><rect x="0" y="-2" width="10" height="4" rx="1" fill="#eab308" stroke="#fff" stroke-width="1.2"/></g></g><text x="232.2" y="310">credentials</text><g transform="translate(316.2,306.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="327.6" y="310">AWS call</text><g transform="translate(394.8,306.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="406.2" y="310">read AWS</text><g transform="translate(473.4,306.5) scale(.8)"><g><circle r="7" fill="#e11d48" stroke="#fff" stroke-width="2"/><path d="M0,-3.5 V1 M0,3.2 V3.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g><text x="484.8" y="310">by hand</text></g>
<rect x="12" y="322" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="322" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="37.4s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1227" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#7c3aed"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="345" font-size="14" font-weight="800" fill="#7c3aed">You create a Bucket object</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Build it · 1/8</text><text x="60" y="366" font-size="12.5" class="dg-text">kubectl create -f bucket.yaml: a Bucket in us-east-2 with the tag team: web.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1227;0.2409" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#7c3aed"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="345" font-size="14" font-weight="800" fill="#7c3aed">The AWS provider sees it</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Build it · 2/8</text><text x="60" y="366" font-size="12.5" class="dg-text">The provider pod watches Bucket objects and finds the new one.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2409;0.3591" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#7c3aed"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="345" font-size="14" font-weight="800" fill="#7c3aed">It reads the AWS credentials</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Build it · 3/8</text><text x="60" y="366" font-size="12.5" class="dg-text">The ClusterProviderConfig named default points to an AWS key in a Secret.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3591;0.4864" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#7c3aed"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="345" font-size="14" font-weight="800" fill="#7c3aed">It calls the AWS API</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Build it · 4/8</text><text x="60" y="366" font-size="12.5" class="dg-text">It creates the S3 bucket and puts the tag team: web on it.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4864;0.6045" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#7c3aed"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="345" font-size="14" font-weight="800" fill="#7c3aed">READY and SYNCED turn True</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Build it · 5/8</text><text x="60" y="366" font-size="12.5" class="dg-text">The provider writes the status back. kubectl get shows True and True.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6045;0.7273" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#d97706"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="345" font-size="14" font-weight="800" fill="#d97706">Someone deletes the tag by hand</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Drift · 6/8</text><text x="60" y="366" font-size="12.5" class="dg-text">In the AWS console. The Bucket object still says team: web.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7273;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#d97706"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="345" font-size="14" font-weight="800" fill="#d97706">The next check puts it back</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Drift · 7/8</text><text x="60" y="366" font-size="12.5" class="dg-text">The provider compares AWS with the object and adds the tag again.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8636" calcMode="discrete" dur="37.4s" repeatCount="indefinite"/><circle cx="36" cy="350" r="14" fill="#e11d48"/><text x="36" y="355" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="345" font-size="14" font-weight="800" fill="#e11d48">Delete the object, delete the bucket</text><text x="578" y="345" text-anchor="end" font-size="10.5" class="dg-muted">Delete · 8/8</text><text x="60" y="366" font-size="12.5" class="dg-text">kubectl delete removes the Bucket object, and the provider deletes it in AWS.</text></g>
</svg>
```

```steps
#7c3aed | Build it | You create a Bucket object | kubectl create -f bucket.yaml: a Bucket in us-east-2 with the tag team: web.
#7c3aed | Build it | The AWS provider sees it | The provider pod watches Bucket objects and finds the new one.
#7c3aed | Build it | It reads the AWS credentials | The ClusterProviderConfig named default points to an AWS key in a Secret.
#7c3aed | Build it | It calls the AWS API | It creates the S3 bucket and puts the tag team: web on it.
#7c3aed | Build it | READY and SYNCED turn True | The provider writes the status back. kubectl get shows True and True.
#d97706 | Drift | Someone deletes the tag by hand | In the AWS console. The Bucket object still says team: web.
#d97706 | Drift | The next check puts it back | The provider compares AWS with the object and adds the tag again.
#e11d48 | Delete | Delete the object, delete the bucket | kubectl delete removes the Bucket object, and the provider deletes it in AWS.
```

### The problem Crossplane solves

Most teams already run apps on Kubernetes. But the app also needs things **outside** Kubernetes: a bucket, a database, a queue. Usually that means:

- Opening a ticket and waiting days for the cloud team.
- Or giving every developer AWS console access, and hoping they set encryption and backups correctly.
- Or a second tool (like Terraform) with its own language, state and pipeline, next to the Kubernetes YAML.

With Crossplane, cloud resources are **just more Kubernetes objects**. The same `kubectl`, the same Git repo, the same Argo CD and the same RBAC rules work for a Deployment *and* for an S3 bucket. The platform team can also wrap good defaults into a small, safe API ("give me an AppBucket for dev"), so developers get what they need in minutes without being able to get it wrong.

### A real-life comparison

Terraform is like **cooking from a recipe**: you follow it when you decide to (`terraform apply`), and nothing happens in between.

Crossplane is like a **thermostat**: you set the temperature you want once, and it keeps checking and correcting, day and night. If someone opens a window, the heating comes back on by itself.

### How it works

```text
  bucket.yaml ──kubectl apply──▶  Kubernetes API  (stores the Bucket object)
                                        │  watches
                                        ▼
                               AWS provider pod  ──AWS API calls──▶  real S3 bucket
                                        │
                     writes status back: SYNCED=True, READY=True
                     and checks again every 10 minutes (fixes drift)
```

### Key words

| Word | Simple meaning |
|---|---|
| **Control plane** | A program that keeps the real world matching what you asked for. Kubernetes is one for pods; Crossplane makes it one for the cloud too |
| **Provider** | A plug-in that teaches Crossplane one cloud, like AWS. It runs as a pod and adds new kinds such as `Bucket` |
| **Managed resource (MR)** | One Kubernetes object that stands for one real cloud thing, like one S3 bucket |
| **External resource** | The real thing in the cloud (the bucket in AWS) |
| **External name** | The real name of the thing in the cloud |
| **ProviderConfig** | Which cloud credentials to use. `ClusterProviderConfig` works in all namespaces |
| **Reconcile** | "Compare what you want with what exists, and fix the difference". Crossplane does this over and over |
| **SYNCED / READY** | SYNCED = Crossplane could talk to the cloud. READY = the cloud thing is up and usable |
| **XRD** | Composite Resource Definition: your own new kind, like `AppBucket`, and the fields it allows |
| **Composition** | The recipe: which managed resources to create for one `AppBucket` |
| **XR** | Composite resource: one `AppBucket` someone created. Crossplane builds it using the Composition |
| **Function** | A small program in the Composition's pipeline that writes out the resources (patch and transform, Go templates, Python…) |
| **Package** | Something you install into Crossplane: a Provider, a Function or a Configuration (your own XRDs and Compositions, bundled) |

### Check yourself

1. Someone deletes a tag on a bucket that Crossplane manages. What happens?
2. What is the difference between a managed resource and an XR?
3. Why is it useful that cloud resources are Kubernetes objects?

> **Tip:** Answers: 1) At the provider's next check (every 10 minutes by default) it puts the tag back. 2) A managed resource is one real cloud thing (one bucket). An XR is one instance of your own bigger API (one AppBucket), which can create many managed resources. 3) You can use the same tools for apps and cloud resources: kubectl, Git, Argo CD and Kubernetes RBAC.

## Crossplane or Terraform?

> **In simple words:** Both describe cloud resources in code. Terraform runs when you tell it to. Crossplane runs all the time inside Kubernetes. Many teams use both: Terraform builds the cluster, Crossplane lets app teams ask for cloud resources.

```compare
Terraform | Crossplane
You run plan and apply when you choose | A controller checks and fixes all the time
State lives in a file (for example in S3) | State lives in Kubernetes objects
HCL files and modules | Kubernetes YAML, XRDs and Compositions
Reviewed as plan output in a pull request | Reviewed as YAML in a pull request, often synced by Argo CD
Great for the network and the cluster itself | Great for app teams getting cloud resources on their own
No server to run | Needs a Kubernetes cluster to live in
```

| Use this | When |
|---|---|
| **Terraform** | Building the foundation: VPC, EKS cluster, IAM basics. Things that exist *before* Kubernetes does. See the [Terraform guide](#/tool/terraform) |
| **Crossplane** | Giving app teams self-service cloud resources from inside Kubernetes, with drift fixed automatically and the same GitOps flow as their apps |
| **Both** | A very common setup: Terraform builds VPC + EKS, then installs Crossplane; Argo CD syncs the Crossplane YAML from Git |

> **Note:** The Crossplane AWS provider is generated from Terraform's AWS provider by a tool called **Upjet**. So the field names often look familiar if you know Terraform: `forceDestroy`, `versioningConfiguration`, `sseAlgorithm` and so on.

### Reading older tutorials

Crossplane v2 (2025) changed a lot. If a blog post or video looks different from this guide, it's probably written for v1:

| You may see (Crossplane v1) | In Crossplane v2 |
|---|---|
| **Claims** (a developer creates a claim, which makes a cluster-wide XR) | Developers create the **namespaced XR** itself in their namespace. Claims only work with the old `scope: LegacyCluster` |
| XRD `apiVersion: apiextensions.crossplane.io/v1` | XRD `apiVersion: apiextensions.crossplane.io/v2` with `scope: Namespaced` (the default) |
| Cluster-wide managed resources, `s3.aws.upbound.io/v1beta1` | Namespaced managed resources, `s3.aws.m.upbound.io/v1beta1`. The `.m.` marks the new namespaced kinds |
| Patches written straight into the Composition (`spec.resources`, `mode: Resources`) | Removed. Use `mode: Pipeline` with **function-patch-and-transform** |
| `ControllerConfig` | `DeploymentRuntimeConfig` |
| `deletionPolicy: Orphan` on a managed resource | `managementPolicies` without `Delete` |
| `writeConnectionSecretToRef` on an XR or claim | Removed for XRs: compose your own Secret. Managed resources still have it |
| `compositionRef` at the top of `spec` | Moved under `spec.crossplane` |
| `crossplane beta trace`, `crossplane beta render`, `crossplane beta validate` | `crossplane resource trace`, `crossplane composition render`, `crossplane resource validate` |
| Short package names like `upbound/provider-aws-s3` | Always the full registry path, for example `xpkg.crossplane.io/crossplane-contrib/provider-aws-s3:v2.10.0` |

## How Crossplane works inside

> **In simple words:** Crossplane is a set of pods in your cluster. The core pod handles packages and Compositions. Each provider pod talks to one cloud service. They all run the same loop: compare, fix, write the status, wait, repeat.

```flow
📝 | You apply YAML | A Bucket (managed resource) or an AppBucket (your own XR)
🗄️ | Kubernetes stores it | The API server saves the object, like any Deployment
🧩 | Crossplane composes | For an XR, the Composition's functions decide which managed resources to create
🔌 | The provider acts | The AWS provider pod calls the AWS API to create or change the real resource
✅ | Status comes back | SYNCED and READY turn True; real values appear under status.atProvider
↻ Every 10 minutes per resource (the provider's default), it compares AWS with the YAML again and fixes any drift
```

The pods you'll see in the `crossplane-system` namespace:

| Pod | What it does |
|---|---|
| `crossplane-…` | The core: installs packages, runs Compositions and their functions |
| `crossplane-rbac-manager-…` | Gives Crossplane permission to manage the new kinds that providers and XRDs add |
| `provider-aws-s3-…` | One pod per provider. It talks to AWS for its own resources (here: S3) |
| `function-…` | One pod per function used by Compositions |

### What SYNCED and READY mean

`kubectl get` shows two columns for every managed resource and XR:

| Condition | True means | False reasons you'll see |
|---|---|---|
| **SYNCED** | The last check worked: Crossplane talked to AWS and applied your settings | `ReconcileError` (look at the message: wrong credentials, no permission, bad value), `ReconcilePaused` |
| **READY** | The real resource exists and can be used | `Creating` (still being built, wait), `Deleting`, `Unavailable` |

> **Tip:** When something is wrong, `kubectl describe` the object. The **Events** at the bottom and the condition **message** almost always say what the cloud replied.

## Set up a lab cluster and install Crossplane

> **In simple words:** Make a small Kubernetes cluster on your machine with kind, then install Crossplane into it with one Helm command.

You need Docker, kind, kubectl and Helm 3.2 or later (all ready on the [Practice lab](#/lab) machine). Give Docker at least 2 GB of RAM.

```bash
kind create cluster --name crossplane-lab
kubectl get nodes
```

Install Crossplane with Helm:

```bash
helm repo add crossplane-stable https://charts.crossplane.io/stable
helm repo update

helm install crossplane \
  --namespace crossplane-system \
  --create-namespace \
  crossplane-stable/crossplane
```

Check it's running:

```bash
kubectl get pods -n crossplane-system
```

```text
NAME                                       READY   STATUS    RESTARTS   AGE
crossplane-6d67f8cd9d-g2gjw                1/1     Running   0          1m
crossplane-rbac-manager-86d9b5cf9f-2vc4s   1/1     Running   0          1m
```

See the new kinds Crossplane added to Kubernetes:

```bash
kubectl api-resources | grep crossplane.io
```

You'll see `providers`, `functions`, `compositions`, `compositeresourcedefinitions`, `usages` and more.

> **Tip:** In a real cluster, pin the version so upgrades only happen when you choose. Run `helm search repo crossplane-stable/crossplane` to see the latest chart version, then add `--version <that version>` to `helm install`.

## Install the AWS provider and connect it to AWS

> **In simple words:** Install the plug-in that knows AWS S3, then give it AWS credentials so it can create buckets. In this lab they are temporary credentials that stop working after one hour, so there is no long-lived key to leak. On EKS you'd use Pod Identity or IRSA and store no credentials at all (see "Running Crossplane in production").

### 1. Install the S3 provider

AWS is split into many small providers, one per service (`provider-aws-s3`, `provider-aws-ec2`, `provider-aws-rds`…), so you only install what you need. Create `provider.yaml`:

```yaml
apiVersion: pkg.crossplane.io/v1
kind: Provider
metadata:
  name: provider-aws-s3
spec:
  package: xpkg.crossplane.io/crossplane-contrib/provider-aws-s3:v2.10.0
```

```bash
kubectl apply -f provider.yaml
kubectl get providers
```

After a minute or two, both columns say `True`:

```text
NAME                                     INSTALLED   HEALTHY   PACKAGE                                                               AGE
crossplane-contrib-provider-family-aws   True        True      xpkg.crossplane.io/crossplane-contrib/provider-family-aws:v2.10.0   80s
provider-aws-s3                          True        True      xpkg.crossplane.io/crossplane-contrib/provider-aws-s3:v2.10.0       85s
```

The second provider, **provider-family-aws**, was installed automatically as a dependency. It handles AWS credentials for every AWS provider you install.

The provider added new kinds for every S3 setting:

```bash
kubectl get crds | grep s3.aws.m.upbound.io | head
```

### 2. Choose a safe way to sign in to AWS

Crossplane needs AWS credentials to create things. **Don't use an IAM user's access key**: it never expires, so if it leaks (a laptop, a log, a Git commit), it keeps working until someone notices. Safer choices:

| Method | Secret stored in the cluster? | How long it works | Use it for |
|---|---|---|---|
| IAM user access key | Yes | Forever, until deleted | Avoid |
| **Temporary credentials from a role** (this lab) | Yes, short-lived | 1 hour, then useless | Labs on kind or a laptop |
| **EKS Pod Identity** or **IRSA** | No secret at all | AWS renews it automatically | Real clusters. See "Running Crossplane in production" |
| WebIdentity (any cluster whose service-account tokens IAM trusts through an OIDC provider) | No secret at all | Renewed automatically | Non-EKS clusters; more setup |

For this lab we use **temporary credentials**: a role that can only use S3, and credentials from it that **expire after one hour**. Nothing is written to disk, and there's no long-lived key to delete afterwards.

Create the role (you need to be signed in to the AWS CLI as yourself first):

```bash
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)

aws iam create-role --role-name crossplane-lab \
  --max-session-duration 3600 \
  --assume-role-policy-document "{
    \"Version\": \"2012-10-17\",
    \"Statement\": [{
      \"Effect\": \"Allow\",
      \"Principal\": {\"AWS\": \"arn:aws:iam::${ACCOUNT}:root\"},
      \"Action\": \"sts:AssumeRole\"
    }]
  }"

aws iam attach-role-policy --role-name crossplane-lab \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess
```

The trust policy means "people in **my own** AWS account who are allowed to assume roles may use this role". Nobody outside your account can. The role can only use S3.

### 3. Put temporary credentials in a Secret

Ask AWS for one-hour credentials from the role and store them straight in a Kubernetes Secret, without a file:

```bash
read -r KEY SECRET TOKEN <<< "$(aws sts assume-role \
  --role-arn arn:aws:iam::${ACCOUNT}:role/crossplane-lab \
  --role-session-name crossplane-lab \
  --duration-seconds 3600 \
  --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' \
  --output text)"

kubectl create secret generic aws-secret \
  --namespace crossplane-system \
  --from-literal=creds="$(printf '[default]\naws_access_key_id = %s\naws_secret_access_key = %s\naws_session_token = %s\n' "$KEY" "$SECRET" "$TOKEN")" \
  --dry-run=client -o yaml | kubectl apply -f -

unset KEY SECRET TOKEN
```

- `aws_session_token` is what makes these credentials temporary. Without it, AWS rejects the key.
- `--dry-run=client -o yaml | kubectl apply -f -` creates the Secret the first time and **updates** it when you run it again.
- If `assume-role` says `AccessDenied` right after you created the role, wait 10 seconds and try again. New IAM roles take a moment to become usable.

> **Tip:** After one hour, resources show `SYNCED False` with an `ExpiredToken` error. That's the safety feature working. Run the two commands above again (with `ACCOUNT` set) to get fresh credentials. Crossplane picks up the new Secret by itself.

> **Warning:** Anyone who can read Secrets in `crossplane-system` can read these credentials while they're valid. In shared clusters, only admins should be able to read that namespace. In real clusters, skip Secrets completely and use Pod Identity or IRSA.

Create `providerconfig.yaml`. A **ClusterProviderConfig** named `default` is used by every managed resource that doesn't name another one:

```yaml
apiVersion: aws.m.upbound.io/v1beta1
kind: ClusterProviderConfig
metadata:
  name: default
spec:
  credentials:
    source: Secret
    secretRef:
      namespace: crossplane-system
      name: aws-secret
      key: creds
```

```bash
kubectl apply -f providerconfig.yaml
```

## Your first managed resource: an S3 bucket

> **In simple words:** Write one small YAML file for a bucket, create it with kubectl, watch it turn READY, break it by hand and see Crossplane fix it, then delete it.

S3 bucket names must be unique in the whole world, so we let Kubernetes add a random ending with `generateName`. Create `bucket.yaml`:

```yaml
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: Bucket
metadata:
  namespace: default
  generateName: xp-first-
spec:
  forProvider:
    region: us-east-2
    tags:
      team: web
```

```bash
kubectl create -f bucket.yaml
```

> **Note:** Use `kubectl create`, not `apply`, when the file uses `generateName`. Each `create` makes a new object with a new random name.

Watch it (Ctrl+C to stop):

```bash
kubectl get buckets.s3.aws.m.upbound.io -n default -w
```

```text
NAME             SYNCED   READY   EXTERNAL-NAME    AGE
xp-first-7tfcj   True     False   xp-first-7tfcj   5s
xp-first-7tfcj   True     True    xp-first-7tfcj   40s
```

> **Tip:** Always type the full kind name, `buckets.s3.aws.m.upbound.io`. The provider also installs an older, cluster-wide `Bucket` kind (`s3.aws.upbound.io`) for v1-style setups, so a plain `kubectl get bucket` can pick the wrong one.

Check the real bucket in AWS (use your own name from the output):

```bash
BUCKET=xp-first-7tfcj
aws s3api get-bucket-tagging --bucket $BUCKET
```

You'll see `team: web`, plus a few tags the provider adds by itself, starting with `crossplane-` (such as `crossplane-kind` and `crossplane-name`). They show which object made the bucket.

### See drift being fixed

Delete all the bucket's tags by hand, like someone working in the console:

```bash
aws s3api delete-bucket-tagging --bucket $BUCKET
aws s3api get-bucket-tagging --bucket $BUCKET     # NoSuchTagSet: they're gone
```

Wait up to 10 minutes (the provider's default check interval), then look again:

```bash
aws s3api get-bucket-tagging --bucket $BUCKET     # team: web is back
```

No `plan`, no `apply`: the provider noticed the difference and fixed it.

### Look inside the object

```bash
kubectl describe buckets.s3.aws.m.upbound.io $BUCKET -n default
```

Look for:

- **Spec → For Provider**: what you asked for.
- **Status → At Provider**: what AWS reports, such as the `arn` and `bucketDomainName`.
- **Conditions**: Ready and Synced, with reasons.
- **Events**: what the provider did, and any errors.

### Delete it

```bash
kubectl delete buckets.s3.aws.m.upbound.io $BUCKET -n default
aws s3api head-bucket --bucket $BUCKET            # 404 Not Found: deleted in AWS too
```

> **Warning:** Deleting the Kubernetes object deletes the real resource. Always delete your managed resources **before** you delete the cluster or uninstall the provider. Otherwise nothing is left to clean up the cloud resources, and they keep costing money.

## Managed resources in depth

> **In simple words:** Every managed resource has the same parts: what you want (`forProvider`), what Crossplane may do (`managementPolicies`), which credentials to use (`providerConfigRef`) and what AWS reports back (`status.atProvider`). Resources can also point at each other by name or by label.

### The parts of a managed resource

```yaml
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: Bucket
metadata:
  name: logs                    # the name inside Kubernetes
  namespace: team-a
  labels:
    bucket: logs
  annotations:
    crossplane.io/external-name: team-a-logs-7f3k9   # the real bucket name in AWS
spec:
  forProvider:                  # what you want; Crossplane keeps AWS like this
    region: us-east-2
    forceDestroy: false         # true = delete even when the bucket has files
    tags:
      team: team-a
  managementPolicies: ["*"]     # what Crossplane may do; "*" (all) is the default
  providerConfigRef:            # which credentials; this is the default
    kind: ClusterProviderConfig
    name: default
```

| Field | Meaning |
|---|---|
| `crossplane.io/external-name` | The resource's real name in the cloud. If you leave it out, Crossplane uses the object's `metadata.name` |
| `spec.forProvider` | The settings you want. Crossplane treats it as the **source of truth** and changes the cloud to match |
| `spec.initProvider` | Settings applied **only when creating**. Use it for values that something else changes later (for example a size that an autoscaler manages) |
| `status.atProvider` | Read-only: what the cloud reports back (ARN, endpoints, current settings) |
| `spec.managementPolicies` | What Crossplane is allowed to do (next table) |
| `spec.providerConfigRef` | `kind` + `name` of the credentials to use: a `ClusterProviderConfig`, or a `ProviderConfig` in the same namespace |
| `spec.writeConnectionSecretToRef` | Optional: the name of a Secret (in the same namespace) where Crossplane writes connection details, such as a database password and endpoint |

> **Note:** If you change a field that the cloud can't change in place, Crossplane does **not** delete and recreate the resource (unlike Terraform's "forces replacement"). The resource shows `SYNCED False` with the error instead, so you decide what to do.

### Management policies: what Crossplane may do

| Policy | Crossplane may… |
|---|---|
| `Observe` | Read the real resource and fill `status.atProvider`. Never changes anything |
| `Create` | Create the resource if it doesn't exist |
| `Update` | Change the resource when `forProvider` changes (and fix drift) |
| `Delete` | Delete the real resource when you delete the object |
| `LateInitialize` | Copy settings from the cloud into `forProvider` when you left them empty |
| `*` | All of the above. The default |

Useful combinations:

| You want | `managementPolicies` |
|---|---|
| Full control (normal) | `["*"]` |
| Read-only: watch an existing resource but never touch it | `["Observe"]` |
| Keep the cloud resource when the object is deleted (v1's `deletionPolicy: Orphan`) | `["Observe", "Create", "Update", "LateInitialize"]` |
| Pause it completely | `[]`, or the annotation `crossplane.io/paused: "true"` |

> **Warning:** A paused resource can't be deleted, not even with `kubectl delete`. Remove the pause first.

### Resources that point at each other

S3 settings like versioning are separate kinds that point at a bucket. You can point three ways:

| Way | Field | When |
|---|---|---|
| By real name | `bucket: team-a-logs-7f3k9` | The bucket isn't managed by Crossplane |
| By object name | `bucketRef: {name: logs}` | You know the Bucket object's name |
| By label | `bucketSelector: {matchLabels: {...}}` | Pick any Bucket with these labels (also `matchControllerRef: true` inside Compositions) |

Create the namespace, then a bucket with versioning (by object name) and a public access block (by label). Save as `logs.yaml`, and change the external name to something unique:

```yaml
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: Bucket
metadata:
  name: logs
  namespace: team-a
  labels:
    bucket: logs
  annotations:
    crossplane.io/external-name: team-a-logs-7f3k9
spec:
  forProvider:
    region: us-east-2
---
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: BucketVersioning
metadata:
  name: logs
  namespace: team-a
spec:
  forProvider:
    region: us-east-2
    bucketRef:
      name: logs                # the Bucket object above
    versioningConfiguration:
      status: Enabled
---
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: BucketPublicAccessBlock
metadata:
  name: logs
  namespace: team-a
spec:
  forProvider:
    region: us-east-2
    bucketSelector:
      matchLabels:
        bucket: logs            # any Bucket with this label
    blockPublicAcls: true
    blockPublicPolicy: true
    ignorePublicAcls: true
    restrictPublicBuckets: true
```

```bash
kubectl create namespace team-a
kubectl apply -f logs.yaml
kubectl get managed -n team-a
```

`kubectl get managed` lists every managed resource, of every kind. The versioning and access block wait until the bucket exists, then fill in the real bucket name themselves. Delete all three with `kubectl delete -f logs.yaml`.

## Import a resource that already exists

> **In simple words:** You already have a bucket that someone made by hand. Tell Crossplane its real name and say "only look, don't touch". Once you're happy, give Crossplane full control.

### Step 1: observe only

```yaml
apiVersion: s3.aws.m.upbound.io/v1beta1
kind: Bucket
metadata:
  name: old-reports
  namespace: default
  annotations:
    crossplane.io/external-name: my-old-reports-bucket   # the bucket's real name
spec:
  managementPolicies: ["Observe"]
  forProvider:
    region: us-east-2
```

```bash
kubectl apply -f old-reports.yaml
kubectl get buckets.s3.aws.m.upbound.io old-reports -n default -o yaml
```

Crossplane finds the bucket and fills `status.atProvider` with its real settings. With `Observe` it **never changes or deletes** the bucket, so this step is safe.

### Step 2: take control

Copy the settings you care about from `status.atProvider` into `spec.forProvider`, and allow everything:

```yaml
spec:
  managementPolicies: ["*"]
  forProvider:
    region: us-east-2
    tags:
      team: reports
```

From now on Crossplane manages the bucket like one it created, and **deleting the object deletes the bucket**. If you don't want that, use `["Observe", "Create", "Update", "LateInitialize"]` instead of `["*"]`.

> **Tip:** Importing is how teams move existing infrastructure into Crossplane without rebuilding it. Start with Observe, compare `atProvider` with what you expect, and switch on control one resource at a time.

## Compositions: build your own platform API

> **In simple words:** Writing four YAML objects for every bucket is too much for app teams, and they might forget encryption. So the platform team writes a **recipe** once. Developers then create one small object, like an `AppBucket` with `environment: dev`, and Crossplane builds all the pieces with safe defaults.

### Watch how it works

```svg Watch it work: a developer asks for an AppBucket, the Composition runs its functions, Crossplane creates four managed resources, the provider builds them in AWS, and the AppBucket turns READY. The animation loops.
<svg viewBox="0 0 600 416" role="img" data-anim="crossplane-composition" data-dur="42.67" data-starts="0 4.59 9.18 13.77 18.7 23.63 28.22 33.15 37.57" aria-label="Animated Crossplane composition. Ask for it: a developer applies five lines of YAML in namespace team-a, an AppBucket named logs with environment dev. Crossplane picks the Composition for the AppBucket kind, which lists the functions to run. Compose: function 1, patch and transform, fills in four resources and copies the team, environment and region into each one. Crossplane creates four managed resources in team-a: a Bucket, bucket versioning, a public access block and encryption. The AWS provider builds them: first the bucket, then the three settings that point to it. Ready: AWS confirms each one, so all four managed resources show READY True. Function 2, auto-ready, sees that all four are ready, so the AppBucket shows READY True. The developer runs kubectl get appbucket and sees READY True and the real bucket name. Delete: deleting the AppBucket makes Crossplane delete the four managed resources and the bucket in AWS.">
<style>@media (prefers-reduced-motion: reduce) { .dfa-move { display: none } }</style>
<polyline points="70,48 223,48" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="223,48 388,48" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="534,48 388,48" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="388,48 388,132" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="388,132 534,132" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="534,132 534,92 388,92" fill="none" stroke-linejoin="round" stroke="#0d9488" stroke-width="1.8" stroke-dasharray="6 3" stroke-opacity=".7"/>
<polyline points="388,158 388,180" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="80,180 519,180" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="80,180 80,196" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="226,180 226,196" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="372,180 372,196" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="519,180 519,196" fill="none" stroke-linejoin="round" stroke="#f97316" stroke-width="1.8" stroke-dasharray="5 4" stroke-opacity=".65"/>
<polyline points="80,248 80,274" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="226,248 226,274" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="372,248 372,274" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<polyline points="519,248 519,274" fill="none" stroke-linejoin="round" stroke="#a855f7" stroke-width="1.8" stroke-dasharray="2 4" stroke-opacity=".75"/>
<g><rect x="8" y="16" width="124" height="64" rx="12" fill="#0891b2" fill-opacity=".18" stroke="#0891b2" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1" keyTimes="0;0.1076;0.7769" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="12" y="20" width="116" height="56" rx="9" class="dg-box" stroke="#0891b2" stroke-width="2.2"/><text x="70" y="44.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Developer</text><text x="70" y="60" text-anchor="middle" font-size="11" class="dg-muted">namespace team-a</text></g>
<g><rect x="146" y="16" width="154" height="64" rx="12" fill="#0891b2" fill-opacity=".18" stroke="#0891b2" stroke-width="3" opacity="1"><animate attributeName="opacity" values="1;0;1" keyTimes="0;0.2151;0.6614" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="150" y="20" width="146" height="56" rx="9" class="dg-box" stroke="#0891b2" stroke-width="2.2"/><text x="223" y="44.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">AppBucket</text><text x="223" y="60" text-anchor="middle" font-size="11" class="dg-muted">logs · env: dev</text><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6614;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="150" y="20" width="146" height="56" rx="9" fill="#16a34a"/><text x="223" y="52.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">READY True</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="150" y="20" width="146" height="56" rx="9" fill="#e11d48"/><text x="223" y="52.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<g><rect x="314" y="16" width="148" height="64" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1;0" keyTimes="0;0.1076;0.3227;0.6614;0.7769" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="318" y="20" width="140" height="56" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="388" y="44.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Crossplane</text><text x="388" y="60" text-anchor="middle" font-size="11" class="dg-muted">runs the pipeline</text></g>
<g><rect x="476" y="16" width="116" height="64" rx="12" fill="#7c3aed" fill-opacity=".18" stroke="#7c3aed" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1076;0.2151" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="480" y="20" width="108" height="56" rx="9" class="dg-box" stroke="#7c3aed" stroke-width="2.2"/><text x="534" y="44.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Composition</text><text x="534" y="60" text-anchor="middle" font-size="11" class="dg-muted">the recipe</text></g>
<g><rect x="314" y="102" width="148" height="60" rx="12" fill="#a855f7" fill-opacity=".18" stroke="#a855f7" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2151;0.4382" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="318" y="106" width="140" height="52" rx="9" class="dg-box" stroke="#a855f7" stroke-width="2.2"/><text x="388" y="128.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Function 1</text><text x="388" y="144" text-anchor="middle" font-size="11" class="dg-muted">patch &amp; transform</text></g>
<g><rect x="476" y="102" width="116" height="60" rx="12" fill="#a855f7" fill-opacity=".18" stroke="#a855f7" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6614;0.7769" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="480" y="106" width="108" height="52" rx="9" class="dg-box" stroke="#a855f7" stroke-width="2.2"/><text x="534" y="128.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Function 2</text><text x="534" y="144" text-anchor="middle" font-size="11" class="dg-muted">auto-ready</text></g>
<rect x="12" y="196" width="136" height="52" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3227" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="8" y="192" width="144" height="60" rx="12" fill="#f59e0b" fill-opacity=".18" stroke="#f59e0b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3227;0.6614;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="12" y="196" width="136" height="52" rx="9" class="dg-box" stroke="#f59e0b" stroke-width="2.2"/><text x="80" y="218.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Bucket</text><text x="80" y="234" text-anchor="middle" font-size="11" class="dg-muted">team + env tags</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="12" y="196" width="136" height="52" rx="9" fill="#e11d48"/><text x="80" y="226.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<rect x="158" y="196" width="136" height="52" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3227" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="154" y="192" width="144" height="60" rx="12" fill="#f59e0b" fill-opacity=".18" stroke="#f59e0b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3227;0.6614;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="158" y="196" width="136" height="52" rx="9" class="dg-box" stroke="#f59e0b" stroke-width="2.2"/><text x="226" y="218.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Versioning</text><text x="226" y="234" text-anchor="middle" font-size="11" class="dg-muted">status: Enabled</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="158" y="196" width="136" height="52" rx="9" fill="#e11d48"/><text x="226" y="226.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<rect x="304" y="196" width="136" height="52" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3227" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="300" y="192" width="144" height="60" rx="12" fill="#f59e0b" fill-opacity=".18" stroke="#f59e0b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3227;0.6614;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="304" y="196" width="136" height="52" rx="9" class="dg-box" stroke="#f59e0b" stroke-width="2.2"/><text x="372" y="218.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Public access</text><text x="372" y="234" text-anchor="middle" font-size="11" class="dg-muted">all blocked</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="304" y="196" width="136" height="52" rx="9" fill="#e11d48"/><text x="372" y="226.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<rect x="450" y="196" width="138" height="52" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.3227" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="446" y="192" width="146" height="60" rx="12" fill="#f59e0b" fill-opacity=".18" stroke="#f59e0b" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.3227;0.6614;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="450" y="196" width="138" height="52" rx="9" class="dg-box" stroke="#f59e0b" stroke-width="2.2"/><text x="519" y="218.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">Encryption</text><text x="519" y="234" text-anchor="middle" font-size="11" class="dg-muted">AES256</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="450" y="196" width="138" height="52" rx="9" fill="#e11d48"/><text x="519" y="226.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<rect x="12" y="274" width="576" height="50" rx="9" class="dg-box"/><g opacity="0.28"><animate attributeName="opacity" values="0.28;1" keyTimes="0;0.4382" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="8" y="270" width="584" height="58" rx="12" fill="#16a34a" fill-opacity=".18" stroke="#16a34a" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;0;1" keyTimes="0;0.4382;0.5538;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/></rect><rect x="12" y="274" width="576" height="50" rx="9" class="dg-box" stroke="#16a34a" stroke-width="2.2"/><text x="300" y="295.5" text-anchor="middle" font-size="13" font-weight="800" class="dg-text">S3 bucket in AWS</text><text x="300" y="311" text-anchor="middle" font-size="11" class="dg-muted">logs-x7k2p · versioned · private · encrypted</text><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><rect x="12" y="274" width="576" height="50" rx="9" fill="#e11d48"/><text x="300" y="303.5" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">✕ deleted</text></g></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5538;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="142" cy="200" r="9.5" fill="#059669" stroke="#fff" stroke-width="2"/><path d="M137.5,200 L141,203.5 L146.5,196.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5538;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="288" cy="200" r="9.5" fill="#059669" stroke="#fff" stroke-width="2"/><path d="M283.5,200 L287,203.5 L292.5,196.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5538;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="434" cy="200" r="9.5" fill="#059669" stroke="#fff" stroke-width="2"/><path d="M429.5,200 L433,203.5 L438.5,196.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5538;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="582" cy="200" r="9.5" fill="#059669" stroke="#fff" stroke-width="2"/><path d="M577.5,200 L581,203.5 L586.5,196.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.0065;0.0925" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M70,48 L223,48" keyPoints="0;0;1;1" keyTimes="0;0.0065;0.0925;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.114;0.156" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M223,48 L388,48" keyPoints="0;0;1;1" keyTimes="0;0.114;0.156;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1614;0.2022" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M534,48 L388,48" keyPoints="0;0;1;1" keyTimes="0;0.1614;0.2022;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2216;0.3076" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M388,48 L388,132" keyPoints="0;0;1;1" keyTimes="0;0.2216;0.3076;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3296;0.4221" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M388,132 L388,180 L80,180 L80,222" keyPoints="0;0;1;1" keyTimes="0;0.3296;0.4221;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3296;0.4221" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M388,132 L388,180 L226,180 L226,222" keyPoints="0;0;1;1" keyTimes="0;0.3296;0.4221;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3296;0.4221" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M388,132 L388,180 L372,180 L372,222" keyPoints="0;0;1;1" keyTimes="0;0.3296;0.4221;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3296;0.4221" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M388,132 L388,180 L519,180 L519,222" keyPoints="0;0;1;1" keyTimes="0;0.3296;0.4221;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4452;0.5376" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M80,222 L80,299" keyPoints="0;0;1;1" keyTimes="0;0.4452;0.5376;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4452;0.5376" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M226,222 L226,299" keyPoints="0;0;1;1" keyTimes="0;0.4452;0.5376;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4452;0.5376" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M372,222 L372,299" keyPoints="0;0;1;1" keyTimes="0;0.4452;0.5376;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4452;0.5376" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M519,222 L519,299" keyPoints="0;0;1;1" keyTimes="0;0.4452;0.5376;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5602;0.6463" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M80,299 L80,222" keyPoints="0;0;1;1" keyTimes="0;0.5602;0.6463;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5602;0.6463" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M226,299 L226,222" keyPoints="0;0;1;1" keyTimes="0;0.5602;0.6463;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5602;0.6463" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M372,299 L372,222" keyPoints="0;0;1;1" keyTimes="0;0.5602;0.6463;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5602;0.6463" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M519,299 L519,222" keyPoints="0;0;1;1" keyTimes="0;0.5602;0.6463;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6683;0.7607" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M534,132 L534,92 L388,92 L388,48 L223,48" keyPoints="0;0;1;1" keyTimes="0;0.6683;0.7607;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7831;0.866" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M223,48 L70,48" keyPoints="0;0;1;1" keyTimes="0;0.7831;0.866;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.8853;0.9283" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M70,48 L223,48" keyPoints="0;0;1;1" keyTimes="0;0.8853;0.9283;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9343;0.9857" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M80,222 L80,299" keyPoints="0;0;1;1" keyTimes="0;0.9343;0.9857;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9343;0.9857" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M226,222 L226,299" keyPoints="0;0;1;1" keyTimes="0;0.9343;0.9857;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9343;0.9857" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M372,222 L372,299" keyPoints="0;0;1;1" keyTimes="0;0.9343;0.9857;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g class="dfa-move" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.9343;0.9857" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><animateMotion path="M519,222 L519,299" keyPoints="0;0;1;1" keyTimes="0;0.9343;0.9857;1" calcMode="linear" dur="42.67s" repeatCount="indefinite"/><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g>
<g font-size="10.5" class="dg-muted"><g transform="translate(21.2,340.5) scale(.8)"><rect x="-8" y="-7" width="16" height="14" rx="3" fill="#f97316" stroke="#fff" stroke-width="2"/></g><text x="33.4" y="344">YAML / new object</text><g transform="translate(151,340.5) scale(.8)"><circle r="6" fill="#a855f7" stroke="#fff" stroke-width="2"/></g><text x="162.4" y="344">request</text><g transform="translate(224,340.5) scale(.8)"><circle r="6.5" fill="#0d9488" stroke="#fff" stroke-width="2"/></g><text x="235.4" y="344">recipe / status</text><g transform="translate(341.8,340.5) scale(.8)"><circle r="5" fill="#0ea5e9" stroke="#fff" stroke-width="2"/></g><text x="353.2" y="344">check AWS</text></g>
<rect x="12" y="356" width="576" height="56" rx="10" class="dg-box" stroke="#94a3b8" stroke-opacity=".45"/><rect x="12" y="356" width="0" height="3" rx="1.5" fill="#94a3b8"><animate attributeName="width" values="0;576" dur="42.67s" repeatCount="indefinite"/></rect><g opacity="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.1076" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#0891b2"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">1</text><text x="60" y="379" font-size="14" font-weight="800" fill="#0891b2">A developer asks for an AppBucket</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Ask for it · 1/9</text><text x="60" y="400" font-size="12.5" class="dg-text">Five lines of YAML in namespace team-a: name logs, environment dev.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.1076;0.2151" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#0891b2"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">2</text><text x="60" y="379" font-size="14" font-weight="800" fill="#0891b2">Crossplane picks the recipe</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Ask for it · 2/9</text><text x="60" y="400" font-size="12.5" class="dg-text">The Composition for the AppBucket kind lists the functions to run.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.2151;0.3227" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#7c3aed"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">3</text><text x="60" y="379" font-size="14" font-weight="800" fill="#7c3aed">Function 1 fills in 4 resources</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Compose · 3/9</text><text x="60" y="400" font-size="12.5" class="dg-text">Patch and transform copies the team, env and region into each one.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.3227;0.4382" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#7c3aed"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">4</text><text x="60" y="379" font-size="14" font-weight="800" fill="#7c3aed">Crossplane creates 4 managed resources</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Compose · 4/9</text><text x="60" y="400" font-size="12.5" class="dg-text">A Bucket, versioning, a public access block and encryption, in team-a.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4382;0.5538" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#7c3aed"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">5</text><text x="60" y="379" font-size="14" font-weight="800" fill="#7c3aed">The AWS provider builds them</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Compose · 5/9</text><text x="60" y="400" font-size="12.5" class="dg-text">It creates the bucket, then the 3 settings that point to it.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.5538;0.6614" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#16a34a"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">6</text><text x="60" y="379" font-size="14" font-weight="800" fill="#16a34a">Each resource reports Ready</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Ready · 6/9</text><text x="60" y="400" font-size="12.5" class="dg-text">AWS confirms each one, so all 4 managed resources show READY True.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.6614;0.7769" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#16a34a"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">7</text><text x="60" y="379" font-size="14" font-weight="800" fill="#16a34a">Function 2 marks the AppBucket ready</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Ready · 7/9</text><text x="60" y="400" font-size="12.5" class="dg-text">auto-ready sees all 4 are ready, so the AppBucket shows READY True.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;0.7769;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#16a34a"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">8</text><text x="60" y="379" font-size="14" font-weight="800" fill="#16a34a">The developer reads the status</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Ready · 8/9</text><text x="60" y="400" font-size="12.5" class="dg-text">kubectl get appbucket shows READY True and the real bucket name.</text></g><g opacity="0"><animate attributeName="opacity" values="0;1" keyTimes="0;0.8805" calcMode="discrete" dur="42.67s" repeatCount="indefinite"/><circle cx="36" cy="384" r="14" fill="#e11d48"/><text x="36" y="389" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">9</text><text x="60" y="379" font-size="14" font-weight="800" fill="#e11d48">Delete the AppBucket: all of it goes</text><text x="578" y="379" text-anchor="end" font-size="10.5" class="dg-muted">Delete · 9/9</text><text x="60" y="400" font-size="12.5" class="dg-text">Crossplane deletes the 4 managed resources, and the bucket in AWS.</text></g>
</svg>
```

```steps
#0891b2 | Ask for it | A developer asks for an AppBucket | Five lines of YAML in namespace team-a: name logs, environment dev.
#0891b2 | Ask for it | Crossplane picks the recipe | The Composition for the AppBucket kind lists the functions to run.
#7c3aed | Compose | Function 1 fills in 4 resources | Patch and transform copies the team, env and region into each one.
#7c3aed | Compose | Crossplane creates 4 managed resources | A Bucket, versioning, a public access block and encryption, in team-a.
#7c3aed | Compose | The AWS provider builds them | It creates the bucket, then the 3 settings that point to it.
#16a34a | Ready | Each resource reports Ready | AWS confirms each one, so all 4 managed resources show READY True.
#16a34a | Ready | Function 2 marks the AppBucket ready | auto-ready sees all 4 are ready, so the AppBucket shows READY True.
#16a34a | Ready | The developer reads the status | kubectl get appbucket shows READY True and the real bucket name.
#e11d48 | Delete | Delete the AppBucket: all of it goes | Crossplane deletes the 4 managed resources, and the bucket in AWS.
```

### The three pieces

| Piece | Written by | It's like… |
|---|---|---|
| **XRD** (Composite Resource Definition) | Platform team | The **order form**: a new kind (`AppBucket`) and the fields people may fill in |
| **Composition** | Platform team | The **recipe**: what to build for one order, written as a pipeline of functions |
| **XR** (composite resource) | App team | One **filled-in form**: `AppBucket logs, environment dev` |

```flow
📋 | XRD | Adds the kind AppBucket with fields environment and region
📜 | Composition | Says: for each AppBucket, run function-patch-and-transform, then function-auto-ready
🙋 | XR | A developer creates AppBucket "logs" in namespace team-a
⚙️ | Pipeline | The functions return the resources to create; Crossplane creates them in team-a
☁️ | Provider | Builds the real bucket and settings in AWS
↻ Crossplane keeps the composed resources matching the recipe; change the XR and they update
```

In Crossplane v2 an XR lives **in a namespace**, and everything it creates lives in the same namespace. Kubernetes RBAC on namespaces then decides who may create and see what.

> **Note:** A Composition can create **any** Kubernetes resource, not only cloud resources. The next lab composes a plain Deployment and Service, so you can learn compositions with no cloud account at all.

## Composition lab 1 (no cloud): a WebApp

> **In simple words:** Make your own `WebApp` kind. A developer writes just the image name, and Crossplane creates a Deployment and a Service for it. This runs on your kind cluster and needs no AWS account.

### 1. Install the functions

Functions are packages too. Install **patch-and-transform** (copies values from the XR into the resources) and **auto-ready** (marks the XR ready when its resources are ready). Save as `functions.yaml`:

```yaml
apiVersion: pkg.crossplane.io/v1
kind: Function
metadata:
  name: function-patch-and-transform
spec:
  package: xpkg.crossplane.io/crossplane-contrib/function-patch-and-transform:v0.11.3
---
apiVersion: pkg.crossplane.io/v1
kind: Function
metadata:
  name: function-auto-ready
spec:
  package: xpkg.crossplane.io/crossplane-contrib/function-auto-ready:v0.7.5
```

```bash
kubectl apply -f functions.yaml
kubectl get functions        # wait for INSTALLED and HEALTHY to be True
```

### 2. The XRD: your new kind

Save as `webapp-xrd.yaml`. The schema is normal OpenAPI, like any CRD: types, defaults, limits and required fields.

```yaml
apiVersion: apiextensions.crossplane.io/v2
kind: CompositeResourceDefinition
metadata:
  name: webapps.platform.example.com   # must be <plural>.<group>
spec:
  scope: Namespaced
  group: platform.example.com
  names:
    kind: WebApp
    plural: webapps
  versions:
  - name: v1alpha1
    served: true
    referenceable: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              image:
                type: string
                description: The container image to run, for example nginx:1.27
              replicas:
                type: integer
                minimum: 1
                maximum: 5
                default: 2
            required:
            - image
          status:
            type: object
            properties:
              availableReplicas:
                type: integer
              address:
                type: string
```

```bash
kubectl apply -f webapp-xrd.yaml
kubectl get xrd               # ESTABLISHED should be True
```

### 3. The Composition: the recipe

Save as `webapp-composition.yaml`:

```yaml
apiVersion: apiextensions.crossplane.io/v1
kind: Composition
metadata:
  name: webapp
spec:
  compositeTypeRef:
    apiVersion: platform.example.com/v1alpha1
    kind: WebApp
  mode: Pipeline
  pipeline:
  - step: deployment-and-service
    functionRef:
      name: function-patch-and-transform
    input:
      apiVersion: pt.fn.crossplane.io/v1beta1
      kind: Resources
      resources:
      - name: deployment
        base:
          apiVersion: apps/v1
          kind: Deployment
          spec:
            template:
              spec:
                containers:
                - name: web
                  ports:
                  - containerPort: 80
        patches:
        - type: FromCompositeFieldPath       # XR -> resource
          fromFieldPath: metadata.name
          toFieldPath: spec.selector.matchLabels[app]
        - type: FromCompositeFieldPath
          fromFieldPath: metadata.name
          toFieldPath: spec.template.metadata.labels[app]
        - type: FromCompositeFieldPath
          fromFieldPath: spec.image
          toFieldPath: spec.template.spec.containers[0].image
        - type: FromCompositeFieldPath
          fromFieldPath: spec.replicas
          toFieldPath: spec.replicas
        - type: ToCompositeFieldPath         # resource -> XR status
          fromFieldPath: status.availableReplicas
          toFieldPath: status.availableReplicas
        readinessChecks:
        - type: MatchCondition
          matchCondition:
            type: Available
            status: "True"
      - name: service
        base:
          apiVersion: v1
          kind: Service
          spec:
            ports:
            - port: 80
              targetPort: 80
        patches:
        - type: FromCompositeFieldPath
          fromFieldPath: metadata.name
          toFieldPath: spec.selector[app]
        - type: ToCompositeFieldPath
          fromFieldPath: spec.clusterIP
          toFieldPath: status.address
        readinessChecks:
        - type: NonEmpty
          fieldPath: spec.clusterIP
```

What the parts mean:

- **compositeTypeRef**: this recipe is for the `WebApp` kind.
- **base**: the starting YAML of each resource.
- **patches**: copy values in. `FromCompositeFieldPath` copies from the XR into the resource. `ToCompositeFieldPath` copies from the resource back into the XR's status, so developers can see it. `[app]` means "the map key `app`", and `[0]` means "the first item in the list".
- **readinessChecks**: when this resource counts as ready. A Deployment has no `Ready` condition, so we wait for `Available`. The Service is ready once it has a cluster IP.

```bash
kubectl apply -f webapp-composition.yaml
```

### 4. Be the developer: create a WebApp

Save as `hello.yaml`. Just 7 lines:

```yaml
apiVersion: platform.example.com/v1alpha1
kind: WebApp
metadata:
  name: hello
  namespace: team-a
spec:
  image: nginx:1.27
```

```bash
kubectl create namespace team-a          # skip if it exists
kubectl apply -f hello.yaml
kubectl get webapp -n team-a
```

```text
NAME    SYNCED   READY   COMPOSITION   AGE
hello   True     True    webapp        30s
```

```bash
kubectl get deploy,svc -n team-a                     # names start with hello-
kubectl get webapp hello -n team-a -o jsonpath='{.status}{"\n"}'
```

The status shows `availableReplicas: 2` (the default from the XRD) and the Service's cluster IP.

### 5. Change it, break it, delete it

```bash
# Change: add "replicas: 3" under spec in hello.yaml, then
kubectl apply -f hello.yaml
kubectl get deploy -n team-a                         # now 3 replicas

# Break: scale the Deployment by hand
# (Crossplane labels everything it makes with crossplane.io/composite=<XR name>)
kubectl scale deploy -n team-a -l crossplane.io/composite=hello --replicas=1
kubectl get deploy -n team-a -w                      # Crossplane sets it back to 3

# Delete: everything it made goes too
kubectl delete -f hello.yaml
kubectl get deploy,svc -n team-a
```

> **Note:** Crossplane can already create Deployments and every kind that providers and XRDs add. For other built-in or third-party kinds, give it permission with a ClusterRole that has the label `rbac.crossplane.io/aggregate-to-crossplane: "true"`. Otherwise the XR shows `SYNCED False` with a "forbidden" error.

## Composition lab 2 (AWS): an AppBucket for every team

> **In simple words:** Build the real thing: an `AppBucket` kind. A developer writes only the environment. Crossplane creates a bucket that is always private, encrypted and versioned, tagged with the team and the environment.

You need the S3 provider and the `default` ClusterProviderConfig from earlier, and the two functions from lab 1.

### The XRD

Save as `appbucket-xrd.yaml`:

```yaml
apiVersion: apiextensions.crossplane.io/v2
kind: CompositeResourceDefinition
metadata:
  name: appbuckets.platform.example.com
spec:
  scope: Namespaced
  group: platform.example.com
  names:
    kind: AppBucket
    plural: appbuckets
  versions:
  - name: v1alpha1
    served: true
    referenceable: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              environment:
                type: string
                enum: [dev, prod]
                description: dev buckets are deleted even when they hold files; prod buckets are not.
              region:
                type: string
                default: us-east-2
            required:
            - environment
          status:
            type: object
            properties:
              bucketName:
                type: string
              arn:
                type: string
```

### The Composition

Save as `appbucket-composition.yaml`. Read the comments: this is where the platform team's rules live.

```yaml
apiVersion: apiextensions.crossplane.io/v1
kind: Composition
metadata:
  name: appbucket-aws
spec:
  compositeTypeRef:
    apiVersion: platform.example.com/v1alpha1
    kind: AppBucket
  mode: Pipeline
  pipeline:
  - step: bucket-and-settings
    functionRef:
      name: function-patch-and-transform
    input:
      apiVersion: pt.fn.crossplane.io/v1beta1
      kind: Resources
      patchSets:                       # patches shared by several resources
      - name: region
        patches:
        - type: FromCompositeFieldPath
          fromFieldPath: spec.region
          toFieldPath: spec.forProvider.region
      resources:
      - name: bucket
        base:
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: Bucket
          spec:
            forProvider:
              tags:
                managed-by: crossplane
        patches:
        - type: PatchSet
          patchSetName: region
        - type: FromCompositeFieldPath     # tag with the team = the namespace
          fromFieldPath: metadata.namespace
          toFieldPath: spec.forProvider.tags[team]
        - type: FromCompositeFieldPath
          fromFieldPath: spec.environment
          toFieldPath: spec.forProvider.tags[environment]
        - type: FromCompositeFieldPath     # dev: delete even with files in it
          fromFieldPath: spec.environment
          toFieldPath: spec.forProvider.forceDestroy
          transforms:
          - type: map
            map:
              dev: true
              prod: false
        - type: ToCompositeFieldPath       # show the real name and ARN on the XR
          fromFieldPath: status.atProvider.id
          toFieldPath: status.bucketName
        - type: ToCompositeFieldPath
          fromFieldPath: status.atProvider.arn
          toFieldPath: status.arn
      - name: versioning
        base:
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: BucketVersioning
          spec:
            forProvider:
              bucketSelector:
                matchControllerRef: true   # the Bucket made for the same XR
              versioningConfiguration:
                status: Enabled
        patches:
        - type: PatchSet
          patchSetName: region
      - name: public-access-block
        base:
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: BucketPublicAccessBlock
          spec:
            forProvider:
              bucketSelector:
                matchControllerRef: true
              blockPublicAcls: true
              blockPublicPolicy: true
              ignorePublicAcls: true
              restrictPublicBuckets: true
        patches:
        - type: PatchSet
          patchSetName: region
      - name: encryption
        base:
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: BucketServerSideEncryptionConfiguration
          spec:
            forProvider:
              bucketSelector:
                matchControllerRef: true
              rule:
              - applyServerSideEncryptionByDefault:
                  sseAlgorithm: AES256
        patches:
        - type: PatchSet
          patchSetName: region
  - step: automatically-detect-ready-composed-resources
    functionRef:
      name: function-auto-ready
```

```bash
kubectl apply -f appbucket-xrd.yaml
kubectl apply -f appbucket-composition.yaml
kubectl get xrd,compositions
```

### Be the developer

Save as `logs-appbucket.yaml`:

```yaml
apiVersion: platform.example.com/v1alpha1
kind: AppBucket
metadata:
  name: logs
  namespace: team-a
spec:
  environment: dev
```

```bash
kubectl apply -f logs-appbucket.yaml
kubectl get appbucket -n team-a
kubectl get managed -n team-a          # the 4 managed resources it made
```

When READY is True, read the real bucket name and check AWS:

```bash
NAME=$(kubectl get appbucket logs -n team-a -o jsonpath='{.status.bucketName}')
echo $NAME                                         # like logs-x7k2p
aws s3api get-bucket-versioning --bucket $NAME     # Status: Enabled
aws s3api get-public-access-block --bucket $NAME   # all four: true
aws s3api get-bucket-encryption --bucket $NAME     # AES256
```

The bucket name is the AppBucket's name plus a random ending, because each composed resource gets a generated name.

Try drift: turn versioning off by hand. Within 10 minutes it's back to `Enabled`, because the Composition says so:

```bash
aws s3api put-bucket-versioning --bucket $NAME --versioning-configuration Status=Suspended
```

Clean up. One delete removes all four managed resources and the bucket:

```bash
kubectl delete appbucket logs -n team-a
```

### Let teams use it, and only it

App teams should create AppBuckets in their own namespace, but not raw managed resources (so they can't skip encryption). Give them a Role for the XR kind only:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: appbucket-user
  namespace: team-a
rules:
- apiGroups: ["platform.example.com"]
  resources: ["appbuckets"]
  verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: appbucket-user
  namespace: team-a
subjects:
- kind: Group
  name: team-a-developers
  apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: appbucket-user
  apiGroup: rbac.authorization.k8s.io
```

## Composition functions in depth

> **In simple words:** A Composition is a pipeline. Each step runs a function, a small program, and passes its result to the next step. You can write steps in YAML patches, Go templates, KCL or Python, and test the whole pipeline on your laptop.

### How the pipeline runs

- Crossplane calls the functions **in the order they're listed**.
- Each function gets the XR, the resources that exist now (the *observed* state) and what earlier steps want (the *desired* state). It returns the desired state with its own changes added.
- After the last step, Crossplane creates, updates or deletes resources to match.
- A resource that no step returns any more is **deleted**. So a function must always pass on what it received.

### Pick a language

| Function | Write the recipe as | Good for |
|---|---|---|
| `function-patch-and-transform` | YAML bases + patches | Most teams start here. No code |
| `function-go-templating` | Go templates (like Helm) | Loops and if/else, if you know Helm templates |
| `function-kcl` | KCL | Config logic with a typed language |
| `function-python` | Python | Real code, when logic gets complex |
| `function-kro` | YAML + CEL expressions | If you know kro |
| `function-auto-ready` | (no input) | Last step: XR is ready when all its resources are ready |

### Patch and transform reference

Patch types:

| Type | Copies… |
|---|---|
| `FromCompositeFieldPath` | from the XR into the resource |
| `ToCompositeFieldPath` | from the resource back into the XR (usually into `status`) |
| `CombineFromComposite` | several XR fields, joined, into the resource |
| `CombineToComposite` | several resource fields, joined, into the XR |
| `FromEnvironmentFieldPath` / `ToEnvironmentFieldPath` | from or to the *environment* (see EnvironmentConfigs below) |
| `CombineFromEnvironment` / `CombineToEnvironment` | several environment fields, joined |
| `PatchSet` | a named list of patches defined once in `patchSets` |

Transforms change the value on the way:

| Transform | Example |
|---|---|
| `map` | `dev → true`, `prod → false` |
| `string` | `Format` with `fmt: "%s-logs"`, `Convert` (ToUpper, ToLower, ToBase64…), `TrimPrefix`, `TrimSuffix`, `Regexp` |
| `convert` | change the type: `toType: int`, `string`, `bool`… |
| `math` | `Multiply`, `ClampMin`, `ClampMax` |
| `match` | pick a value with patterns, with a fallback |

Two common ones:

```yaml
patches:
- type: FromCompositeFieldPath
  fromFieldPath: metadata.name
  toFieldPath: spec.forProvider.tags[Name]
  transforms:
  - type: string
    string:
      type: Format
      fmt: "%s-bucket"
- type: CombineFromComposite
  combine:
    variables:
    - fromFieldPath: metadata.namespace
    - fromFieldPath: metadata.name
    strategy: string
    string:
      fmt: "%s/%s"
  toFieldPath: spec.forProvider.tags[owner]
```

Readiness checks (`readinessChecks` on a resource): `MatchCondition`, `NonEmpty`, `MatchString`, `MatchInteger`, `MatchTrue`, `MatchFalse` and `None` (always ready).

### The same bucket with Go templates

If you know Helm, Go templates may feel more natural. Install the function:

```yaml
apiVersion: pkg.crossplane.io/v1
kind: Function
metadata:
  name: function-go-templating
spec:
  package: xpkg.crossplane.io/crossplane-contrib/function-go-templating:v0.13.3
```

A pipeline step that makes the Bucket (the other three resources follow the same pattern):

```yaml
apiVersion: apiextensions.crossplane.io/v1
kind: Composition
metadata:
  name: appbucket-aws-templates
spec:
  compositeTypeRef:
    apiVersion: platform.example.com/v1alpha1
    kind: AppBucket
  mode: Pipeline
  pipeline:
  - step: render-templates
    functionRef:
      name: function-go-templating
    input:
      apiVersion: gotemplating.fn.crossplane.io/v1beta1
      kind: GoTemplate
      source: Inline
      inline:
        template: |
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: Bucket
          metadata:
            annotations:
              gotemplating.fn.crossplane.io/composition-resource-name: bucket
          spec:
            forProvider:
              region: {{ .observed.composite.resource.spec.region | quote }}
              forceDestroy: {{ eq .observed.composite.resource.spec.environment "dev" }}
              tags:
                team: {{ .observed.composite.resource.metadata.namespace | quote }}
                environment: {{ .observed.composite.resource.spec.environment | quote }}
  - step: automatically-detect-ready-composed-resources
    functionRef:
      name: function-auto-ready
```

- `.observed.composite.resource` is the XR.
- The `composition-resource-name` annotation gives each resource a stable name inside the Composition, so Crossplane updates it instead of making a new one.
- Pipe text values through `quote`, so a strange value can't break the YAML.

### Test a Composition on your laptop

Install the Crossplane CLI (Linux or macOS; on Windows, use WSL or the lab machine):

```bash
curl -sfL "https://cli.crossplane.io/install.sh" | sh
sudo mv crossplane /usr/local/bin
crossplane --help
```

**Render**: run the pipeline locally and print the resources it would create. You don't need a cluster, but you do need Docker, because the functions run as containers.

```bash
crossplane composition render logs-appbucket.yaml appbucket-composition.yaml functions.yaml
```

It prints the XR first, then every resource the functions made. Check the tags, the region and `forceDestroy` before anything touches AWS.

**Validate**: check YAML against the real schemas, offline. Put `provider.yaml` and `appbucket-xrd.yaml` in a folder called `extensions/`:

```bash
crossplane composition render logs-appbucket.yaml appbucket-composition.yaml functions.yaml > rendered.yaml
crossplane resource validate extensions/ rendered.yaml
```

It downloads the provider's schemas once (to `~/.crossplane/cache`) and reports any field that is misspelt, missing or the wrong type.

> **Tip:** Run `render` + `validate` in CI on every pull request that changes a Composition, the same way Terraform teams run `terraform plan`.

### EnvironmentConfigs: one recipe, different settings per environment

An **EnvironmentConfig** is a small, cluster-wide bag of settings. A function loads the right one for each XR, and patches read from it.

```yaml
apiVersion: apiextensions.crossplane.io/v1beta1
kind: EnvironmentConfig
metadata:
  name: dev
  labels:
    environment: dev
data:
  region: us-east-2
---
apiVersion: apiextensions.crossplane.io/v1beta1
kind: EnvironmentConfig
metadata:
  name: prod
  labels:
    environment: prod
data:
  region: us-east-1
```

Install `function-environment-configs` (same pattern as the other functions, package `xpkg.crossplane.io/crossplane-contrib/function-environment-configs:v0.9.3`) and add a step **before** patch-and-transform. It picks the EnvironmentConfig whose `environment` label matches the XR's `spec.environment`:

```yaml
apiVersion: apiextensions.crossplane.io/v1
kind: Composition
metadata:
  name: appbucket-aws-env
spec:
  compositeTypeRef:
    apiVersion: platform.example.com/v1alpha1
    kind: AppBucket
  mode: Pipeline
  pipeline:
  - step: load-environment
    functionRef:
      name: function-environment-configs
    input:
      apiVersion: environmentconfigs.fn.crossplane.io/v1beta1
      kind: Input
      spec:
        environmentConfigs:
        - type: Selector
          selector:
            mode: Single
            matchLabels:
            - key: environment
              type: FromCompositeFieldPath
              valueFromFieldPath: spec.environment
  - step: bucket
    functionRef:
      name: function-patch-and-transform
    input:
      apiVersion: pt.fn.crossplane.io/v1beta1
      kind: Resources
      resources:
      - name: bucket
        base:
          apiVersion: s3.aws.m.upbound.io/v1beta1
          kind: Bucket
          spec:
            forProvider:
              tags:
                managed-by: crossplane
        patches:
        - type: FromEnvironmentFieldPath
          fromFieldPath: region
          toFieldPath: spec.forProvider.region
  - step: automatically-detect-ready-composed-resources
    functionRef:
      name: function-auto-ready
```

Now dev buckets go to us-east-2 and prod buckets to us-east-1, and developers can't choose anything else.

## Debugging Crossplane

> **In simple words:** Work from the top down: is the XR OK? Which managed resource under it is not? What did AWS say? The answer is almost always in a condition message or an event.

### The commands

```bash
kubectl get providers,functions                 # all INSTALLED and HEALTHY?
kubectl get composite -A                        # every XR, in every namespace
kubectl get managed -A                          # every managed resource
crossplane resource trace appbucket logs -n team-a   # the XR and everything under it, as a tree
kubectl describe appbucket logs -n team-a       # conditions + events
kubectl get events -n team-a --sort-by=.lastTimestamp
kubectl get pods -n crossplane-system           # find the provider pod
kubectl logs -n crossplane-system <provider-pod-name>
kubectl logs -n crossplane-system deploy/crossplane   # core: packages and compositions
```

`crossplane resource trace` is the fastest: one line per resource with SYNCED, READY and the status message, so you can see which piece is stuck.

### Common problems

| Symptom | Likely cause | Fix |
|---|---|---|
| Provider `HEALTHY False` or `INSTALLED False` | Wrong package path or version, or no internet access to the registry | `kubectl describe provider provider-aws-s3`; check the package string |
| `no matches for kind "Bucket" in version "s3.aws.m.upbound.io/v1beta1"` | The provider isn't healthy yet, or that kind isn't activated (see MRDs below) | Wait for `HEALTHY True`; `kubectl get managedresourcedefinitions` |
| MR `SYNCED False`, message about credentials or ProviderConfig | No `default` ClusterProviderConfig, or wrong Secret name or key | `kubectl get clusterproviderconfigs.aws.m.upbound.io`; check `aws-secret` has key `creds` |
| MR `SYNCED False`, `ExpiredToken` | The lab's one-hour credentials ran out | Run the assume-role and Secret commands from the setup again |
| MR `SYNCED False`, `AccessDenied` | The IAM role lacks permission | Add the missing permission in IAM |
| MR `SYNCED False`, `BucketAlreadyExists` | Someone in the world already has that bucket name | Use another name or external name |
| MR `READY False`, reason `Creating`, for a long time | Still building (a database can take 10+ minutes), or waiting for the resource it points to | `kubectl describe`; check the referenced resource |
| XR `SYNCED False`, "forbidden" | Crossplane may not create that kind | Add a ClusterRole with label `rbac.crossplane.io/aggregate-to-crossplane: "true"` |
| XR creates nothing | The Composition's `compositeTypeRef` doesn't match, or a function isn't healthy | `kubectl get compositions,functions`; compare apiVersion and kind |
| XR `READY False`, but every resource looks fine | A readiness check never passes (for example a Deployment has no `Ready` condition) | Add `readinessChecks`, or check what auto-ready is waiting for |
| Delete hangs | Bucket still has files, a Usage protects it, or it's paused | Set `forceDestroy`, remove the Usage, or remove the pause annotation |

> **Warning:** Don't "fix" a stuck delete by removing finalizers. The Kubernetes object disappears, but the real cloud resource stays, and now nothing manages it. Find out why the delete is blocked instead.

### Turn on debug logs

For a provider, use a DeploymentRuntimeConfig that adds `--debug`, and set `runtimeConfigRef: {name: debug}` on the Provider:

```yaml
apiVersion: pkg.crossplane.io/v1beta1
kind: DeploymentRuntimeConfig
metadata:
  name: debug
spec:
  deploymentTemplate:
    spec:
      selector: {}
      template:
        spec:
          containers:
          - name: package-runtime
            args:
            - --debug
```

For Crossplane itself:

```bash
helm upgrade crossplane crossplane-stable/crossplane -n crossplane-system \
  --reuse-values --set args='{--debug}'
```

## Running Crossplane in production

> **In simple words:** In a real cluster, don't use AWS keys in Secrets. Give the provider pod an IAM role, limit what each team can reach, protect important resources from deletion, pin every version and keep everything in Git.

### Credentials on EKS: no keys

Two ways to give the provider pod an IAM role without any key. Both use a **DeploymentRuntimeConfig** to change the provider's service account. Set it on **every** AWS provider you install (S3, EC2, RDS…), because each runs its own pod. See the [EKS guide](#/tool/eks-cluster) and the [IAM guide](#/tool/aws-iam) for the role setup.

**EKS Pod Identity** (newer, simpler). Give the service account a fixed name, then link that name to a role:

```yaml
apiVersion: pkg.crossplane.io/v1beta1
kind: DeploymentRuntimeConfig
metadata:
  name: provider-aws-s3
spec:
  serviceAccountTemplate:
    metadata:
      name: provider-aws-s3
---
apiVersion: pkg.crossplane.io/v1
kind: Provider
metadata:
  name: provider-aws-s3
spec:
  package: xpkg.crossplane.io/crossplane-contrib/provider-aws-s3:v2.10.0
  runtimeConfigRef:
    name: provider-aws-s3
---
apiVersion: aws.m.upbound.io/v1beta1
kind: ClusterProviderConfig
metadata:
  name: default
spec:
  credentials:
    source: PodIdentity
```

```bash
aws eks create-pod-identity-association \
  --cluster-name my-cluster \
  --namespace crossplane-system \
  --service-account provider-aws-s3 \
  --role-arn arn:aws:iam::123456789012:role/crossplane-provider-aws-s3
```

The cluster needs the **EKS Pod Identity Agent** add-on, and the role's trust policy must allow `pods.eks.amazonaws.com`.

**IRSA** (older, still common). Put the role on the service account with an annotation:

```yaml
apiVersion: pkg.crossplane.io/v1beta1
kind: DeploymentRuntimeConfig
metadata:
  name: aws-irsa
spec:
  serviceAccountTemplate:
    metadata:
      annotations:
        eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/crossplane-provider-aws
---
apiVersion: aws.m.upbound.io/v1beta1
kind: ClusterProviderConfig
metadata:
  name: default
spec:
  credentials:
    source: IRSA
```

The Provider uses `runtimeConfigRef: {name: aws-irsa}`. The role's trust policy must allow the cluster's OIDC provider for the provider's service accounts in `crossplane-system`. Their names change with every provider version, so match them with a wildcard like `system:serviceaccount:crossplane-system:provider-aws-*`.

### One role per team

A namespaced **ProviderConfig** lives in a team's namespace and is only used there. With `assumeRoleChain`, the provider first uses its own identity, then assumes the team's role, so team-a's resources can only do what team-a's role allows:

```yaml
apiVersion: aws.m.upbound.io/v1beta1
kind: ProviderConfig
metadata:
  name: aws
  namespace: team-a
spec:
  credentials:
    source: PodIdentity
  assumeRoleChain:
  - roleARN: arn:aws:iam::123456789012:role/team-a-crossplane
```

In the Composition, set `providerConfigRef: {kind: ProviderConfig, name: aws}` in each base. Every team namespace has its own `aws` ProviderConfig, so the same recipe uses the right role for each team.

### Protect what matters with Usages

A **Usage** blocks deletion of a resource. Kubernetes refuses the delete and shows your reason:

```yaml
apiVersion: protection.crossplane.io/v1beta1
kind: Usage
metadata:
  name: protect-orders-bucket
  namespace: team-a
spec:
  of:
    apiVersion: s3.aws.m.upbound.io/v1beta1
    kind: Bucket
    resourceRef:
      name: orders
  reason: "Holds customer orders. Delete this Usage first if you really mean it."
```

With a `by:` section as well, a Usage also controls **deletion order**: "don't delete this cluster while this Helm release still uses it".

### Pin versions and upgrade on purpose

- Pin every package to an exact version (`provider-aws-s3:v2.10.0`), never `latest`.
- `revisionActivationPolicy: Manual` on a Provider installs a new version but waits until you switch to it.
- Every change to a Composition makes a new **CompositionRevision** (`kubectl get compositionrevisions`). XRs move to the newest one automatically. To roll out a recipe change slowly, set `spec.crossplane.compositionUpdatePolicy: Manual` on an XR and pick the revision with `spec.crossplane.compositionRevisionRef`.

### Install only the kinds you use (MRDs, alpha)

The AWS providers add hundreds of kinds, and each one costs API server memory. In v2, provider kinds arrive as **ManagedResourceDefinitions**. The Helm chart creates a default activation policy that turns all of them on (`provider.defaultActivations: ["*"]`). For a leaner cluster, install with `--set provider.defaultActivations={}` and activate only what you use:

```yaml
apiVersion: apiextensions.crossplane.io/v1alpha1
kind: ManagedResourceActivationPolicy
metadata:
  name: platform-aws
spec:
  activate:
  - buckets.s3.aws.m.upbound.io
  - bucketversionings.s3.aws.m.upbound.io
  - bucketpublicaccessblocks.s3.aws.m.upbound.io
  - bucketserversideencryptionconfigurations.s3.aws.m.upbound.io
```

This is an **alpha** feature, so check the release notes before relying on it.

### Ship your platform as a package

Bundle your XRDs and Compositions into a **Configuration** package. Installing it also installs the providers and functions it depends on. Folder `platform-storage/` holds `crossplane.yaml` plus your XRD and Composition files:

```yaml
apiVersion: meta.pkg.crossplane.io/v1
kind: Configuration
metadata:
  name: platform-storage
spec:
  crossplane:
    version: ">=v2.0.0"
  dependsOn:
  - apiVersion: pkg.crossplane.io/v1
    kind: Provider
    package: xpkg.crossplane.io/crossplane-contrib/provider-aws-s3
    version: ">=v2.10.0"
  - apiVersion: pkg.crossplane.io/v1
    kind: Function
    package: xpkg.crossplane.io/crossplane-contrib/function-patch-and-transform
    version: ">=v0.11.3"
  - apiVersion: pkg.crossplane.io/v1
    kind: Function
    package: xpkg.crossplane.io/crossplane-contrib/function-auto-ready
    version: ">=v0.7.5"
```

Build it and push it to any OCI registry (here GitHub Container Registry, after `docker login ghcr.io`):

```bash
crossplane xpkg build --package-root=platform-storage --package-file=platform-storage.xpkg
crossplane xpkg push -f platform-storage.xpkg ghcr.io/example-org/platform-storage:v0.1.0
```

Install it on any cluster:

```yaml
apiVersion: pkg.crossplane.io/v1
kind: Configuration
metadata:
  name: platform-storage
spec:
  package: ghcr.io/example-org/platform-storage:v0.1.0
```

### GitOps with Argo CD

Crossplane fits GitOps naturally: it's all YAML in Git, and Argo CD syncs it (see the [Argo CD guide](#/tool/argocd)). Two things to know:

- **Order matters.** Providers and Functions first, then ProviderConfigs (their kind only exists once the provider is up), then XRDs and Compositions, then XRs. Use `argocd.argoproj.io/sync-wave` annotations to set the order.
- Add the sync option `SkipDryRunOnMissingResource=true` (as the annotation `argocd.argoproj.io/sync-options`) to objects whose kind is created during the same sync, such as a ClusterProviderConfig.

### Watch it

`helm upgrade ... --set metrics.enabled=true` adds Prometheus scrape annotations to the Crossplane pods (port 8080), and provider pods serve metrics on port 8080 too. Scrape them with the stack from the [Prometheus and Grafana guide](#/tool/prometheus-grafana), and alert when managed resources stay `SYNCED False`.

### Operations (alpha): day-2 jobs

Crossplane v2 adds **Operations**: function pipelines that run a job instead of keeping resources in shape. There are three kinds in `ops.crossplane.io/v1alpha1`: `Operation` (run once), `CronOperation` (on a schedule) and `WatchOperation` (when a resource changes). Use them for jobs such as rotating something or checking certificates. They're alpha and off by default: turn them on with `--set args='{--enable-operations}'` and expect changes.

> **Cost:** Crossplane itself is free and open source (a CNCF project). You pay for the cluster it runs in and for the cloud resources it creates. A kind cluster on your laptop costs nothing; an S3 bucket with a few test files costs cents.

## Lab: a self-service platform

> **In simple words:** Practice time: build a small platform with two teams, the WebApp and AppBucket kinds, safe defaults and an imported bucket, then clean everything up.

1. Create a kind cluster, install Crossplane with Helm, and check both pods are Running.
2. **No cloud:** build the WebApp XRD and Composition. Add a `port` field (default 80) to the XRD and patch it into the container port and the Service's `targetPort`. Scale the Deployment by hand and watch Crossplane put it back.
3. Install `provider-aws-s3`, create the `crossplane-lab` role, store one-hour credentials in the Secret and create the `default` ClusterProviderConfig. Create one Bucket with `generateName`, delete its tags by hand, and see them come back.
4. Build the AppBucket XRD and Composition. Create namespaces `team-a` and `team-b`, one AppBucket in each, and check in AWS that each bucket is tagged with its team.
5. Add a `retentionDays` field to AppBucket and use it in a new composed resource, `BucketLifecycleConfiguration` (look up its fields in the provider's docs). Test it first with `crossplane composition render`.
6. Make a bucket by hand in the AWS console. Import it with `managementPolicies: ["Observe"]`, read `status.atProvider`, then take control with `["*"]`.
7. Add a Usage to protect team-b's bucket and try `kubectl delete`. Read the message, then remove the Usage.
8. Bundle the XRDs and Compositions as a Configuration package, push it to a registry, and install it on a fresh kind cluster.
9. Clean up in the right order: delete the XRs and managed resources, wait until `kubectl get managed -A` is empty, then `kind delete cluster --name crossplane-lab`. Finally remove the lab role: detach the `AmazonS3FullAccess` policy from it (`aws iam detach-role-policy`, same policy ARN as when you attached it), then `aws iam delete-role --role-name crossplane-lab`.

### Cheat sheet

| Task | Command |
|---|---|
| Install Crossplane | `helm install crossplane --namespace crossplane-system --create-namespace crossplane-stable/crossplane` |
| Packages healthy? | `kubectl get providers,functions,configurations` |
| All managed resources | `kubectl get managed -A` |
| All XRs | `kubectl get composite -A` |
| XRDs and Compositions | `kubectl get xrd,compositions` |
| A bucket's details | `kubectl describe buckets.s3.aws.m.upbound.io <name> -n <ns>` |
| Tree of an XR | `crossplane resource trace <kind> <name> -n <ns>` |
| Test a Composition locally | `crossplane composition render xr.yaml composition.yaml functions.yaml` |
| Check YAML against schemas | `crossplane resource validate extensions/ resources.yaml` |
| Build / push a package | `crossplane xpkg build --package-root=<dir>` / `crossplane xpkg push -f <file>.xpkg <registry>/<name>:<tag>` |
| Read-only import | `managementPolicies: ["Observe"]` + `crossplane.io/external-name` |
| Keep on delete | `managementPolicies: ["Observe", "Create", "Update", "LateInitialize"]` |
| Pause one resource | annotation `crossplane.io/paused: "true"` |
