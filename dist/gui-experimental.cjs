"use strict";Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:"Module"}});const r=require("solid-js/web"),p=require("@opencode/plugin/gui"),b=require("solid-js"),k={type:"object",properties:{status:{type:"string"},percent:{type:"number"},resetsAt:{type:"string"}},required:["status","percent","resetsAt"],additionalProperties:!1},_={id:"go-usage",methods:{usage:{input:{type:"object",properties:{force:{type:"boolean"}},additionalProperties:!1},output:{type:"object",properties:{ok:{type:"boolean"},fetchedAt:{type:"number"},meters:{type:"object",properties:{rolling:k,weekly:k,monthly:k},required:["rolling","weekly","monthly"],additionalProperties:!1},error:{type:"string"},reason:{type:"string"}},required:["ok","fetchedAt"],additionalProperties:!1}}},events:{}};var T=r.template("<span>"),q=r.template("<span> ");const N=5*6e4,A="go-usage",P=`
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) {
  width: max-content !important;
  max-width: 100% !important;
  height: auto !important;
  border-radius: 14px !important;
  transition: none !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]):hover {
  width: max-content !important;
  height: auto !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) > button {
  height: auto !important;
  min-height: 28px;
  padding: 7px 12px 7px 8px;
  gap: 10px;
  align-items: center !important;
  justify-content: flex-start !important;
  text-align: left !important;
  border-radius: 14px !important;
  transition: none !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) > button > span:not([data-slot]) {
  width: 18px !important;
  height: 18px !important;
  margin-top: 0;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) [data-slot="titlebar-update-label"] {
  display: block !important;
  opacity: 1 !important;
  transform: none !important;
  translate: none !important;
  white-space: pre !important;
  margin: 0 !important;
  line-height: 15px;
  text-align: left !important;
  font-variant-numeric: tabular-nums;
  transition: none !important;
}
`,h='[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) [data-slot="titlebar-update-label"]',I=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Ccircle cx='5' cy='5' r='1.7'/%3E%3C/svg%3E")`,j=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1' stroke-linecap='round'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Cpath d='M5 2.6V5l1.7 1'/%3E%3C/svg%3E")`;function F(t,o){return`
${h} {
  position: relative;
  padding-bottom: 28px;
  background-image: ${I}, ${j};
  background-position: left 0 bottom 18px, left 0 bottom 4px;
  background-size: 10px 10px;
  background-repeat: no-repeat;
}
${h}::before,
${h}::after {
  content: "";
  position: absolute;
  left: 14px;
  right: 0;
  height: 3px;
  border-radius: 999px;
}
${h}::before {
  bottom: 21.5px;
  background: linear-gradient(90deg, currentColor ${t}%, color-mix(in srgb, currentColor 16%, transparent) ${t}%);
}
${h}::after {
  bottom: 7.5px;
  background: linear-gradient(90deg, color-mix(in srgb, currentColor 55%, transparent) ${o}%, color-mix(in srgb, currentColor 12%, transparent) ${o}%);
}
`}function z(){if(typeof document>"u")return!1;const t=document.querySelector('[data-slot="titlebar-update"] > button[aria-label^="OpenCode Go"]');return t?!t.closest('[data-slot="vertical-tabs-footer"]'):!1}const U=p.Plugin.define({setup(t){t.add(p.Style,P);const[o,i]=b.createSignal(),[s,a]=b.createSignal(!1),[l,y]=b.createSignal(!1);t.add(p.Style,()=>{const n=o()?.meters?.monthly;if(n)return F(E(n.percent),G(n.resetsAt))});let u=!1,S=0;const f=async(n=!1)=>{if(!(u||s())){a(!0),S=Date.now();try{const e=await t.client.rpc(_).usage({force:n});u||i(e)}catch(e){u||i({ok:!1,fetchedAt:Date.now(),reason:"network",error:e instanceof Error?e.message:"Could not reach the OpenCode server."})}finally{u||a(!1)}}};f();const R=setInterval(()=>{f()},N),x=()=>{typeof document>"u"||document.visibilityState!=="visible"||Date.now()-S<3e4||f()};typeof document<"u"&&document.addEventListener("visibilitychange",x);let g;const M=()=>{g===void 0&&(g=setTimeout(()=>{g=void 0,y(z())},250))},w=typeof document>"u"?void 0:new MutationObserver(M);w&&document.body&&(w.observe(document.body,{childList:!0,subtree:!0}),M()),b.onCleanup(()=>{u=!0,clearInterval(R),typeof document<"u"&&document.removeEventListener("visibilitychange",x),w?.disconnect(),g!==void 0&&clearTimeout(g)});const v=()=>t.layout.settings(A);t.add(p.TitlebarItem,()=>{const n=o();if(!n)return{id:"usage",label:"Go …",title:"OpenCode Go usage: loading",icon:"speed-test",busy:!0};if(!n.ok||!n.meters)return{id:"usage",label:"Go !",title:`OpenCode Go usage unavailable: ${n.error??"unknown error"}`,icon:"warning",run:v};const e=n.meters,c=e.rolling.status==="rate-limited"||e.weekly.status==="rate-limited"||e.monthly.status==="rate-limited",O=[`5h - ${d(e.rolling.percent)}% - ${W(e.rolling.resetsAt)}`,`wk - ${d(e.weekly.percent)}% - ${D(e.weekly.resetsAt)}`,`mo - ${d(e.monthly.percent)}% - ${D(e.monthly.resetsAt)}`];return{id:"usage",label:l()?O.join(" | "):O.join(`
`),title:[`OpenCode Go: 5h ${e.rolling.percent}% (resets ${m(e.rolling.resetsAt)})`,`weekly ${e.weekly.percent}% (resets ${m(e.weekly.resetsAt)})`,`monthly ${e.monthly.percent}% (resets ${m(e.monthly.resetsAt)})`,l()?void 0:`bars: monthly used over ${G(e.monthly.resetsAt)}% of the cycle elapsed`,c?"rate limited":void 0,"click for details"].filter(Boolean).join(" · "),icon:c?"warning":"speed-test",run:v}});const C=n=>r.createComponent(t.ui.SettingsRow,{get id(){return n.id},get title(){return n.title},get description(){return(()=>{var e=q(),c=e.firstChild;return r.insert(e,()=>n.hint,c),r.insert(e,()=>B(n.meter),null),e})()},get children(){var e=T();return r.insert(e,(()=>{var c=r.memo(()=>!!n.meter);return()=>c()?`${Math.round(n.meter.percent)}%`:"—"})()),e}}),L=()=>{const n=o();return r.createComponent(t.ui.SettingsLayout,{title:"OpenCode Go",description:"Your usage limits from opencode.ai. Each meter is the percentage of that limit you have used.",get actions(){return r.createComponent(t.ui.Button,{variant:"neutral",size:"small",get busy(){return s()},onClick:()=>{f(!0)},children:"Refresh"})},get children(){return[r.createComponent(t.ui.SettingsSection,{title:"Limits",get children(){return[r.createComponent(C,{id:"meter-rolling",title:"5-hour window",hint:"Usage in the rolling 5-hour window.",get meter(){return n?.meters?.rolling}}),r.createComponent(C,{id:"meter-weekly",title:"Weekly",hint:"Usage in the current week.",get meter(){return n?.meters?.weekly}}),r.createComponent(C,{id:"meter-monthly",title:"Monthly",hint:"Usage in the current billing cycle.",get meter(){return n?.meters?.monthly}})]}}),r.createComponent(t.ui.SettingsSection,{title:"Status",get children(){return[r.createComponent(t.ui.SettingsRow,{title:"Last checked",get description(){return n?new Date(n.fetchedAt).toLocaleTimeString(void 0,{hour:"2-digit",minute:"2-digit",second:"2-digit"}):"Waiting for the first answer."}}),r.createComponent(t.ui.SettingsRow,{title:"Account",description:"The OpenCode Go credential stored in OpenCode. Switch accounts with /connect."}),r.memo(()=>r.memo(()=>!!(n&&!n.ok))()?r.createComponent(t.ui.SettingsRow,{title:"Problem",get description(){return n.error??"Unknown error."}}):null)]}})]}})};t.add(p.SettingsPage,{id:A,title:"OpenCode Go",entries:[{id:"meter-rolling",title:"5-hour window",description:"Go usage in the current 5-hour window",keywords:"go quota rate limit"},{id:"meter-weekly",title:"Weekly",description:"Go usage this week",keywords:"go quota rate limit"},{id:"meter-monthly",title:"Monthly",description:"Go usage this month",keywords:"go quota rate limit"}],render:()=>r.createComponent(L,{})}),t.add(p.Command,()=>({id:"open",title:"OpenCode Go usage",description:"Show your 5-hour, weekly and monthly Go limits.",keywords:"go quota limits usage subscription",group:"OpenCode Go",slash:{name:"go-usage"},run:v}))}});function B(t){return t?t.status==="rate-limited"?`Rate limited. Resets ${$(t.resetsAt)} (${m(t.resetsAt)}).`:t.percent===0?`No usage yet. Resets ${$(t.resetsAt)} (${m(t.resetsAt)}).`:`Resets ${$(t.resetsAt)} (${m(t.resetsAt)}).`:"Waiting for the first answer."}function d(t){return String(Math.round(t)).padStart(2,"0")}function E(t){return Math.min(100,Math.max(0,Math.round(t*10)/10))}function G(t){const o=Date.parse(t);if(!Number.isFinite(o))return 0;const i=new Date(o),s=i.getDate(),a=new Date(i);a.setDate(1),a.setMonth(a.getMonth()-1),a.setDate(Math.min(s,new Date(a.getFullYear(),a.getMonth()+1,0).getDate()));const l=o-a.getTime();return l>0?E((Date.now()-a.getTime())/l*100):0}function W(t){const o=Date.parse(t);if(!Number.isFinite(o))return"?";const i=Math.max(0,Math.floor((o-Date.now())/6e4));return`${d(Math.floor(i/60))}h${d(i%60)}m`}function D(t){const o=Date.parse(t);if(!Number.isFinite(o))return"?";const i=Math.max(0,Math.floor((o-Date.now())/6e4)),s=Math.round(i/1440);return s>=1?`${d(s)}dys`:`${d(Math.floor(i/60))}h`}function $(t){const o=Date.parse(t);if(!Number.isFinite(o))return"soon";const i=o-Date.now(),s=Math.abs(i),a=[["day",864e5],["hour",36e5],["minute",6e4],["second",1e3]],[l,y]=a.find(([,u])=>s>=u)??["second",1e3];return new Intl.RelativeTimeFormat(void 0,{numeric:"auto"}).format(Math.round(i/y),l)}function m(t){const o=new Date(t);return Number.isNaN(o.getTime())?"unknown":o.toLocaleString(void 0,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}exports.default=U;
