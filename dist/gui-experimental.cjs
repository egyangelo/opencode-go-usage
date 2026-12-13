"use strict";Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:"Module"}});const o=require("solid-js/web"),p=require("@opencode/plugin/gui"),y=require("solid-js"),w={type:"object",properties:{status:{type:"string"},percent:{type:"number"},resetsAt:{type:"string"}},required:["status","percent","resetsAt"],additionalProperties:!1},G={id:"go-usage",methods:{usage:{input:{type:"object",properties:{force:{type:"boolean"}},additionalProperties:!1},output:{type:"object",properties:{ok:{type:"boolean"},fetchedAt:{type:"number"},meters:{type:"object",properties:{rolling:w,weekly:w,monthly:w},required:["rolling","weekly","monthly"],additionalProperties:!1},error:{type:"string"},reason:{type:"string"}},required:["ok","fetchedAt"],additionalProperties:!1}}},events:{}};var O=o.template("<span>"),D=o.template("<span> ");const E=5*6e4,k="go-usage",R=`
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
`,g='[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) [data-slot="titlebar-update-label"]',_=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Ccircle cx='5' cy='5' r='1.7'/%3E%3C/svg%3E")`,L=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' fill='none' stroke='%238b8b93' stroke-width='1.1' stroke-linecap='round'%3E%3Ccircle cx='5' cy='5' r='4.2'/%3E%3Cpath d='M5 2.6V5l1.7 1'/%3E%3C/svg%3E")`;function N(t,r){return`
${g} {
  position: relative;
  padding-top: 28px;
  background-image: ${_}, ${L};
  background-position: 0 0, 0 14px;
  background-size: 10px 10px;
  background-repeat: no-repeat;
}
${g}::before,
${g}::after {
  content: "";
  position: absolute;
  left: 14px;
  right: 0;
  height: 3px;
  border-radius: 999px;
}
${g}::before {
  top: 3.5px;
  background: linear-gradient(90deg, currentColor ${t}%, color-mix(in srgb, currentColor 16%, transparent) ${t}%);
}
${g}::after {
  top: 17.5px;
  background: linear-gradient(90deg, color-mix(in srgb, currentColor 55%, transparent) ${r}%, color-mix(in srgb, currentColor 12%, transparent) ${r}%);
}
`}const P=p.Plugin.define({setup(t){t.add(p.Style,R);const[r,i]=y.createSignal(),[l,a]=y.createSignal(!1);t.add(p.Style,()=>{const n=r()?.meters?.monthly;if(n)return N(x(n.percent),$(n.resetsAt))});let s=!1,h=0;const d=async(n=!1)=>{if(!(s||l())){a(!0),h=Date.now();try{const e=await t.client.rpc(G).usage({force:n});s||i(e)}catch(e){s||i({ok:!1,fetchedAt:Date.now(),reason:"network",error:e instanceof Error?e.message:"Could not reach the OpenCode server."})}finally{s||a(!1)}}};d();const M=setInterval(()=>{d()},E),v=()=>{typeof document>"u"||document.visibilityState!=="visible"||Date.now()-h<3e4||d()};typeof document<"u"&&document.addEventListener("visibilitychange",v),y.onCleanup(()=>{s=!0,clearInterval(M),typeof document<"u"&&document.removeEventListener("visibilitychange",v)});const f=()=>t.layout.settings(k);t.add(p.TitlebarItem,()=>{const n=r();if(!n)return{id:"usage",label:"Go …",title:"OpenCode Go usage: loading",icon:"speed-test",busy:!0};if(!n.ok||!n.meters)return{id:"usage",label:"Go !",title:`OpenCode Go usage unavailable: ${n.error??"unknown error"}`,icon:"warning",run:f};const e=n.meters,c=e.rolling.status==="rate-limited"||e.weekly.status==="rate-limited"||e.monthly.status==="rate-limited";return{id:"usage",label:[`5h - ${u(e.rolling.percent)}% - ${I(e.rolling.resetsAt)}`,`wk - ${u(e.weekly.percent)}% - ${S(e.weekly.resetsAt)}`,`mo - ${u(e.monthly.percent)}% - ${S(e.monthly.resetsAt)}`].join(`
`),title:[`OpenCode Go: 5h ${e.rolling.percent}% (resets ${m(e.rolling.resetsAt)})`,`weekly ${e.weekly.percent}% (resets ${m(e.weekly.resetsAt)})`,`monthly ${e.monthly.percent}% (resets ${m(e.monthly.resetsAt)})`,`bars: monthly used over ${$(e.monthly.resetsAt)}% of the cycle elapsed`,c?"rate limited":void 0,"click for details"].filter(Boolean).join(" · "),icon:c?"warning":"speed-test",run:f}});const b=n=>o.createComponent(t.ui.SettingsRow,{get id(){return n.id},get title(){return n.title},get description(){return(()=>{var e=D(),c=e.firstChild;return o.insert(e,()=>n.hint,c),o.insert(e,()=>q(n.meter),null),e})()},get children(){var e=O();return o.insert(e,(()=>{var c=o.memo(()=>!!n.meter);return()=>c()?`${Math.round(n.meter.percent)}%`:"—"})()),e}}),A=()=>{const n=r();return o.createComponent(t.ui.SettingsLayout,{title:"OpenCode Go",description:"Your usage limits from opencode.ai. Each meter is the percentage of that limit you have used.",get actions(){return o.createComponent(t.ui.Button,{variant:"neutral",size:"small",get busy(){return l()},onClick:()=>{d(!0)},children:"Refresh"})},get children(){return[o.createComponent(t.ui.SettingsSection,{title:"Limits",get children(){return[o.createComponent(b,{id:"meter-rolling",title:"5-hour window",hint:"Usage in the rolling 5-hour window.",get meter(){return n?.meters?.rolling}}),o.createComponent(b,{id:"meter-weekly",title:"Weekly",hint:"Usage in the current week.",get meter(){return n?.meters?.weekly}}),o.createComponent(b,{id:"meter-monthly",title:"Monthly",hint:"Usage in the current billing cycle.",get meter(){return n?.meters?.monthly}})]}}),o.createComponent(t.ui.SettingsSection,{title:"Status",get children(){return[o.createComponent(t.ui.SettingsRow,{title:"Last checked",get description(){return n?new Date(n.fetchedAt).toLocaleTimeString(void 0,{hour:"2-digit",minute:"2-digit",second:"2-digit"}):"Waiting for the first answer."}}),o.createComponent(t.ui.SettingsRow,{title:"Account",description:"The OpenCode Go credential stored in OpenCode. Switch accounts with /connect."}),o.memo(()=>o.memo(()=>!!(n&&!n.ok))()?o.createComponent(t.ui.SettingsRow,{title:"Problem",get description(){return n.error??"Unknown error."}}):null)]}})]}})};t.add(p.SettingsPage,{id:k,title:"OpenCode Go",entries:[{id:"meter-rolling",title:"5-hour window",description:"Go usage in the current 5-hour window",keywords:"go quota rate limit"},{id:"meter-weekly",title:"Weekly",description:"Go usage this week",keywords:"go quota rate limit"},{id:"meter-monthly",title:"Monthly",description:"Go usage this month",keywords:"go quota rate limit"}],render:()=>o.createComponent(A,{})}),t.add(p.Command,()=>({id:"open",title:"OpenCode Go usage",description:"Show your 5-hour, weekly and monthly Go limits.",keywords:"go quota limits usage subscription",group:"OpenCode Go",slash:{name:"go-usage"},run:f}))}});function q(t){return t?t.status==="rate-limited"?`Rate limited. Resets ${C(t.resetsAt)} (${m(t.resetsAt)}).`:t.percent===0?`No usage yet. Resets ${C(t.resetsAt)} (${m(t.resetsAt)}).`:`Resets ${C(t.resetsAt)} (${m(t.resetsAt)}).`:"Waiting for the first answer."}function u(t){return String(Math.round(t)).padStart(2,"0")}function x(t){return Math.min(100,Math.max(0,Math.round(t*10)/10))}function $(t){const r=Date.parse(t);if(!Number.isFinite(r))return 0;const i=new Date(r),l=i.getDate(),a=new Date(i);a.setDate(1),a.setMonth(a.getMonth()-1),a.setDate(Math.min(l,new Date(a.getFullYear(),a.getMonth()+1,0).getDate()));const s=r-a.getTime();return s>0?x((Date.now()-a.getTime())/s*100):0}function I(t){const r=Date.parse(t);if(!Number.isFinite(r))return"?";const i=Math.max(0,Math.floor((r-Date.now())/6e4));return`${u(Math.floor(i/60))}h${u(i%60)}m`}function S(t){const r=Date.parse(t);if(!Number.isFinite(r))return"?";const i=Math.max(0,Math.floor((r-Date.now())/6e4)),l=Math.round(i/1440);return l>=1?`${u(l)}dys`:`${u(Math.floor(i/60))}h`}function C(t){const r=Date.parse(t);if(!Number.isFinite(r))return"soon";const i=r-Date.now(),l=Math.abs(i),a=[["day",864e5],["hour",36e5],["minute",6e4],["second",1e3]],[s,h]=a.find(([,d])=>l>=d)??["second",1e3];return new Intl.RelativeTimeFormat(void 0,{numeric:"auto"}).format(Math.round(i/h),s)}function m(t){const r=new Date(t);return Number.isNaN(r.getTime())?"unknown":r.toLocaleString(void 0,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}exports.default=P;
