"use strict";Object.defineProperties(exports,{__esModule:{value:!0},[Symbol.toStringTag]:{value:"Module"}});const r=require("solid-js/web"),p=require("@opencode/plugin/gui"),y=require("solid-js"),b={type:"object",properties:{status:{type:"string"},percent:{type:"number"},resetsAt:{type:"string"}},required:["status","percent","resetsAt"],additionalProperties:!1},A={id:"go-usage",methods:{usage:{input:{type:"object",properties:{force:{type:"boolean"}},additionalProperties:!1},output:{type:"object",properties:{ok:{type:"boolean"},fetchedAt:{type:"number"},meters:{type:"object",properties:{rolling:b,weekly:b,monthly:b},required:["rolling","weekly","monthly"],additionalProperties:!1},error:{type:"string"},reason:{type:"string"}},required:["ok","fetchedAt"],additionalProperties:!1}}},events:{}};var G=r.template("<span>"),M=r.template("<span> ");const O=5*6e4,k="go-usage",R=`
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
  align-items: flex-start !important;
  justify-content: flex-start !important;
  text-align: left !important;
  border-radius: 14px !important;
  transition: none !important;
}
[data-slot="vertical-tabs-footer"] [data-slot="titlebar-update"]:has(> button[aria-label^="OpenCode Go"]) > button > span:not([data-slot]) {
  width: 18px !important;
  height: 18px !important;
  margin-top: -1px;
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
`,D=p.Plugin.define({setup(e){e.add(p.Style,R);const[o,i]=y.createSignal(),[a,m]=y.createSignal(!1);let s=!1,g=0;const u=async(n=!1)=>{if(!(s||a())){m(!0),g=Date.now();try{const t=await e.client.rpc(A).usage({force:n});s||i(t)}catch(t){s||i({ok:!1,fetchedAt:Date.now(),reason:"network",error:t instanceof Error?t.message:"Could not reach the OpenCode server."})}finally{s||m(!1)}}};u();const $=setInterval(()=>{u()},O),v=()=>{typeof document>"u"||document.visibilityState!=="visible"||Date.now()-g<3e4||u()};typeof document<"u"&&document.addEventListener("visibilitychange",v),y.onCleanup(()=>{s=!0,clearInterval($),typeof document<"u"&&document.removeEventListener("visibilitychange",v)});const h=()=>e.layout.settings(k);e.add(p.TitlebarItem,()=>{const n=o();if(!n)return{id:"usage",label:"Go …",title:"OpenCode Go usage: loading",icon:"speed-test",busy:!0};if(!n.ok||!n.meters)return{id:"usage",label:"Go !",title:`OpenCode Go usage unavailable: ${n.error??"unknown error"}`,icon:"warning",run:h};const t=n.meters,d=t.rolling.status==="rate-limited"||t.weekly.status==="rate-limited"||t.monthly.status==="rate-limited";return{id:"usage",label:[`5h - ${l(t.rolling.percent)}% - ${P(t.rolling.resetsAt)}`,`wk - ${l(t.weekly.percent)}% - ${C(t.weekly.resetsAt)}`,`mo - ${l(t.monthly.percent)}% - ${C(t.monthly.resetsAt)}`].join(`
`),title:[`OpenCode Go: 5h ${t.rolling.percent}% (resets ${c(t.rolling.resetsAt)})`,`weekly ${t.weekly.percent}% (resets ${c(t.weekly.resetsAt)})`,`monthly ${t.monthly.percent}% (resets ${c(t.monthly.resetsAt)})`,d?"rate limited":void 0,"click for details"].filter(Boolean).join(" · "),icon:d?"warning":"speed-test",run:h}});const f=n=>r.createComponent(e.ui.SettingsRow,{get id(){return n.id},get title(){return n.title},get description(){return(()=>{var t=M(),d=t.firstChild;return r.insert(t,()=>n.hint,d),r.insert(t,()=>L(n.meter),null),t})()},get children(){var t=G();return r.insert(t,(()=>{var d=r.memo(()=>!!n.meter);return()=>d()?`${Math.round(n.meter.percent)}%`:"—"})()),t}}),S=()=>{const n=o();return r.createComponent(e.ui.SettingsLayout,{title:"OpenCode Go",description:"Your usage limits from opencode.ai. Each meter is the percentage of that limit you have used.",get actions(){return r.createComponent(e.ui.Button,{variant:"neutral",size:"small",get busy(){return a()},onClick:()=>{u(!0)},children:"Refresh"})},get children(){return[r.createComponent(e.ui.SettingsSection,{title:"Limits",get children(){return[r.createComponent(f,{id:"meter-rolling",title:"5-hour window",hint:"Usage in the rolling 5-hour window.",get meter(){return n?.meters?.rolling}}),r.createComponent(f,{id:"meter-weekly",title:"Weekly",hint:"Usage in the current week.",get meter(){return n?.meters?.weekly}}),r.createComponent(f,{id:"meter-monthly",title:"Monthly",hint:"Usage in the current billing cycle.",get meter(){return n?.meters?.monthly}})]}}),r.createComponent(e.ui.SettingsSection,{title:"Status",get children(){return[r.createComponent(e.ui.SettingsRow,{title:"Last checked",get description(){return n?new Date(n.fetchedAt).toLocaleTimeString(void 0,{hour:"2-digit",minute:"2-digit",second:"2-digit"}):"Waiting for the first answer."}}),r.createComponent(e.ui.SettingsRow,{title:"Account",description:"The OpenCode Go credential stored in OpenCode. Switch accounts with /connect."}),r.memo(()=>r.memo(()=>!!(n&&!n.ok))()?r.createComponent(e.ui.SettingsRow,{title:"Problem",get description(){return n.error??"Unknown error."}}):null)]}})]}})};e.add(p.SettingsPage,{id:k,title:"OpenCode Go",entries:[{id:"meter-rolling",title:"5-hour window",description:"Go usage in the current 5-hour window",keywords:"go quota rate limit"},{id:"meter-weekly",title:"Weekly",description:"Go usage this week",keywords:"go quota rate limit"},{id:"meter-monthly",title:"Monthly",description:"Go usage this month",keywords:"go quota rate limit"}],render:()=>r.createComponent(S,{})}),e.add(p.Command,()=>({id:"open",title:"OpenCode Go usage",description:"Show your 5-hour, weekly and monthly Go limits.",keywords:"go quota limits usage subscription",group:"OpenCode Go",slash:{name:"go-usage"},run:h}))}});function L(e){return e?e.status==="rate-limited"?`Rate limited. Resets ${w(e.resetsAt)} (${c(e.resetsAt)}).`:e.percent===0?`No usage yet. Resets ${w(e.resetsAt)} (${c(e.resetsAt)}).`:`Resets ${w(e.resetsAt)} (${c(e.resetsAt)}).`:"Waiting for the first answer."}function l(e){return String(Math.round(e)).padStart(2,"0")}function P(e){const o=Date.parse(e);if(!Number.isFinite(o))return"?";const i=Math.max(0,Math.floor((o-Date.now())/6e4));return`${l(Math.floor(i/60))}h${l(i%60)}m`}function C(e){const o=Date.parse(e);if(!Number.isFinite(o))return"?";const i=Math.max(0,Math.floor((o-Date.now())/6e4)),a=Math.round(i/1440);return a>=1?`${l(a)}dys`:`${l(Math.floor(i/60))}h`}function w(e){const o=Date.parse(e);if(!Number.isFinite(o))return"soon";const i=o-Date.now(),a=Math.abs(i),m=[["day",864e5],["hour",36e5],["minute",6e4],["second",1e3]],[s,g]=m.find(([,u])=>a>=u)??["second",1e3];return new Intl.RelativeTimeFormat(void 0,{numeric:"auto"}).format(Math.round(i/g),s)}function c(e){const o=new Date(e);return Number.isNaN(o.getTime())?"unknown":o.toLocaleString(void 0,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}exports.default=D;
