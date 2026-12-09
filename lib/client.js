window.__ModuleLoader__.load({ id: "dsh-pad", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";var st=Object.defineProperty;var Br=Object.getOwnPropertyDescriptor;var Wr=Object.getOwnPropertyNames;var $r=Object.prototype.hasOwnProperty;var o=(e,t)=>st(e,"name",{value:t,configurable:!0});var Ur=(e,t)=>{for(var n in t)st(e,n,{get:t[n],enumerable:!0})},jr=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let a of Wr(t))!$r.call(e,a)&&a!==n&&st(e,a,{get:()=>t[a],enumerable:!(r=Br(t,a))||r.enumerable});return e};var Kr=e=>jr(st({},"__esModule",{value:!0}),e);var Da={};Ur(Da,{apply:()=>Aa,inject:()=>La});module.exports=Kr(Da);var ve=require("react");var Fe=[],Be={attach(e){return Fe.push(e),()=>{let t=Fe.lastIndexOf(e);t>=0&&Fe.splice(t,1)}},fill(e,t){let n=Fe[Fe.length-1];if(n!==void 0)return n.setDraft(e),t?(n.submit(),"sent"):(ct(lt()),"filled");let r=lt();return r===void 0?"unavailable":(ct(r),document.execCommand("selectAll",!1),document.execCommand("insertText",!1,e),"filled")},insert(e){let t=Fe[Fe.length-1];if(t!==void 0){try{let i=t.captureInsertion();if(!t.insertText(e,i))return"unavailable"}catch{return"unavailable"}return ct(lt()),"filled"}let n=lt();if(n===void 0)return"unavailable";let r=window.getSelection(),a=r!==null&&r.rangeCount>0&&n.contains(r.getRangeAt(0).commonAncestorContainer)?r.getRangeAt(0).cloneRange():void 0;return n.focus(),r!==null&&a!==void 0?(r.removeAllRanges(),r.addRange(a)):ct(n),document.execCommand("insertText",!1,e),"filled"}};function lt(){let e=o(t=>t.closest(".dshpad-root")===null&&t.getClientRects().length>0,"visible");return[...document.querySelectorAll('[data-composer-input][contenteditable="true"]')].find(e)??[...document.querySelectorAll('[contenteditable="true"]')].find(e)}o(lt,"findEditor");function ct(e){if(e===void 0)return;e.focus();let t=window.getSelection();t!==null&&(t.selectAllChildren(e),t.collapseToEnd())}o(ct,"focusEditor");var y=require("react");var We={panels:"/api/dsh-pad.panels",stream:"/api/dsh-pad.stream",action:"/api/dsh-pad.action",models:"/api/dsh-pad.models",run:"/api/dsh-pad.run",update:"/api/dsh-pad.update"};function Vr(e){return typeof e=="object"&&e!==null}o(Vr,"isRecord");function Qe(e){return typeof e!="number"||!Number.isFinite(e)||e<=0?1:Math.min(20,Math.max(.05,e))}o(Qe,"clampWeight");function Se(e){return{kind:"leaf",id:e}}o(Se,"leaf");function It(e,t,n){let r=[],a=[];for(let i=0;i<t.length;i+=1){let d=t[i];d!==void 0&&(r.push(d),a.push(Qe(n?.[i])))}return r.length===0?null:r.length===1?r[0]:{kind:"split",dir:e,children:r,weights:a}}o(It,"makeSplit");function pt(e,t){return e===null?!1:e.kind==="leaf"?e.id===t:e.children.some(n=>pt(n,t))}o(pt,"hasLeaf");function Pn(e){return Ot(e,void 0,new Set,0)}o(Pn,"parseTree");function Ot(e,t,n,r){if(!Vr(e)||r>8)return null;let a=typeof e.id=="string"&&e.kind!=="split";if(e.kind==="leaf"||a){let u=e.id;return typeof u!="string"||u===""||n.has(u)||t!==void 0&&!t.has(u)?null:(n.add(u),Se(u))}if(e.kind!=="split"||!Array.isArray(e.children))return null;let i=e.dir==="col"?"col":"row",d=[],l=[],h=i==="row"?3:Number.POSITIVE_INFINITY;for(let u=0;u<e.children.length&&d.length<h;u+=1){let S=Ot(e.children[u],t,n,r+1);S!==null&&(d.push(S),l.push(Qe(Array.isArray(e.weights)?e.weights[u]:void 0)))}return d.length===0?null:d.length===1?d[0]:{kind:"split",dir:i,children:d,weights:l}}o(Ot,"readNode");function Ke(e,t){let n=[...new Set(t.filter(d=>d!==""))];if(n.length===0)return null;let r=new Set(n),a=new Set,i=Ot(e,r,a,0);for(let d of n)a.has(d)||(a.add(d),i=Mn(i,Se(d)));return i}o(Ke,"normalizeTree");function En(e){let t=new Set,n=[];for(let r of e){let a=[],i=[];r.ids.forEach((d,l)=>{d===""||t.has(d)||(t.add(d),a.push(d),i.push(Qe(r.weights[l])))});for(let d=0;d<a.length;d+=3){let l=a.slice(d,d+3),h=i.slice(d,d+3),u=It("row",l.map(Se),h);u!==null&&n.push(u)}}return It("col",n)}o(En,"legacyRowsToTree");function Mn(e,t){return e===null?t:e.kind==="split"&&e.dir==="col"?{kind:"split",dir:"col",children:[...e.children,t],weights:[...e.weights,1]}:{kind:"split",dir:"col",children:[e,t],weights:[1,1]}}o(Mn,"appendRoot");function Ft(e,t){if(e.kind==="leaf")return e.id===t?null:e;let n=[],r=[];return e.children.forEach((a,i)=>{let d=Ft(a,t);d!==null&&(n.push(d),r.push(e.weights[i]??1))}),n.length===0?null:n.length===1?n[0]:{kind:"split",dir:e.dir,children:n,weights:r}}o(Ft,"removeLeaf");function _t(e,t,n){return e.kind==="leaf"?e.id===t?Se(n):e.id===n?Se(t):e:{kind:"split",dir:e.dir,children:e.children.map(r=>_t(r,t,n)),weights:e.weights}}o(_t,"swapLeaves");function Sn(e,t,n=null,r=0,a=-1){if(e.kind==="leaf")return e.id===t?{depth:r,parent:n,index:a}:null;for(let i=0;i<e.children.length;i+=1){let d=e.children[i],l=Sn(d,t,e,r+1,i);if(l!==null)return l}return null}o(Sn,"locate");function Nn(e,t,n,r){if(t===n||!pt(e,t)||!pt(e,n))return e;if(r==="center")return _t(e,t,n);let a=r==="left"||r==="right"?"row":"col",i=r==="left"||r==="top",d=Ft(e,t);if(d===null)return e;let l=Sn(d,n);if(l===null||l.depth>=8)return _t(e,t,n);let h=Se(t),u=l.parent;if(u!==null&&u.dir===a&&(a==="col"||u.children.length<3)&&u!==null){let m=[...u.children],X=[...u.weights],T=i?l.index:l.index+1;return m.splice(T,0,h),X.splice(T,0,1),Tn(d,u,{kind:"split",dir:u.dir,children:m,weights:X})}let F=It(a,i?[h,Se(n)]:[Se(n),h]);return F===null?e:Rn(d,n,F)}o(Nn,"dropOnLeaf");function Rn(e,t,n){if(e.kind==="leaf")return e.id===t?n:e;let r=!1,a=e.children.map(i=>{let d=Rn(i,t,n);return d!==i&&(r=!0),d});return r?{kind:"split",dir:e.dir,children:a,weights:e.weights}:e}o(Rn,"replaceLeaf");function Ln(e,t){if(!pt(e,t))return e;let n=Ft(e,t);return n===null?Se(t):Mn(n,Se(t))}o(Ln,"moveToRoot");function Tn(e,t,n){if(e===t)return n;if(e.kind==="leaf")return e;let r=!1,a=e.children.map(i=>{let d=Tn(i,t,n);return d!==i&&(r=!0),d});return r?{kind:"split",dir:e.dir,children:a,weights:e.weights}:e}o(Tn,"replaceNode");function An(e,t){let n=e;for(let r of t){if(n.kind!=="split")return null;let a=n.children[r];if(a===void 0)return null;n=a}return n}o(An,"nodeAtPath");function Bt(e,t,n){if(t.length===0)return e.kind!=="split"?e:{kind:"split",dir:e.dir,children:e.children,weights:Xr(e.children.length,n)};if(e.kind!=="split")return e;let[r,...a]=t;return r===void 0||e.children[r]===void 0?e:{kind:"split",dir:e.dir,children:e.children.map((i,d)=>d===r?Bt(i,a,n):i),weights:e.weights}}o(Bt,"withWeightsAtPath");function Xr(e,t){return Array.from({length:e},(n,r)=>Qe(t[r]))}o(Xr,"applyWeights");function Wt(e,t,n,r=.3){if(e.width<=0||e.height<=0)return"center";let a=Math.min(1,Math.max(0,(t-e.left)/e.width)),i=Math.min(1,Math.max(0,(n-e.top)/e.height)),d=[["left",a],["right",1-a],["top",i],["bottom",1-i]];d.sort((h,u)=>h[1]-u[1]);let l=d[0];return l[1]<=r?l[0]:"center"}o(Wt,"dropZoneFor");function $t(e){let t=e.children.map((r,a)=>Qe(e.weights[a])),n=t.reduce((r,a)=>r+a,0)||1;return t.map(r=>r/n*t.length)}o($t,"normalizedWeights");function Cn(e,t){return $t(e).flatMap((n,r)=>[...r>0?[`${t}px`]:[],`minmax(0, ${n}fr)`]).join(" ")}o(Cn,"rowTemplate");var Ve="dsh-pad:state:";var Gr=new Set(["__proto__","constructor","prototype"]);function ut(e){return!Gr.has(e)}o(ut,"isSafeStateKey");function Dn(e){if(e===null)return{};let t;try{t=JSON.parse(e)}catch{return{}}if(t===null||typeof t!="object"||Array.isArray(t))return{};let n={};for(let[r,a]of Object.entries(t))ut(r)&&(n[r]=a);return n}o(Dn,"parsePanelState");function Hn(e){try{let t=JSON.stringify(e);return typeof t=="string"&&t.length<=65536?t:void 0}catch{return}}o(Hn,"encodePanelState");var Yr=120;function zn(e){if(typeof e!="object"||e===null)return!1;let{sources:t,agent:n}=e;return typeof t!="object"||t===null||Array.isArray(t)||!Object.values(t).every(r=>typeof r=="object"&&r!==null&&typeof r.ok=="boolean"&&typeof r.at=="string")?!1:n===null||typeof n=="object"&&n!==null&&typeof n.at=="string"}o(zn,"isPanelData");var _n="dsh-pad:layout",Jr=352,jt=288,Kt=980,Zr=120,qr=900,be=180,Qr=2e3,I=28,C=1,On=31-I/2;function Vt(){return typeof window>"u"?{width:1440,height:900}:{width:window.innerWidth,height:window.innerHeight}}o(Vt,"viewportSize");function et(e,t){let n=e!==void 0&&t!==void 0?{width:e,height:t}:Vt();return{x:Math.max(C,Math.round(n.width-I-On)),y:Math.max(C,Math.round(n.height*.42-I/2))}}o(et,"defaultBall");var In={expanded:!1,width:Jr,tree:null,ball:null,dock:null,heights:{}};function Xe(e){return e.slice(1)}o(Xe,"routeUrl");function ea(e){let t={};if(typeof e!="object"||e===null)return t;for(let[n,r]of Object.entries(e))typeof r=="number"&&Number.isFinite(r)&&(t[n]=ft(r));return t}o(ea,"readHeights");function ft(e){return Math.round(Math.min(qr,Math.max(Zr,e)))}o(ft,"clampPanelHeight");function mt(e,t){return e.sources.some(n=>!Object.hasOwn(t.sources,n.id)||t.sources[n.id]===void 0)}o(mt,"awaitingFirstData");function ta(e){return JSON.stringify(e.kind==="command"?["command",e.id,e.command,e.parse,e.intervalSec,e.timeoutMs??null]:["http",e.id,e.method??"GET",e.url,Object.entries(e.headers??{}).sort(),e.body??null,e.parse,e.intervalSec,e.timeoutMs??null])}o(ta,"sourceKey");function Fn(e,t=-1/0){let n=new Map;for(let r of e){let a=typeof r?.at=="string"?Date.parse(r.at):NaN;!Number.isFinite(a)||a<t||n.set(a,{value:r.value,at:r.at})}return[...n].sort(([r],[a])=>r-a).slice(-Yr).map(([,r])=>r)}o(Fn,"mergeHistory");function na(e,t){if(!(t.history===void 0||t.history===null))for(let{id:n}of t.definition.sources){let r=t.history[n];if(!Array.isArray(r)||r.length===0)continue;let a=e.get(t.id),i=a?.get(n)??[],d=Fn([...r,...i],i.length>0?Date.parse(i[0].at):-1/0);d.length!==0&&(a===void 0&&(a=new Map,e.set(t.id,a)),a.set(n,d))}}o(na,"seedPanelHistory");function Bn(e){if(typeof e!="object"||e===null)return null;let t=e,n=t.x,r=t.y;return typeof n!="number"||!Number.isFinite(n)||typeof r!="number"||!Number.isFinite(r)?null:{x:n,y:r}}o(Bn,"readPoint");function ra(e,t,n){let{width:r,height:a}=Vt(),i=r>0&&a>0,d=Bn(e);if(d!==null)return d.x===C&&d.y===C&&n===void 0?i?et(r,a):null:i?{x:Math.round(Math.min(Math.max(C,d.x),Math.max(C,r-I-C))),y:Math.round(Math.min(Math.max(C,d.y),Math.max(C,a-I-C)))}:d;let l=t.capsuleY;if(typeof l=="number"&&Number.isFinite(l)&&i){let h=Math.min(.94,Math.max(.06,l));return{x:r-I-On,y:Math.round(a*h-I/2)}}return i?et(r,a):null}o(ra,"readBall");function aa(e){if(!(typeof e!="number"||!Number.isFinite(e)))return Math.round(Math.min(Qr,Math.max(be,e)))}o(aa,"normalizeDockHeight");function oa(e){if(!Array.isArray(e))return[];let t=[];for(let n of e){if(typeof n!="object"||n===null)continue;let r=n,a=r.ids,i=r.weights;if(!Array.isArray(a)||!Array.isArray(i))continue;let d=a.filter(h=>typeof h=="string"&&h.length>0);if(d.length===0)continue;let l=d.map((h,u)=>{let S=i[u];return typeof S=="number"&&Number.isFinite(S)&&S>0?Math.min(20,S):1});t.push({ids:d,weights:l})}return t}o(oa,"readRows");function Ut(e){let{width:t,height:n}=Vt();if(typeof e!="object"||e===null)return{...In,ball:t>0&&n>0?et(t,n):null};let r=e,a=oa(r.rows),i=Pn(r.tree)??(a.length>0?En(a):null),d=aa(r.dockHeight),l=typeof r.width=="number"&&Number.isFinite(r.width)?Math.min(Kt,Math.max(jt,r.width)):In.width,h=r.ballEdge,u=h===null||h==="left"||h==="right"||h==="top"||h==="bottom"?h:void 0;return{expanded:r.expanded===!0,width:l,tree:i,ball:ra(r.ball,r,h),...u===void 0?{}:{ballEdge:u},dock:Bn(r.dock),heights:ea(r.heights),...d===void 0?{}:{dockHeight:d}}}o(Ut,"normalizeDockLayout");function ia(){try{return Ut(JSON.parse(localStorage.getItem(_n)??"null"))}catch{return Ut(null)}}o(ia,"readLayout");var ht=class{static{o(this,"PadClient")}snapshot={panels:[],connected:!1,loaded:!1,layout:ia(),fresh:void 0,embeddedMode:!1};listeners=new Set;history=new Map;sourceKeys=new Map;focusedPanels=new Map;embeddedPanels=new Map;source;watchKey="";known;freshTimer;reconnectTimer;modelCatalog;started=!1;watchReconnectQueued=!1;onVisibilityChange=o(()=>{this.reconnect()},"onVisibilityChange");subscribe=o(t=>(this.listeners.add(t),()=>this.listeners.delete(t)),"subscribe");getSnapshot=o(()=>this.snapshot,"getSnapshot");start(){this.started||(this.started=!0,typeof document<"u"&&document.addEventListener?.("visibilitychange",this.onVisibilityChange),this.reconnect())}stop(){this.started=!1,typeof document<"u"&&document.removeEventListener?.("visibilitychange",this.onVisibilityChange);let t=this.source;this.source=void 0,t?.close(),this.watchKey="",clearTimeout(this.freshTimer),clearTimeout(this.reconnectTimer),this.reconnectTimer=void 0}historyOf(t,n){return this.history.get(t)?.get(n)??[]}historiesOf(t){return Object.fromEntries(this.history.get(t)??[])}setLayout(t){this.persistLayout(t),this.reconnect()}setTree(t){let n=Ke(t,this.snapshot.panels.map(r=>r.id));return this.setLayout({tree:n}),this.snapshot.layout.tree}setEmbeddedMode(t){this.snapshot.embeddedMode!==t&&(this.update({embeddedMode:t}),this.scheduleWatchReconnect())}watchPanel(t,n="dock"){let r=n==="embedded"?this.embeddedPanels:this.focusedPanels;r.set(t,(r.get(t)??0)+1),this.scheduleWatchReconnect();let a=!1;return()=>{if(a)return;a=!0;let i=(r.get(t)??1)-1;i>0?r.set(t,i):r.delete(t),this.scheduleWatchReconnect()}}scheduleWatchReconnect(){!this.started||this.watchReconnectQueued||(this.watchReconnectQueued=!0,queueMicrotask(()=>{this.watchReconnectQueued=!1,this.started&&this.reconnect()}))}setPanelHeight(t,n){let r={...this.snapshot.layout.heights};n===void 0?delete r[t]:r[t]=ft(n),this.persistLayout({heights:r})}setDockHeight(t){this.persistLayout({dockHeight:t})}panelHeight(t){return this.snapshot.layout.heights[t]}persistLayout(t){let n=Ut({...this.snapshot.layout,...t});try{localStorage.setItem(_n,JSON.stringify(n))}catch{}this.update({layout:n})}async act(t){try{let n=await fetch(Xe(We.action),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(t),credentials:"same-origin"}),r=await n.json().catch(()=>({}));return n.ok?{ok:!0}:{ok:!1,error:r.error??`HTTP ${n.status}`}}catch(n){return{ok:!1,error:n instanceof Error?n.message:String(n)}}}async models(t=!1){if(!t&&this.modelCatalog!==void 0)return this.modelCatalog;let n=await fetch(Xe(We.models),{credentials:"same-origin"});if(!n.ok)throw new Error(`HTTP ${n.status}`);return this.modelCatalog=await n.json(),this.modelCatalog}async run(t,n,r,a){try{let i=await fetch(Xe(We.run),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({panelId:t,prompt:n,...r===void 0?{}:{system:r}}),credentials:"same-origin",...a===void 0?{}:{signal:a}}),d=await i.json().catch(()=>({}));return!i.ok&&typeof d.error!="string"?{ok:!1,error:`HTTP ${i.status}`}:{ok:d.ok===!0,...typeof d.text=="string"?{text:d.text}:{},...typeof d.error=="string"?{error:d.error}:{}}}catch(i){return{ok:!1,error:i instanceof Error?i.message:String(i)}}}async checkUpdate(t=!1){let n=await fetch(`${Xe(We.update)}${t?"?force=1":""}`,{credentials:"same-origin"});if(!n.ok)throw new Error(`HTTP ${n.status}`);return await n.json()}async applyUpdate(){try{let t=await fetch(Xe(We.update),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"apply"}),credentials:"same-origin"}),n=await t.json().catch(()=>({}));return{ok:t.ok&&n.ok===!0,...typeof n.error=="string"?{error:n.error}:{},...n.update===void 0?{}:{update:n.update}}}catch(t){return{ok:!1,error:t instanceof Error?t.message:String(t)}}}watchIds(){return typeof document<"u"&&document.visibilityState==="hidden"?[]:this.snapshot.panels.filter(t=>this.embeddedPanels.has(t.id)||!this.snapshot.embeddedMode&&this.snapshot.layout.expanded&&(!t.collapsed||this.focusedPanels.has(t.id))).map(t=>t.id)}reconnect(){if(!this.started)return;let n=this.watchIds().join(",");if(this.source!==void 0&&n===this.watchKey)return;clearTimeout(this.reconnectTimer),this.reconnectTimer=void 0,this.watchKey=n;let r=this.source;this.source=void 0,r?.close();let a=`${Xe(We.stream)}?watch=${encodeURIComponent(n)}`,i;try{i=new EventSource(a,{withCredentials:!0})}catch(d){this.update({connected:!1,connectionError:d instanceof Error?d.message:String(d)}),this.scheduleReconnect();return}this.source=i,i.onopen=()=>{this.source===i&&this.update({connected:!0,connectionError:void 0})},i.onerror=()=>{this.source===i&&(i.readyState===2&&(this.source=void 0,i.close(),this.scheduleReconnect()),this.update({connected:!1}))},i.onmessage=d=>{if(this.source===i)try{this.receive(JSON.parse(d.data))}catch{}}}scheduleReconnect(){!this.started||this.reconnectTimer!==void 0||(this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=void 0,this.reconnect()},3e3))}receive(t){if(t.type==="panels"){if(!t.panels.every(i=>zn(i.data)))return;for(let i of t.panels){let d=new Map(i.definition.sources.map(u=>[u.id,ta(u)])),l=this.sourceKeys.get(i.id),h=this.history.get(i.id);if(h!==void 0)for(let u of h.keys())(!d.has(u)||l?.get(u)!==d.get(u))&&h.delete(u);this.sourceKeys.set(i.id,d),na(this.history,i),this.record(i.id,i.data)}let n=new Set(t.panels.map(i=>i.id));for(let i of this.history.keys())n.has(i)||this.history.delete(i);for(let i of this.sourceKeys.keys())n.has(i)||this.sourceKeys.delete(i);if(this.pruneOrphanState(n),Object.keys(this.snapshot.layout.heights).filter(i=>!n.has(i)).length>0){let i={};for(let[d,l]of Object.entries(this.snapshot.layout.heights))n.has(d)&&(i[d]=l);this.persistLayout({heights:i})}let a=this.known===void 0?void 0:t.panels.find(i=>!this.known.has(i.id));this.known=n,this.update({panels:t.panels,loaded:!0,connected:!0,connectionError:void 0}),a!==void 0&&this.announce(a.id),this.reconnect();return}t.type!=="data"||!zn(t.data)||(this.record(t.panelId,t.data),this.update({panels:this.snapshot.panels.map(n=>n.id===t.panelId?{...n,data:t.data}:n)}))}announce(t){clearTimeout(this.freshTimer),!this.snapshot.embeddedMode&&!this.snapshot.layout.expanded&&this.setLayout({expanded:!0}),this.update({fresh:t}),this.freshTimer=setTimeout(()=>this.update({fresh:void 0}),2400)}record(t,n){let r=this.sourceKeys.get(t);if(r===void 0)return;let a=this.history.get(t);a===void 0&&(a=new Map,this.history.set(t,a));for(let[i,d]of Object.entries(n.sources)){if(!r.has(i)||!d.ok||d.value===void 0)continue;let l=a.get(i)??[],h=Fn([...l,{value:d.value,at:d.at}],l.length>0?Date.parse(l[0].at):-1/0);h.length>0&&a.set(i,h)}}pruneOrphanState(t){try{if(typeof localStorage>"u"||typeof localStorage.key!="function"||typeof localStorage.removeItem!="function")return;let n=[];for(let r=0;r<localStorage.length;r++){let a=localStorage.key(r);a!==null&&a.startsWith(Ve)&&!t.has(a.slice(Ve.length))&&n.push(a)}for(let r of n)localStorage.removeItem(r)}catch{}}update(t){this.snapshot={...this.snapshot,...t};for(let n of this.listeners)n()}};var gt="dshd-shell-controls";function Xt(){let e={width:window.innerWidth,height:window.innerHeight};if(typeof document>"u"||typeof document.getElementById!="function"||typeof getComputedStyle!="function")return e;let t=document.getElementById(gt);if(t!==null){let i=t.getBoundingClientRect();return i.width<=0||i.height<=0||getComputedStyle(t).visibility==="hidden"?e:{...e,controls:{left:i.left,top:i.top,right:i.right,bottom:i.bottom}}}if(document.documentElement.dataset.platform==="darwin")return e;let n=getComputedStyle(document.documentElement),r=Number.parseFloat(n.getPropertyValue("--dshd-wco-controls")),a=Number.parseFloat(n.getPropertyValue("--dshd-wco-caption"));return r>0&&a>0?{...e,controls:{left:e.width-r,top:0,right:e.width,bottom:a}}:e}o(Xt,"readViewport");function Wn(e){let t=null,n=new MutationObserver(e),r=new ResizeObserver(e),a=o(()=>{let d=document.getElementById(gt);d!==t&&(t=d,n.disconnect(),r.disconnect(),n.observe(document.documentElement,{attributes:!0,attributeFilter:["style","class","data-platform"]}),t!==null&&(n.observe(t,{attributes:!0,attributeFilter:["style","class","hidden"]}),r.observe(t)),e())},"attach");n.observe(document.documentElement,{attributes:!0,attributeFilter:["style","class","data-platform"]});let i=new MutationObserver(d=>{d.some(l=>[...l.addedNodes,...l.removedNodes].some(h=>h instanceof Element&&(h.id===gt||h.querySelector(`#${gt}`)!==null)))&&a()});return i.observe(document.documentElement,{childList:!0,subtree:!0}),window.addEventListener("resize",e),a(),e(),()=>{n.disconnect(),r.disconnect(),i.disconnect(),window.removeEventListener("resize",e)}}o(Wn,"watchViewport");function da(e,t,n,r){return r!==void 0&&e.x<r.right+8&&e.x+t>r.left-8&&e.y<r.bottom+8&&e.y+n>r.top-8}o(da,"overlapsWindowControls");function Gt(e,t,n,r){let a=n.controls;return a!==void 0&&e<a.right+8&&e+t>a.left-8?Math.max(r,Math.ceil(a.bottom+8)):r}o(Gt,"dockSafeTop");function Yt(e,t,n,r,a){let i=n.controls;if(i===void 0||!da(e,t,t,i))return e;let d=Math.floor(i.left-8-t),l=Math.ceil(i.bottom+8),h=d>=r,u=l+t<=n.height-r;return h&&(a==="horizontal"||!u||a!=="vertical"&&e.x-d<l-e.y)?{x:d,y:e.y}:u?{x:e.x,y:l}:e}o(Yt,"avoidWindowControls");var sa=26;function tt(e,t,n,r){let a={x:Math.round(Math.max(C,Math.min(e.x,Math.max(C,t-I-C)))),y:Math.round(Math.max(C,Math.min(e.y,Math.max(C,n-I-C))))};return Yt(a,I,{width:t,height:n,controls:r},C)}o(tt,"clampBall");function yt(e,t,n,r){let a=tt(e,t,n,r),i=[["left",a.x-C],["right",Math.max(0,t-I-C-a.x)],["top",a.y-C],["bottom",Math.max(0,n-I-C-a.y)]],d=null,l=sa;for(let[h,u]of i)u<l&&(d=h,l=u);return d}o(yt,"nearestBallEdge");function Jt(e,t,n,r,a){let i=tt(e,n,r);return t==="left"&&(i={...i,x:C}),t==="right"&&(i={...i,x:Math.max(C,n-I-C)}),t==="top"&&(i={...i,y:C}),t==="bottom"&&(i={...i,y:Math.max(C,r-I-C)}),Yt(i,I,{width:n,height:r,controls:a},C,t==="top"||t==="bottom"?"horizontal":t==="left"||t==="right"?"vertical":void 0)}o(Jt,"positionAtBallEdge");var Z=require("react");var H=require("react");function $n(e){return e<=0?"initial":"navigated"}o($n,"classifyFrameLoad");function Un(e){return e<3}o(Un,"shouldRecoverFrame");var bt=class{static{o(this,"HistorySync")}sent=new Map;reset(t){this.sent.clear();for(let[n,r]of Object.entries(t))this.sent.set(n,new Map(r.map(a=>[a.at,a])))}delta(t){let n={};for(let r of this.sent.keys())r in t||this.sent.delete(r);for(let[r,a]of Object.entries(t)){let i=this.sent.get(r),d=a.filter(l=>{let h=i?.get(l.at);return h===void 0||h!==l&&JSON.stringify(h.value)!==JSON.stringify(l.value)});d.length>0&&(n[r]=d),this.sent.set(r,new Map(a.map(l=>[l.at,l])))}return n}};var jn=String.raw`
(function () {
  'use strict';
  var root = document.documentElement;
  var token = root.getAttribute('data-token');
  if (typeof root.removeAttribute === 'function') root.removeAttribute('data-token');
  var parentWin = window.parent;
  var init = JSON.parse(document.getElementById('pad-init').textContent || '{}');
  var current = init.data || null;
  var histories = init.histories || {};
  var stateStore = init.state || {};
  var lang = init.lang || 'zh';
  var listeners = [];
  var pendingRuns = {};
  var runSeq = 0;

  function post(msg) { msg.token = token; parentWin.postMessage(msg, '*'); }
  function report(err) {
    var text = err && err.stack ? String(err.stack) : String(err && err.message || err);
    post({ kind: 'error', message: text.slice(0, 2000) });
  }
  function emit() {
    var list = listeners.slice();
    // With no listener there is nothing to render: stay quiet rather than
    // reporting success for a script that never got as far as subscribing.
    if (list.length === 0) return;
    var failed = null;
    list.forEach(function (fn) {
      try { fn(current); } catch (e) { if (failed === null) failed = e; }
    });
    // Report the outcome of this render, not just failures: an error raised for
    // an earlier data set must not outlive the render that replaced it.
    if (failed === null) post({ kind: 'ok' });
    else report(failed);
  }

  window.addEventListener('error', function (e) { report(e.error || e.message); });
  window.addEventListener('unhandledrejection', function (e) { report(e.reason); });
  window.addEventListener('message', function (e) {
    if (e.source !== parentWin) return;
    var m = e.data || {};
    if (m.token !== token) return;
    if (m.kind === 'data') {
      current = m.data;
      if (m.histories) histories = m.histories;
      if (m.historyDelta) Object.keys(m.historyDelta).forEach(function (id) {
        var points = Array.isArray(histories[id]) ? histories[id] : [];
        m.historyDelta[id].forEach(function (point) {
          var index = points.findIndex(function (old) { return old.at === point.at; });
          if (index >= 0) points[index] = point;
          else points.push(point);
        });
        points.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
        if (points.length > 120) points.splice(0, points.length - 120);
        histories[id] = points;
      });
      emit();
    }
    else if (m.kind === 'theme') {
      document.getElementById('pad-theme').textContent = m.css;
      root.setAttribute('data-mode', m.mode);
    }
    else if (m.kind === 'height') {
      // A panel the user sized must scroll its own overflow; auto panels fit it.
      root.setAttribute('data-height', m.auto ? 'auto' : 'fixed');
      watchSize();
    }
    else if (m.kind === 'run-result') {
      var runCb = pendingRuns[m.id];
      if (runCb) runCb({ ok: m.ok === true, text: m.text, error: m.error });
    }
  });

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    e.preventDefault();
    post({ kind: 'open', url: a.href });
  });
  window.addEventListener('keydown', function (e) {
    if (e && e.key === 'Escape' && !e.defaultPrevented) {
      post({ kind: 'escape' });
    }
  });

  var lastHeight = -1;
  var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
  var watchingSize = false;
  function measure() {
    if (root.getAttribute('data-height') !== 'auto') return;
    // Measure the content, not the viewport: this frame's own height is set by
    // the parent, and root.scrollHeight can never shrink below it again.
    var body = document.body;
    var h = Math.ceil(body ? body.scrollHeight : root.scrollHeight);
    if (h !== lastHeight) { lastHeight = h; post({ kind: 'resize', height: h }); }
  }
  function watchSize() {
    var auto = root.getAttribute('data-height') === 'auto';
    if (ro && auto !== watchingSize) {
      ro.disconnect();
      watchingSize = auto;
      if (auto) {
        ro.observe(root);
        if (document.body) ro.observe(document.body);
      }
    }
    if (auto) measure();
  }
  watchSize();
  document.addEventListener('DOMContentLoaded', function () {
    if (ro && watchingSize && document.body) ro.observe(document.body);
    measure();
  });
  window.addEventListener('load', measure);

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  var zh = lang.indexOf('zh') === 0;
  var fmt = {
    bytes: function (n, digits) {
      n = Number(n);
      if (!isFinite(n)) return '—';
      var units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
      var i = 0;
      while (Math.abs(n) >= 1024 && i < units.length - 1) { n /= 1024; i++; }
      return n.toFixed(i === 0 ? 0 : digits == null ? 1 : digits) + ' ' + units[i];
    },
    percent: function (x, digits) {
      x = Number(x);
      return isFinite(x) ? (x * 100).toFixed(digits == null ? 0 : digits) + '%' : '—';
    },
    number: function (n, digits) {
      n = Number(n);
      if (!isFinite(n)) return '—';
      return n.toLocaleString(lang, digits == null ? undefined : { minimumFractionDigits: digits, maximumFractionDigits: digits });
    },
    ago: function (iso) {
      var t = typeof iso === 'number' ? iso : Date.parse(iso);
      if (!isFinite(t)) return '—';
      var s = Math.max(0, Math.round((Date.now() - t) / 1000));
      if (s < 5) return zh ? '刚刚' : 'just now';
      if (s < 60) return s + (zh ? ' 秒前' : 's ago');
      if (s < 3600) return Math.floor(s / 60) + (zh ? ' 分钟前' : 'm ago');
      if (s < 86400) return Math.floor(s / 3600) + (zh ? ' 小时前' : 'h ago');
      return Math.floor(s / 86400) + (zh ? ' 天前' : 'd ago');
    },
    duration: function (sec) {
      sec = Math.max(0, Math.floor(Number(sec)));
      if (!isFinite(sec)) return '—';
      var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
      if (d > 0) return d + (zh ? '天 ' : 'd ') + h + (zh ? '小时' : 'h');
      if (h > 0) return h + (zh ? '小时 ' : 'h ') + m + (zh ? '分' : 'm');
      if (m > 0) return m + (zh ? '分 ' : 'm ') + s + (zh ? '秒' : 's');
      return s + (zh ? '秒' : 's');
    },
    time: function (iso) {
      var d = new Date(iso);
      return isNaN(d) ? '—' : pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp01(x) { x = Number(x); return isFinite(x) ? Math.max(0, Math.min(1, x)) : 0; }
  function clampNum(v, fallback, min, max) {
    if (v == null || v === '') return fallback;
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }
  var SAFE_CSS_VAR = /^var\(--[a-zA-Z0-9_-]+\)$/;
  var SAFE_HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
  var SAFE_RGB = /^rgba?\(\s*\d{1,3}(?:\.\d+)?%?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%?(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/;
  var SAFE_HSL = /^hsla?\(\s*-?\d+(?:\.\d+)?(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/;
  var SAFE_NAMED = /^[a-zA-Z]{3,24}$/;
  function safeColor(value, fallback) {
    if (typeof value === 'string') {
      var trimmed = value.trim();
      var tone = toneColor(trimmed);
      if (tone) return esc(tone);
      if (SAFE_CSS_VAR.test(trimmed) || SAFE_HEX.test(trimmed) || SAFE_RGB.test(trimmed) || SAFE_HSL.test(trimmed) || SAFE_NAMED.test(trimmed)) {
        return esc(trimmed);
      }
    }
    return esc(fallback);
  }
  var gradientSeq = 0;
  var chart = {
    sparkline: function (values, opt) {
      opt = opt || {};
      var w = clampNum(opt.width, 120, 1, 2000);
      var h = clampNum(opt.height, 28, 4, 1000);
      var color = safeColor(opt.color, 'var(--pad-accent)');
      var nums = (values || []).map(Number).filter(function (v) { return isFinite(v); });
      if (nums.length < 2) return '<svg width="' + w + '" height="' + h + '"></svg>';
      var optMin = opt.min != null && opt.min !== '' ? Number(opt.min) : NaN;
      var optMax = opt.max != null && opt.max !== '' ? Number(opt.max) : NaN;
      var min = isFinite(optMin) ? optMin : Math.min.apply(null, nums);
      var max = isFinite(optMax) ? optMax : Math.max.apply(null, nums);
      if (max === min) { max = min + 1; }
      var step = w / (nums.length - 1);
      var pts = nums.map(function (v, i) {
        var y = h - 1 - (v - min) / (max - min) * (h - 2);
        return (i * step).toFixed(1) + ',' + y.toFixed(1);
      });
      var id = 'pg' + (++gradientSeq);
      var area = opt.fill === false ? '' :
        '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" style="stop-color:' + color + ';stop-opacity:.28"/><stop offset="1" style="stop-color:' + color + ';stop-opacity:0"/></linearGradient></defs>' +
        '<polygon fill="url(#' + id + ')" points="0,' + h + ' ' + pts.join(' ') + ' ' + w + ',' + h + '"/>';
      return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="display:block;overflow:visible">' +
        area + '<polyline style="fill:none;stroke:' + color + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(' ') + '"/></svg>';
    },
    bar: function (fraction, opt) {
      opt = opt || {};
      var f = clamp01(fraction), color = safeColor(opt.color, dsh.tone(f)), h = clampNum(opt.height, 6, 1, 200);
      return '<div style="height:' + h + 'px;border-radius:' + h + 'px;background:var(--pad-bg-2);overflow:hidden">' +
        '<div style="height:100%;width:' + (f * 100).toFixed(1) + '%;border-radius:inherit;background:' + color + ';transition:width .3s ease"></div></div>';
    },
    ring: function (fraction, opt) {
      opt = opt || {};
      var f = clamp01(fraction);
      var size = clampNum(opt.size, 44, 12, 512);
      var sw = clampNum(opt.stroke, 5, 1, Math.max(1, size / 2));
      var color = safeColor(opt.color, dsh.tone(f));
      var r = (size - sw) / 2, c = 2 * Math.PI * r;
      var label = opt.label != null ? opt.label : Math.round(f * 100) + '%';
      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" style="display:block">' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" style="fill:none;stroke:var(--pad-bg-2)" stroke-width="' + sw + '"/>' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" style="fill:none;stroke:' + color + '" stroke-width="' + sw + '" stroke-linecap="round"' +
        ' stroke-dasharray="' + (c * f).toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
        '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="fill:var(--pad-fg);font-family:var(--pad-font);font-size:' + Math.round(size / 4) + 'px">' + esc(label) + '</text></svg>';
    }
  };

  /** is-ok / is-warn / … from a short tone word, for the kit's classes. */
  function toneClass(tone) {
    return tone === 'ok' || tone === 'warn' || tone === 'danger' || tone === 'live' ? ' is-' + tone : '';
  }
  /** Only semantic tones and the exact token values returned by dsh.tone. */
  function toneColor(tone) {
    if (tone === 'ok' || tone === 'var(--pad-ok)') return 'var(--pad-ok)';
    if (tone === 'warn' || tone === 'var(--pad-warn)') return 'var(--pad-warn)';
    if (tone === 'danger' || tone === 'var(--pad-danger)') return 'var(--pad-danger)';
    if (tone === 'accent' || tone === 'var(--pad-accent)') return 'var(--pad-accent)';
    return '';
  }
  // Markup builders for the panel kit (see shared/kit.ts). They exist so the
  // common card shapes are written once, escaped correctly, and stay in step
  // with the CSS instead of being hand-assembled per panel.
  var ui = {
    metric: function (opt) {
      opt = opt || {};
      var tone = toneColor(opt.tone);
      var color = tone ? ' style="color:' + esc(tone) + '"' : '';
      return '<div class="pad-metric">' +
        (opt.label != null ? '<span class="pad-label">' + esc(opt.label) + '</span>' : '') +
        '<span class="pad-metric-value"' + color + '>' + esc(opt.value == null ? '—' : opt.value) +
          (opt.unit != null ? '<span class="pad-unit">' + esc(opt.unit) + '</span>' : '') +
        '</span>' +
        (opt.foot != null ? '<span class="pad-foot">' + esc(opt.foot) + '</span>' : '') +
        '</div>';
    },
    item: function (row) {
      row = row || {};
      var f = Number(row.meter);
      var meter = isFinite(f)
        ? '<span class="pad-meter' + toneClass(row.tone) + '"><i style="width:' + (clamp01(f) * 100).toFixed(1) + '%"></i></span>'
        : '';
      return '<div class="pad-item">' +
        '<span class="pad-item-name">' + esc(row.name) + '</span>' +
        '<span class="pad-item-value">' + esc(row.value == null ? '—' : row.value) + '</span>' +
        (row.foot != null ? '<span class="pad-foot pad-item-foot">' + esc(row.foot) + '</span>' : '') +
        meter +
        '</div>';
    },
    list: function (items) {
      return '<div class="pad-list">' + (items || []).map(ui.item).join('') + '</div>';
    },
    status: function (label, tone) {
      return '<span class="pad-status' + toneClass(tone) + '">' + esc(label) + '</span>';
    },
    chip: function (text, tone) {
      return '<span class="pad-chip' + toneClass(tone) + '">' + esc(text) + '</span>';
    },
    empty: function (text) {
      return '<p class="pad-empty">' + esc(text == null ? '等待数据' : text) + '</p>';
    },
    alert: function (text) {
      return '<p class="pad-alert">' + esc(text) + '</p>';
    }
  };

  var dsh = {
    get data() { return current; },
    onData: function (fn) {
      listeners.push(fn);
      if (current) { try { fn(current); } catch (e) { report(e); } }
      return function () { listeners = listeners.filter(function (l) { return l !== fn; }); };
    },
    history: function (sourceId) { return Array.isArray(histories[sourceId]) ? histories[sourceId].slice() : []; },
    refresh: function () { post({ kind: 'refresh' }); },
    openUrl: function (url) { post({ kind: 'open', url: String(url) }); },
    ask: function (text) { post({ kind: 'ask', text: String(text) }); },
    run: function (prompt, options) {
      var text = String(prompt == null ? '' : prompt);
      if (!text.trim()) return Promise.resolve({ ok: false, error: zh ? '提示词是空的' : 'Empty prompt' });
      var id = 'run-' + (++runSeq) + '-' + Math.random().toString(36).slice(2);
      var system = options && options.system != null ? String(options.system) : undefined;
      return new Promise(function (resolve) {
        var done = false;
        var timer;
        function finish(result) {
          if (done) return;
          done = true;
          delete pendingRuns[id];
          clearTimeout(timer);
          resolve(result);
        }
        timer = setTimeout(function () {
          finish({ ok: false, error: zh ? '模型调用超时' : 'Model call timed out' });
        }, 310000);
        pendingRuns[id] = finish;
        post({ kind: 'run', id: id, prompt: text, system: system });
      });
    },
    state: {
      get: function (key) { return stateStore[key]; },
      set: function (key, value) {
        var name = String(key);
        if (name === '__proto__' || name === 'constructor' || name === 'prototype') return;
        stateStore[name] = value;
        post({ kind: 'state', key: name, value: value });
      }
    },
    tone: function (fraction, warnAt, dangerAt) {
      var f = Number(fraction);
      if (f >= (dangerAt == null ? 0.9 : dangerAt)) return 'var(--pad-danger)';
      if (f >= (warnAt == null ? 0.7 : warnAt)) return 'var(--pad-warn)';
      return 'var(--pad-ok)';
    },
    escape: esc,
    fmt: fmt,
    chart: chart,
    ui: ui
  };
  window.dsh = dsh;
  post({ kind: 'ready' });
})();
`;var Kn=`
/* \u2500\u2500 panel kit \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
   Composition, type and data primitives. Colour comes only from --pad-*
   tokens; nothing here assumes a background, so it works in both modes. */
.pad-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.pad-stack.is-tight{gap:7px}
.pad-split{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.pad-grid{display:grid;gap:12px 14px;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));min-width:0}
.pad-sep{height:1px;background:var(--pad-border);border:0;margin:0}
.pad-num{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}

.pad-label{display:block;font-size:11px;line-height:1.45;font-weight:500;color:var(--pad-fg-3)}
.pad-title{display:block;font-size:12px;line-height:1.5;font-weight:600;color:var(--pad-fg-2)}
.pad-text{font-size:12.5px;line-height:1.6;color:var(--pad-fg-2);text-wrap:pretty;margin:0}
.pad-muted{color:var(--pad-fg-3)}
.pad-figure{font-size:15px;line-height:1.25;font-weight:600;color:var(--pad-fg);font-variant-numeric:tabular-nums}

/* one number, set large */
.pad-hero{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-width:0}
.pad-hero .pad-metric-value{font-size:2.6em}
.pad-metric{display:flex;flex-direction:column;gap:3px;min-width:0}
.pad-metric-value{font-size:max(24px,1.85em);line-height:1;font-weight:600;letter-spacing:-.025em;color:var(--pad-fg);font-variant-numeric:tabular-nums;white-space:nowrap}
.pad-metric-value.is-sm{font-size:1.45em}
.pad-metric-value.is-lg{font-size:2.25em}
.pad-unit{font-size:12px;line-height:1;font-weight:500;color:var(--pad-fg-3);margin-left:4px;letter-spacing:0}
.pad-foot{font-size:11px;line-height:1.5;color:var(--pad-fg-3);font-variant-numeric:tabular-nums}
.pad-delta{font-size:11px;line-height:1.5;font-weight:600;font-variant-numeric:tabular-nums}
.pad-delta.is-up{color:var(--pad-ok)}
.pad-delta.is-down{color:var(--pad-danger)}
.pad-delta.is-flat{color:var(--pad-fg-3)}

/* rows: name left, figure right, meter underneath */
.pad-list{display:flex;flex-direction:column;min-width:0}
.pad-item{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;column-gap:10px;row-gap:5px;padding:8px 0;border-top:1px solid var(--pad-border);min-width:0}
.pad-item:first-child{border-top:0;padding-top:0}
.pad-item:last-child{padding-bottom:0}
.pad-item-name{font-size:12.5px;line-height:1.4;color:var(--pad-fg-2);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pad-item-value{font-size:12.5px;line-height:1.4;font-weight:600;color:var(--pad-fg);font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.pad-item-foot,.pad-item>.pad-meter,.pad-item>.pad-bar{grid-column:1/-1}

/* completion, level, share */
.pad-meter{display:block;height:3px;border-radius:2px;background:var(--pad-bg-2);overflow:hidden}
.pad-meter>i{display:block;height:100%;border-radius:inherit;background:var(--pad-accent);transition:width .35s ease}
.pad-bar{display:block;height:7px;border-radius:4px;background:var(--pad-bg-2);overflow:hidden}
.pad-bar>i{display:block;height:100%;border-radius:inherit;background:var(--pad-accent);transition:width .35s ease}
.pad-meter.is-ok>i,.pad-bar.is-ok>i{background:var(--pad-ok)}
.pad-meter.is-warn>i,.pad-bar.is-warn>i{background:var(--pad-warn)}
.pad-meter.is-danger>i,.pad-bar.is-danger>i{background:var(--pad-danger)}

/* trend line and any inline svg */
.pad-spark{display:block;line-height:0;min-width:0}
.pad-chart{display:block;width:100%;min-width:0}
.pad-spark>svg,.pad-chart>svg{display:block;width:100%;height:auto;overflow:visible}

/* state: a dot and a word, never an emoji */
.pad-status{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;line-height:1.5;color:var(--pad-fg-2);white-space:nowrap}
.pad-status::before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:var(--pad-fg-3)}
.pad-status.is-ok::before{background:var(--pad-ok)}
.pad-status.is-warn::before{background:var(--pad-warn)}
.pad-status.is-danger::before{background:var(--pad-danger)}
.pad-status.is-live::before{animation:pad-pulse 1.9s ease-in-out infinite}
@keyframes pad-pulse{50%{opacity:.3}}

.pad-chip{display:inline-flex;align-items:center;gap:4px;padding:0 6px;border-radius:999px;background:var(--pad-bg-2);font-size:11px;line-height:18px;color:var(--pad-fg-2);font-variant-numeric:tabular-nums;white-space:nowrap}
.pad-chip.is-ok{color:var(--pad-ok)}
.pad-chip.is-warn{color:var(--pad-warn)}
.pad-chip.is-danger{color:var(--pad-danger)}

.pad-action{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border:1px solid var(--pad-border);border-radius:999px;background:transparent;color:var(--pad-fg-2);font:inherit;font-size:11.5px;cursor:pointer}
.pad-action:hover{background:var(--pad-bg-2);color:var(--pad-fg)}
.pad-action:focus-visible{outline:2px solid var(--pad-accent);outline-offset:2px}
.pad-action[disabled]{opacity:.45;cursor:progress}

.pad-empty{padding:10px 0;font-size:12px;line-height:1.6;color:var(--pad-fg-3)}
.pad-alert{position:relative;padding-left:9px;font-size:11.5px;line-height:1.55;color:var(--pad-danger)}
.pad-alert::before{content:"";position:absolute;left:0;top:2px;bottom:2px;width:2px;border-radius:1px;background:currentColor;opacity:.75}

@media (prefers-reduced-motion:reduce){
  .pad-meter>i,.pad-bar>i{transition:none}
  .pad-status.is-live::before{animation:none}
}
`;var la="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:",ca=`*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;background:transparent;color:var(--pad-fg);font:13px/1.45 var(--pad-font);-webkit-font-smoothing:antialiased}
html[data-height=auto]{overflow-x:hidden;overflow-y:auto}
body{padding:2px 0 4px}
a{color:var(--pad-accent);text-decoration:none}
a:hover{text-decoration:underline dotted;text-underline-offset:3px}
::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-thumb{background:var(--pad-border);border-radius:3px}`;function Vn({view:e,token:t,theme:n,data:r,histories:a,state:i,lang:d,viewHeight:l}){let{definition:h}=e,u=JSON.stringify({data:r,histories:a,state:i,lang:d}).replace(/</g,"\\u003c"),S=h.css.replace(/<\/style/gi,"<\\/style"),F=h.script.replace(/<\/script/gi,"<\\/script");return`<!doctype html>
<html data-token="${t}" data-mode="${n.mode}" data-height="${h.height==="auto"&&l===void 0?"auto":"fixed"}" lang="${d}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${la}">
<style id="pad-theme">${n.css}</style>
<style>${ca}</style>
<style id="pad-kit">${Kn}</style>
<style>${S}</style>
<script type="application/json" id="pad-init">${u}<\/script>
</head>
<body>
${h.html}
<script>${jn}<\/script>
<script>${F}
//# sourceURL=dsh-pad/${e.id}.js<\/script>
</body>
</html>`}o(Vn,"frameDocument");var Ge=class{static{o(this,"PointerGestures")}active;start(t,n){this.cancel();let r=t.currentTarget,a=r.ownerDocument??document,i=a.defaultView;if(a.visibilityState==="hidden"){n.cancel();return}let d=t.pointerId,l=!0,h=o(A=>{if(l){l=!1,this.active===u&&(this.active=void 0),a.removeEventListener("pointermove",S),a.removeEventListener("pointerup",F),a.removeEventListener("pointercancel",m),a.removeEventListener("lostpointercapture",X),a.removeEventListener("visibilitychange",T),r.removeEventListener("lostpointercapture",m),i?.removeEventListener("blur",u);try{r.hasPointerCapture?.(d)&&r.releasePointerCapture(d)}catch{}A===void 0?n.cancel():n.end(A)}},"finish"),u=o(()=>h(),"cancel"),S=o(A=>{A.pointerId===d&&n.move?.(A)},"move"),F=o(A=>{A.pointerId===d&&h(A)},"up"),m=o(A=>{A.pointerId===d&&u()},"cancelled"),X=o(A=>{(A.target===a||A.target===r)&&m(A)},"lostCapture"),T=o(()=>{a.visibilityState==="hidden"&&u()},"visibility");this.active=u,a.addEventListener("pointermove",S),a.addEventListener("pointerup",F),a.addEventListener("pointercancel",m),a.addEventListener("lostpointercapture",X),a.addEventListener("visibilitychange",T),r.addEventListener("lostpointercapture",m),i?.addEventListener("blur",u);try{r.setPointerCapture(d)}catch{}}cancel(){this.active?.()}};var Ye=require("react/jsx-runtime"),Xn=32,pa=640,ua=1e3,Gn=500;function Yn(e){try{return Dn(localStorage.getItem(Ve+e))}catch{return{}}}o(Yn,"readState");function ha(e,t,n){if(!ut(t))return;let r={...Yn(e),[t]:n},a=Hn(r);if(a!==void 0)try{localStorage.setItem(Ve+e,a)}catch{}}o(ha,"writeState");function fa(){let e=new Uint8Array(16);return crypto.getRandomValues(e),Array.from(e,t=>t.toString(16).padStart(2,"0")).join("")}o(fa,"randomToken");function vt({view:e,histories:t,theme:n,lang:r,onRefresh:a,onAsk:i,onRun:d,onScriptError:l,onEscape:h,height:u,onHeightChange:S,resizeLabel:F,resizable:m=!0}){let X=(0,H.useRef)(null),T=(0,H.useRef)(!1),A=(0,H.useRef)(0),_=(0,H.useRef)(!1),N=(0,H.useRef)(0),Q=(0,H.useRef)(!1),[z,pe]=(0,H.useState)(!1),te=(0,H.useRef)(""),J=(0,H.useRef)(new Set),ue=(0,H.useRef)(-1/0),B=(0,H.useRef)(-1/0),le=(0,H.useRef)(-1/0),[q,ce]=(0,H.useState)(0),j=(0,H.useRef)({data:e.data,theme:n,onRefresh:a,onAsk:i,onRun:d,onScriptError:l,onEscape:h,histories:t,height:u}),[xe,v]=(0,H.useState)(),M=(0,H.useRef)(new Ge).current;(0,H.useLayoutEffect)(()=>((!m||z)&&M.cancel(),()=>M.cancel()),[M,m,z,e.id,e.version]);let O=e.definition.height==="auto"?void 0:e.definition.height;j.current={data:e.data,theme:n,onRefresh:a,onAsk:i,onRun:d,onScriptError:l,onEscape:h,histories:t,height:u};let[ae,W]=(0,H.useState)(Xn*2),ye=xe??u??O??ae,Le=xe!==void 0,we=r.startsWith("zh")?"\u9762\u677F\u9875\u9762\u88AB\u811A\u672C\u5BFC\u822A\u79BB\u5F00\u4E86\u6C99\u7BB1\u6587\u6863\uFF0C\u5DF2\u505C\u6B62\u81EA\u52A8\u6062\u590D\uFF1B\u4FEE\u6539\u9762\u677F\u5B9A\u4E49\u540E\u4F1A\u91CD\u65B0\u52A0\u8F7D\u3002":"The panel navigated away from its sandbox document; automatic recovery stopped. Editing the panel reloads it.",ke=o(()=>{for(let R of J.current)R.abort();J.current.clear()},"abortPendingRuns"),{token:$,doc:Ce,initialData:De,historySync:He}=(0,H.useMemo)(()=>{let R=fa(),{data:G,theme:he,histories:k}=j.current,U=k(),Pe=new bt;return Pe.reset(U),{token:R,initialData:G,historySync:Pe,doc:Vn({view:e,token:R,theme:he,data:G,histories:U,state:Yn(e.id),lang:r,viewHeight:j.current.height})}},[e.id,e.version,r,q]);(0,H.useLayoutEffect)(()=>(T.current=!1,A.current=0,_.current=!1,te.current=$,()=>{T.current=!1,ke()}),[$,q]),(0,H.useLayoutEffect)(()=>{N.current=0,Q.current=!1,pe(!1)},[e.id,e.version,r]);let ee=o(R=>{_.current||Q.current||te.current!==$||X.current?.contentWindow?.postMessage({...R,token:$},"*")},"post");(0,H.useEffect)(()=>{j.current.onScriptError(void 0)},[$,e.id]),(0,H.useEffect)(()=>{if(z)return;let R=o(G=>{if(_.current||Q.current)return;let he=X.current;if(he===null||G.source!==he.contentWindow)return;let k=G.data;if(!(k===null||typeof k!="object"||k.token!==$))switch(k.kind){case"ready":T.current=!0,ee({kind:"theme",css:j.current.theme.css,mode:j.current.theme.mode}),j.current.data!==De&&ee({kind:"data",data:j.current.data,historyDelta:He.delta(j.current.histories())}),ee({kind:"height",auto:j.current.height===void 0&&e.definition.height==="auto"});break;case"resize":typeof k.height=="number"&&Number.isFinite(k.height)&&W(Math.min(pa,Math.max(Xn,Math.ceil(k.height))));break;case"refresh":{let U=Date.now();if(U-ue.current<ua)break;ue.current=U,j.current.onRefresh();break}case"open":if(typeof k.url=="string"&&/^https?:\/\//i.test(k.url)){let U=Date.now();if(U-le.current<Gn)break;le.current=U,window.open(k.url,"_blank","noopener,noreferrer")}break;case"ask":if(typeof k.text=="string"&&k.text.trim()!==""){let U=Date.now();if(U-B.current<Gn)break;B.current=U,j.current.onAsk(k.text.slice(0,4e3))}break;case"escape":j.current.onEscape?.();break;case"run":if(typeof k.id=="string"&&typeof k.prompt=="string"&&k.prompt.trim()!==""){let U=k.id,Pe=k.prompt,_e=typeof k.system=="string"?k.system:void 0;if(Pe.length>24e3||(_e?.length??0)>8e3){ee({kind:"run-result",id:U,ok:!1,error:"Prompt must be at most 24000 characters and system text at most 8000 characters."});break}let Te=$,Ee=new AbortController;J.current.add(Ee),j.current.onRun(Pe,_e,Ee.signal).then(g=>{J.current.delete(Ee),!(Ee.signal.aborted||!T.current||_.current||Q.current||te.current!==Te)&&ee({kind:"run-result",id:U,...g})}).catch(g=>{J.current.delete(Ee),!(Ee.signal.aborted||!T.current||_.current||Q.current||te.current!==Te)&&ee({kind:"run-result",id:U,ok:!1,error:g instanceof Error?g.message:String(g)})})}break;case"state":typeof k.key=="string"&&ut(k.key)&&ha(e.id,k.key,k.value);break;case"ok":j.current.onScriptError(void 0);break;case"error":typeof k.message=="string"&&j.current.onScriptError(k.message);break}},"onMessage");return window.addEventListener("message",R),()=>window.removeEventListener("message",R)},[$,e.id,z]),(0,H.useEffect)(()=>{T.current&&!z&&ee({kind:"data",data:e.data,historyDelta:He.delta(t())})},[e.data]),(0,H.useEffect)(()=>{T.current&&!z&&ee({kind:"theme",css:n.css,mode:n.mode})},[n.css]),(0,H.useEffect)(()=>{T.current&&!z&&ee({kind:"height",auto:u===void 0&&O===void 0})},[u,O]);let me=o(()=>{let R=A.current;if(A.current=R+1,$n(R)==="navigated"&&(T.current=!1,ke(),!_.current)){if(!Un(N.current)){Q.current||(Q.current=!0,pe(!0),j.current.onScriptError(we));return}_.current=!0,N.current+=1,ce(G=>G+1)}},"handleLoad"),ge=o(R=>{if(R.button!==0)return;R.preventDefault();let G=R.clientY,he=X.current?.getBoundingClientRect().height??ye,k=o(U=>ft(he+(U-G)),"heightAt");M.start(R,{move:o(U=>v(k(U.clientY)),"move"),end:o(U=>{v(void 0),S?.(k(U.clientY))},"end"),cancel:o(()=>v(void 0),"cancel")})},"startResize");return(0,Ye.jsxs)("div",{className:"dshpad-frame-wrap",children:[z?(0,Ye.jsx)("div",{className:"dshpad-frame-stopped",role:"alert",children:we}):(0,Ye.jsx)("iframe",{ref:X,className:`dshpad-frame${Le?" is-resizing":""}`,title:e.definition.title,sandbox:"allow-scripts",referrerPolicy:"no-referrer",srcDoc:Ce,onLoad:me,style:{height:ye,colorScheme:n.mode}},`${e.id}:${e.version}:${r}:${q}`),m&&!z?(0,Ye.jsx)("div",{className:"dshpad-frame-handle",role:"separator","aria-orientation":"horizontal","aria-label":F,title:F,onPointerDown:ge,onDoubleClick:()=>S?.(void 0)}):null]})}o(vt,"PanelFrame");var xt=new Set,wt,Zt=Date.now();function Jn(){return Zt}o(Jn,"statusTime");function Zn(e){return xt.add(e),wt===void 0&&(Zt=Date.now(),wt=setInterval(()=>{Zt=Date.now();for(let t of xt)t()},1e4)),()=>{xt.delete(e),xt.size===0&&(clearInterval(wt),wt=void 0)}}o(Zn,"subscribeStatusTime");function qn(){return()=>{}}o(qn,"subscribeNoStatusTime");var c=require("react/jsx-runtime");function ma(e,t,n){if(t===void 0)return"\u2014";let r=Date.parse(t);if(!Number.isFinite(r)||!Number.isFinite(n))return"\u2014";let a=Math.max(0,Math.round((n-r)/1e3));return a<5?e("time.justNow"):a<60?e("time.seconds",{n:a}):a<3600?e("time.minutes",{n:Math.floor(a/60)}):a<86400?e("time.hours",{n:Math.floor(a/3600)}):e("time.days",{n:Math.floor(a/86400)})}o(ma,"relativeTime");function ga(e,t){return t%1440===0?e("every.days",{n:t/1440}):t%60===0?e("every.hours",{n:t/60}):e("every.minutes",{n:t})}o(ga,"every");function ya(e){if(e===void 0)return"\u2014";let t=Date.parse(e);if(!Number.isFinite(t))return"\u2014";let n=new Date(t);return`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}`}o(ya,"clock");function ba(e){let t=e.data.agent?.at;for(let n of Object.values(e.data.sources))(t===void 0||n.at>t)&&(t=n.at);return t}o(ba,"lastUpdate");function qt(e){return e.agentRun?.status==="failed"||Object.values(e.data.sources).some(t=>t?.ok===!1)}o(qt,"needsAttention");var nt={refresh:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"})}),chevron:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M4.5 6l3.5 3.5L11.5 6"})}),grip:(0,c.jsxs)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:[(0,c.jsx)("circle",{cx:"5.2",cy:"3.6",r:"1.1"}),(0,c.jsx)("circle",{cx:"10.8",cy:"3.6",r:"1.1"}),(0,c.jsx)("circle",{cx:"5.2",cy:"8",r:"1.1"}),(0,c.jsx)("circle",{cx:"10.8",cy:"8",r:"1.1"}),(0,c.jsx)("circle",{cx:"5.2",cy:"12.4",r:"1.1"}),(0,c.jsx)("circle",{cx:"10.8",cy:"12.4",r:"1.1"})]}),more:(0,c.jsxs)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:[(0,c.jsx)("circle",{cx:"3.5",cy:"8",r:".9"}),(0,c.jsx)("circle",{cx:"8",cy:"8",r:".9"}),(0,c.jsx)("circle",{cx:"12.5",cy:"8",r:".9"})]}),expand:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10"})})},ze={edit:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M10.6 2.6l2.8 2.8L5.4 13.4H2.6v-2.8l8-8z"})}),refresh:nt.refresh,undo:(0,c.jsxs)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:[(0,c.jsx)("path",{d:"M3.2 6.6h6.2a3.6 3.6 0 0 1 0 7.2H6"}),(0,c.jsx)("path",{d:"M5.8 4L3.2 6.6l2.6 2.6"})]}),up:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M8 13V3.4M4.2 7.2L8 3.4l3.8 3.8"})}),down:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M8 3v9.6M4.2 8.8L8 12.6l3.8-3.8"})}),model:(0,c.jsxs)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:[(0,c.jsx)("path",{d:"M3 5.2h10M3 10.8h10"}),(0,c.jsx)("circle",{cx:"6.2",cy:"5.2",r:"1.5"}),(0,c.jsx)("circle",{cx:"9.8",cy:"10.8",r:"1.5"})]}),span:(0,c.jsxs)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:[(0,c.jsx)("rect",{x:"2",y:"3",width:"7",height:"10",rx:"1"}),(0,c.jsx)("rect",{x:"11",y:"3",width:"3",height:"10",rx:"1"})]}),trash:(0,c.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,c.jsx)("path",{d:"M3 4.6h10M6.4 4.6V2.9h3.2v1.7M4.9 4.6l.5 8.5h5.2l.5-8.5"})})};function va({t:e,updated:t,refreshing:n,attention:r,active:a}){let i=(0,Z.useSyncExternalStore)(a&&t!==void 0&&!n?Zn:qn,Jn),d=n?e("card.agentRunning"):t===void 0?e("card.waiting"):e("card.updated",{ago:ma(e,t,a?i:Date.now())});return(0,c.jsx)("span",{className:`dshpad-card-meta${r?" is-alert":""}`,children:d})}o(va,"CardStatus");function kt({view:e,client:t,theme:n,lang:r,t:a,clockActive:i,fresh:d,dragging:l,dropTarget:h,dropZone:u,onAsk:S,onExpand:F,onDragStart:m,height:X,onHeightChange:T,sidebarActions:A}){let[_,N]=(0,Z.useState)(!1),[Q,z]=(0,Z.useState)(!1),[pe,te]=(0,Z.useState)(!1),[J,ue]=(0,Z.useState)(),[B,le]=(0,Z.useState)(),[q,ce]=(0,Z.useState)(!1),[j,xe]=(0,Z.useState)(),[v,M]=(0,Z.useState)(),[O,ae]=(0,Z.useState)(e.collapsed),[W,ye]=(0,Z.useState)(!1),Le=(0,Z.useRef)(!1),we=(0,Z.useRef)(e.collapsed);we.current=e.collapsed;let ke=(0,Z.useRef)(null),{definition:$}=e;(0,Z.useEffect)(()=>{ae(e.collapsed)},[e.collapsed]),(0,Z.useEffect)(()=>{if(!Q&&!pe)return;let g=o(E=>{E.key==="Escape"&&(E.stopPropagation(),z(!1),te(!1))},"onKey");return document.addEventListener("keydown",g,{capture:!0}),()=>document.removeEventListener("keydown",g,{capture:!0})},[Q,pe]),(0,Z.useEffect)(()=>{if(!_)return;let g=o(ne=>{ke.current?.contains(ne.target)||N(!1)},"onPointerDown"),E=o(ne=>{ne.key==="Escape"&&(ne.stopPropagation(),N(!1))},"onKeyDown");return document.addEventListener("pointerdown",g,{capture:!0}),document.addEventListener("keydown",E,{capture:!0}),()=>{document.removeEventListener("pointerdown",g,{capture:!0}),document.removeEventListener("keydown",E,{capture:!0})}},[_]);let Ce=o(async g=>{N(!1);let E=await t.act(g);M(E.ok?void 0:E.error)},"act"),De=$.sources.map(g=>[g.id,e.data.sources[g.id]]).filter(([,g])=>g!==void 0&&!g.ok).map(([g,E])=>a("card.sourceError",{id:g,error:E.error??""})),He=mt($,e.data),ee=(0,Z.useMemo)(()=>ba(e),[e.data]),me=$.agent,ge=e.agentRun,R=ge?.status==="running",G=$.model,he=o(g=>{if(g!==void 0){for(let E of J?.providers??[])if(E.id===g.provider)return E.models.find(ne=>ne.id===g.model)}},"findModel"),k=G===void 0?a("card.modelDefault"):he(G)?.name??`${G.provider}/${G.model}`,U=J?.default===null||J?.default===void 0?void 0:he(J.default),Pe=o(()=>{le(void 0),te(!0),J===void 0&&t.models().then(ue).catch(g=>le(a("card.modelLoadFailed",{error:g instanceof Error?g.message:String(g)})))},"openModels"),_e=o(async g=>{if(q)return;ce(!0),le(void 0);let E=await t.act({op:"model",panelId:e.id,model:g});ce(!1),E.ok?te(!1):le(E.error??a("card.modelSwitchFailed"))},"chooseModel"),Te=o(()=>{if(Le.current)return;Le.current=!0,ye(!0);let g=!O;ae(g),M(void 0),t.act({op:"collapse",panelId:e.id,collapsed:g}).then(E=>{E.ok||(ae(we.current),M(E.error))}).finally(()=>{Le.current=!1,ye(!1)})},"toggleFold"),Ee=o(g=>{let E=g.target;E instanceof Element&&E.closest("button")===null&&E.closest(".dshpad-card-actions")===null&&E.closest(".dshpad-expand")===null&&m?.(g)},"startHeaderDrag");return(0,c.jsxs)("article",{className:`dshpad-card${d?" is-fresh":""}${O?" is-folded":""}${l?" is-dragging":""}${h?" is-drop-target":""}${u===void 0?"":` is-drop-${u}`}`,"aria-label":$.title,"data-panel-id":e.id,children:[(0,c.jsxs)("header",{className:"dshpad-card-head",onPointerDown:Ee,children:[m&&(0,c.jsx)("span",{className:"dshpad-card-grip",title:a("card.drag"),"aria-label":a("card.drag"),role:"button",tabIndex:-1,children:nt.grip}),(0,c.jsxs)("div",{className:"dshpad-card-actions",ref:ke,children:[(0,c.jsx)("button",{type:"button",className:"dshpad-more",title:a("card.more"),"aria-label":a("card.more"),"aria-haspopup":"menu","aria-expanded":_,onClick:()=>{N(g=>!g),z(!1)},children:nt.more}),_?(0,c.jsxs)("div",{className:"dshpad-menu",role:"menu",children:[(0,c.jsxs)("button",{type:"button",role:"menuitem",onClick:()=>{N(!1),S(a("card.editPrompt",{title:$.title,id:e.id}),!1)},children:[(0,c.jsx)("span",{className:"dshpad-mi",children:ze.edit}),a("card.edit")]}),(0,c.jsxs)("button",{type:"button",role:"menuitem",disabled:$.sources.length===0&&!me,onClick:()=>{Ce({op:"refresh",panelId:e.id})},children:[(0,c.jsx)("span",{className:"dshpad-mi",children:ze.refresh}),a("card.refresh")]}),(0,c.jsxs)("button",{type:"button",role:"menuitem",disabled:!e.canUndo,onClick:()=>{Ce({op:"undo",panelId:e.id})},children:[(0,c.jsx)("span",{className:"dshpad-mi",children:ze.undo}),a("card.undo")]}),(0,c.jsx)("hr",{}),(0,c.jsxs)("button",{type:"button",role:"menuitem",onClick:()=>{N(!1),Pe()},children:[(0,c.jsx)("span",{className:"dshpad-mi",children:ze.model}),(0,c.jsx)("span",{children:a("card.model")}),(0,c.jsx)("span",{className:"dshpad-menu-value",children:k})]}),(0,c.jsx)("hr",{}),A?A.map(g=>(0,c.jsxs)("button",{type:"button",role:"menuitem",disabled:g.disabled,onClick:()=>{N(!1),g.run()},children:[g.icon==="up"?(0,c.jsx)("span",{className:"dshpad-mi",children:ze.up}):g.icon==="down"?(0,c.jsx)("span",{className:"dshpad-mi",children:ze.down}):g.icon==="trash"?(0,c.jsx)("span",{className:"dshpad-mi",children:ze.trash}):null,g.label]},g.label)):(0,c.jsxs)("button",{type:"button",role:"menuitem",className:"is-danger",onClick:()=>{N(!1),z(!0)},children:[(0,c.jsx)("span",{className:"dshpad-mi",children:ze.trash}),a("card.delete")]})]}):null]}),(0,c.jsxs)("button",{type:"button",className:"dshpad-card-title","aria-expanded":!O,"aria-busy":W,disabled:W,title:a(O?"card.unfold":"card.fold"),onClick:Te,children:[(0,c.jsx)("span",{className:"dshpad-card-chevron",children:nt.chevron}),$.icon?(0,c.jsx)("span",{className:"dshpad-card-icon",children:$.icon}):null,(0,c.jsx)("span",{className:"dshpad-card-name",children:$.title})]}),(0,c.jsx)(va,{t:a,updated:ee,refreshing:R,attention:qt(e),active:i}),(0,c.jsx)("button",{type:"button",className:"dshpad-icon-btn dshpad-expand",title:a("card.expand"),"aria-label":a("card.expand"),onClick:F,children:nt.expand})]}),Q?(0,c.jsxs)("div",{className:"dshpad-confirm",role:"alertdialog","aria-label":a("card.deleteConfirm",{title:$.title}),children:[(0,c.jsx)("p",{className:"dshpad-confirm-text",children:a("card.deleteConfirm",{title:$.title})}),(0,c.jsx)("p",{className:"dshpad-confirm-hint",children:a("card.deleteCannotUndo")}),(0,c.jsxs)("div",{className:"dshpad-confirm-actions",children:[(0,c.jsx)("button",{type:"button",className:"dshpad-confirm-cancel",autoFocus:!0,onClick:()=>z(!1),children:a("common.cancel")}),(0,c.jsx)("button",{type:"button",className:"dshpad-confirm-delete",onClick:()=>{z(!1),Ce({op:"delete",panelId:e.id})},children:a("card.deleteAction")})]})]}):null,pe?(0,c.jsxs)("div",{className:"dshpad-models",role:"dialog","aria-label":a("card.model"),children:[(0,c.jsxs)("div",{className:"dshpad-models-head",children:[(0,c.jsx)("span",{children:a("card.model")}),(0,c.jsx)("button",{type:"button",className:"dshpad-models-close","aria-label":a("common.close"),title:a("common.close"),onClick:()=>te(!1),children:"\xD7"})]}),B?(0,c.jsx)("p",{className:"dshpad-models-error",children:B}):null,J===void 0&&B===void 0?(0,c.jsx)("p",{className:"dshpad-models-hint",children:a("card.modelLoading")}):null,J!==void 0?(0,c.jsxs)("div",{className:"dshpad-models-list",children:[(0,c.jsxs)("button",{type:"button",className:`dshpad-model-row${G===void 0?" is-current":""}`,disabled:q,onClick:()=>{_e(null)},children:[(0,c.jsx)("span",{className:"dshpad-model-name",children:a("card.modelDefault")}),(0,c.jsx)("span",{className:"dshpad-model-meta",children:U?.name??(J.default===null?a("card.modelFollowDefault"):`${J.default.provider}/${J.default.model}`)}),G===void 0?(0,c.jsx)("span",{className:"dshpad-model-check",children:"\u2713"}):null]}),J.providers.map(g=>(0,c.jsxs)("div",{className:"dshpad-model-group",children:[(0,c.jsx)("p",{className:"dshpad-model-provider",children:g.name}),g.models.map(E=>{let ne=G?.provider===g.id&&G.model===E.id;return(0,c.jsxs)("button",{type:"button",className:`dshpad-model-row${ne?" is-current":""}`,disabled:q,onClick:()=>{_e({provider:g.id,model:E.id,...E.defaultReasoningEffort===void 0?{}:{reasoningEffort:E.defaultReasoningEffort}})},children:[(0,c.jsx)("span",{className:"dshpad-model-name",children:E.name}),E.description?(0,c.jsx)("span",{className:"dshpad-model-meta",children:E.description}):null,ne?(0,c.jsx)("span",{className:"dshpad-model-check",children:"\u2713"}):null]},E.id)})]},g.id)),J.providers.length===0?(0,c.jsx)("p",{className:"dshpad-models-hint",children:a("card.modelEmpty")}):null]}):null]}):null,O?null:(0,c.jsxs)("div",{className:"dshpad-card-body",children:[He?(0,c.jsx)("p",{className:"dshpad-card-note",children:a("card.firstData")}):(0,c.jsx)(vt,{view:e,histories:()=>t.historiesOf(e.id),theme:n,lang:r,onRefresh:()=>{t.act({op:"refresh",panelId:e.id})},onAsk:g=>S(g,!1),onRun:(g,E,ne)=>t.run(e.id,g,E,ne),onScriptError:xe,height:T===void 0?t.panelHeight(e.id):X,onHeightChange:T??(g=>t.setPanelHeight(e.id,g)),resizeLabel:a("card.resize")}),me?(0,c.jsx)("p",{className:`dshpad-card-note${ge?.status==="failed"?" is-alert":""}`,children:ge?.status==="failed"&&ge.error?a("card.agentFailed",{error:ge.error}):`${a("card.agentEvery",{every:ga(a,me.everyMinutes)})} \xB7 ${a("card.agentNext",{time:ya(ge?.nextRunAt)})}`}):null,[...De,...j?[j.split(`
`)[0]]:[],...v?[v]:[]].map(g=>(0,c.jsx)("p",{className:"dshpad-card-note is-alert",children:g},g))]})]})}o(kt,"PanelCard");var Qn=require("react");var Ne=require("react/jsx-runtime"),Re=class extends Qn.Component{static{o(this,"RenderBoundary")}state={error:null};static getDerivedStateFromError(t){return{error:t instanceof Error?t.message:typeof t=="string"?t:"Unknown render error"}}componentDidCatch(t,n){console.error("[dsh-pad] render failed:",this.props.title??"dock",t,n.componentStack)}componentDidUpdate(t){this.state.error!==null&&t.resetKey!==this.props.resetKey&&this.setState({error:null})}render(){if(this.state.error===null)return this.props.children;let t=(0,Ne.jsxs)("section",{className:"dshpad-recovery",role:"alert",children:[this.props.title===void 0?null:(0,Ne.jsx)("strong",{children:this.props.title}),(0,Ne.jsx)("span",{children:this.props.t("render.failed")}),(0,Ne.jsx)("button",{type:"button",onClick:()=>{this.setState({error:null})},children:this.props.t("render.retry")}),(0,Ne.jsxs)("details",{children:[(0,Ne.jsx)("summary",{children:this.props.t("render.details")}),(0,Ne.jsx)("pre",{children:this.state.error})]})]});return this.props.dock?(0,Ne.jsx)("div",{className:"dshpad-root dshpad-recovery-root",children:t}):t}};var xa={light:{fg:"#1f2329",fg2:"#545a63",fg3:"#8a9099",bg:"#ffffff",bg2:"rgba(0,0,0,.06)",border:"rgba(0,0,0,.1)"},dark:{fg:"#e9e9ec",fg2:"#b7b9bf",fg3:"#8e9198",bg:"#232326",bg2:"rgba(255,255,255,.08)",border:"rgba(255,255,255,.14)"}},wa=[["--pad-fg","--dsw-alias-label-primary","fg"],["--pad-fg-2","--dsw-alias-label-secondary","fg2"],["--pad-fg-3","--dsw-alias-label-tertiary","fg3"],["--pad-bg","--dsw-alias-bg-layer-1","bg"],["--pad-bg-2","--dsw-alias-interactive-bg-hover","bg2"],["--pad-border","--dsw-alias-border-l1","border"],["--pad-accent","--dsw-alias-brand-primary","fg"],["--pad-ok","--dsw-alias-state-success-primary","fg"],["--pad-warn","--dsw-alias-state-warn-primary","fg"],["--pad-danger","--dsw-alias-state-error-primary","fg"]],ka={"--pad-accent":["#4d6bfe","#7c93ff"],"--pad-ok":["#22a06b","#3ddc97"],"--pad-warn":["#d97706","#f5a524"],"--pad-danger":["#e5484d","#ff6369"]};function en(e){let t=e.trim();if(t==="")return;let n=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t);if(n!==null){let l=n[1]??"",h=l.length===3?l.replace(/./g,m=>m+m):l,u=Number.parseInt(h.slice(0,2),16)/255,S=Number.parseInt(h.slice(2,4),16)/255,F=Number.parseInt(h.slice(4,6),16)/255;return .2126*u+.7152*S+.0722*F}let r=/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(t);if(r===null)return;let[a,i,d]=[r[1],r[2],r[3]].map(l=>Number(l)/255);return .2126*a+.7152*i+.0722*d}o(en,"luminance");function Pa(e){let t=/^rgba\([^)]*?[,/]\s*([\d.]+)\s*\)$/.exec(e.trim());if(!(t!==null&&Number(t[1])<.5))return en(e)}o(Pa,"sheetLuminance");function er(e){let t=e.toLowerCase(),n=/\bdark\b/.test(t),r=/\blight\b/.test(t);return n===r?void 0:n?"dark":"light"}o(er,"markerMode");function Qt(e){if(e!=null)try{return getComputedStyle(e)}catch{return}}o(Qt,"styleOf");function Ea(e){let t=e.ownerDocument,n=[t?.documentElement,t?.body];for(let i of n){if(i==null)continue;let d=`${i.getAttribute("data-color-scheme")??""} ${i.getAttribute("data-theme")??""} ${i.getAttribute("data-ds-dark-theme")??""} ${typeof i.className=="string"?i.className:""}`,l=er(d);if(l!==void 0)return l}let r=er(Qt(t?.documentElement)?.colorScheme??"");if(r!==void 0)return r;for(let i of n){let d=Pa(Qt(i)?.backgroundColor??"");if(d!==void 0)return d>.5?"light":"dark"}let a=en(Qt(t?.body??e)?.color??"");return a!==void 0?a>.5?"dark":"light":typeof matchMedia=="function"&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}o(Ea,"detectMode");function Pt(e){let t=getComputedStyle(e),n=t.getPropertyValue("--dsw-alias-label-primary").trim(),r=en(n),a=r===void 0?Ea(e):r>.5?"dark":"light",i=xa[a],d=[];for(let[l,h,u]of wa){let S=ka[l],F=S===void 0?i[u]:a==="dark"?S[1]:S[0],X=l!=="--pad-bg"&&l!=="--pad-bg-2"&&l!=="--pad-border"?t.getPropertyValue(h).trim():"";d.push(`${l}:${X===""?F:X};`)}return d.push(`--pad-font:${t.fontFamily||"system-ui, sans-serif"};`),d.push('--pad-mono:ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;'),d.push("--pad-radius:8px;"),{mode:a,css:`:root{${d.join("")}}body{color-scheme:${a}}`}}o(Pt,"readTheme");function Et(e){let t=0,n=o(()=>{cancelAnimationFrame(t),t=requestAnimationFrame(e)},"schedule"),r=new MutationObserver(n),a={attributes:!0,attributeFilter:["class","style","data-theme","data-color-scheme","data-ds-dark-theme","data-dsh-skin"]};r.observe(document.documentElement,a),document.body&&r.observe(document.body,a);let i=matchMedia("(prefers-color-scheme: dark)");i.addEventListener("change",n);let d=[setTimeout(n,250),setTimeout(n,1e3),setTimeout(n,2500)];return()=>{r.disconnect(),i.removeEventListener("change",n);for(let l of d)clearTimeout(l);cancelAnimationFrame(t)}}o(Et,"watchTheme");var p=require("react/jsx-runtime"),$e=4,Je=8,tr=6,nr=80,or=9,ir=2,nn=28,dr=or+nn/2,tn=ir+nn/2,rt={plus:(0,p.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,p.jsx)("path",{d:"M8 3v10M3 8h10"})}),refresh:(0,p.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,p.jsx)("path",{d:"M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"})}),download:(0,p.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,p.jsx)("path",{d:"M8 2.5v7.2M5 7l3 3 3-3M3 13.5h10"})}),close:(0,p.jsx)("svg",{viewBox:"0 0 16 16","aria-hidden":"true",children:(0,p.jsx)("path",{d:"M4 4l8 8M12 4l-8 8"})})},rr="M14 6.3C14.8 10.8 17.2 13.2 21.7 14C17.2 14.8 14.8 17.2 14 21.7C13.2 17.2 10.8 14.8 6.3 14C10.8 13.2 13.2 10.8 14 6.3Z";function ar({edge:e}){let t=e==="left"||e==="right"?"M0 0H14A14 14 0 0 1 14 28H0Z":"M0 0H28V14A14 14 0 0 1 0 14Z",n=e==="right"||e==="bottom"?"rotate(180 14 14)":void 0;return(0,p.jsxs)("svg",{className:"dshpad-ball-disc",viewBox:"0 0 28 28",width:"28",height:"28","aria-hidden":"true",focusable:"false",children:[(0,p.jsx)("defs",{children:(0,p.jsxs)("linearGradient",{id:"dshpad-ball-surface",x1:"3",y1:"2",x2:"25",y2:"27",gradientUnits:"userSpaceOnUse",children:[(0,p.jsx)("stop",{offset:"0",className:"dshpad-ball-stop-a"}),(0,p.jsx)("stop",{offset:"1",className:"dshpad-ball-stop-b"})]})}),e==null?(0,p.jsx)("circle",{className:"dshpad-ball-fill",cx:"14",cy:"14",r:"13.5"}):(0,p.jsx)("path",{className:"dshpad-ball-fill",d:t,transform:n})]})}o(ar,"BallDisc");function Ma(){let[e,t]=(0,y.useState)(()=>typeof document>"u"?!0:document.visibilityState!=="hidden");return(0,y.useEffect)(()=>{if(typeof document>"u")return;let n=o(()=>t(document.visibilityState!=="hidden"),"update");return document.addEventListener("visibilitychange",n),()=>document.removeEventListener("visibilitychange",n)},[]),e}o(Ma,"usePageVisible");function Ue(e,t,n){return Math.max(t,Math.min(n,e))}o(Ue,"clamp");function Sa(e,t,n,r){let a=e.x+I/2-(t-dr),i=e.y+I/2-tn;return at({x:a,y:i},t,n,r)}o(Sa,"defaultDockPoint");function at(e,t,n,r,a=Je){let i=Math.round(Ue(e.x,a,Math.max(a,n.width-t-a))),d=Gt(i,t,n,a),l=Math.min(Math.max(I,r),Math.max(I,n.height-d-a));return{x:i,y:Math.round(Ue(e.y,d,Math.max(d,n.height-l-a)))}}o(at,"clampDock");var Mt={left:"drop.left",right:"drop.right",top:"drop.top",bottom:"drop.bottom",center:"drop.center",root:"drop.root",hint:"drop.hint"};function sr(e){return o(function({t:n}){let r=(0,y.useSyncExternalStore)(e.subscribe,e.getSnapshot),a=(0,y.useRef)(null),i=(0,y.useRef)(null),d=(0,y.useRef)(null),l=(0,y.useRef)(null),[h,u]=(0,y.useState)({mode:"light",css:":root{}"}),[S,F]=(0,y.useState)(),[m,X]=(0,y.useState)(Xt),[T,A]=(0,y.useState)(),[_,N]=(0,y.useState)(),[Q,z]=(0,y.useState)(),[pe,te]=(0,y.useState)(),[J,ue]=(0,y.useState)(!1),[B,le]=(0,y.useState)(),[q,ce]=(0,y.useState)(),[j,xe]=(0,y.useState)(),[v,M]=(0,y.useState)(!1),[O,ae]=(0,y.useState)(),[W,ye]=(0,y.useState)(),[Le,we]=(0,y.useState)(!1),[ke,$]=(0,y.useState)(!1),[Ce,De]=(0,y.useState)(),He=(0,y.useRef)(),ee=(0,y.useRef)(),me=(0,y.useRef)(),ge=(0,y.useRef)(),R=(0,y.useRef)(new Ge).current,G=(0,y.useRef)(!1),he=(0,y.useMemo)(()=>new Map(r.panels.map(s=>[s.id,s])),[r.panels]),k=q===void 0?void 0:he.get(q),U=Ma(),Pe=n("dock.title")==="\u9762\u677F"?"zh-CN":"en",_e=(0,y.useMemo)(()=>r.panels.map(s=>s.id).join("\0"),[r.panels]),Te=(0,y.useMemo)(()=>Ke(r.layout.tree,r.panels.map(s=>s.id)),[r.layout.tree,_e]),Ee=(0,y.useMemo)(()=>JSON.stringify(Te),[Te]),[g,E]=(0,y.useState)(Te);(0,y.useEffect)(()=>{E(Te)},[Ee]),(0,y.useEffect)(()=>Wn(()=>{let s=Xt();X(f=>f.width===s.width&&f.height===s.height&&f.controls?.left===s.controls?.left&&f.controls?.right===s.controls?.right&&f.controls?.top===s.controls?.top&&f.controls?.bottom===s.controls?.bottom?f:s)}),[]);let ne=o(()=>{me.current!==void 0&&clearTimeout(me.current),me.current=void 0,ge.current?.(),ge.current=void 0,G.current=!1},"clearSuppressedClick");(0,y.useLayoutEffect)(()=>()=>{R.cancel(),ne(),He.current!==void 0&&clearTimeout(He.current),ee.current!==void 0&&clearTimeout(ee.current)},[R]),(0,y.useLayoutEffect)(()=>{R.cancel(),ne()},[R,r.layout.expanded,U]),(0,y.useEffect)(()=>{if(xe(void 0),q===void 0)return;l.current?.focus();let s=o(f=>{f.key==="Escape"&&ce(void 0)},"onKey");return document.addEventListener("keydown",s),()=>document.removeEventListener("keydown",s)},[q]),(0,y.useEffect)(()=>{if(!Le||q!==void 0)return;let s=o(f=>{f.key==="Escape"&&(f.stopPropagation(),we(!1))},"onKey");return document.addEventListener("keydown",s,{capture:!0}),()=>document.removeEventListener("keydown",s,{capture:!0})},[Le,q]),(0,y.useEffect)(()=>{q!==void 0&&k===void 0&&ce(void 0)},[q,k]),(0,y.useEffect)(()=>{if(r.layout.expanded&&q!==void 0)return e.watchPanel(q)},[r.layout.expanded,q]),(0,y.useEffect)(()=>{let s=o(()=>{if(a.current===null)return;let f=Pt(a.current);u(x=>x.css===f.css?x:f)},"updateTheme");return s(),Et(s)},[]),(0,y.useEffect)(()=>{if(S===void 0)return;let s=setTimeout(()=>F(void 0),4e3);return()=>clearTimeout(s)},[S]),(0,y.useEffect)(()=>{let s=!0,f=o(async b=>{try{let w=await e.checkUpdate(b);s&&ye(w)}catch{}},"load");f(!1);let x=setInterval(()=>{f(!1)},1800*1e3);return()=>{s=!1,clearInterval(x)}},[e]);let fr=o(async s=>{$(!0),De(void 0);try{ye(await e.checkUpdate(s))}catch(f){De(f instanceof Error?f.message:String(f))}finally{$(!1)}},"checkUpdate"),mr=o(async()=>{$(!0),De(void 0);let s=await e.applyUpdate();s.update!==void 0&&ye(s.update),s.ok||De(n("update.applyFailed",{error:s.error??"unknown"})),$(!1)},"applyUpdate"),ot=o((s,f,x=!1)=>{let b=x?Be.insert(s):Be.fill(s,f);return b==="unavailable"?(navigator.clipboard?.writeText(s).catch(()=>{}),F(n("new.unavailable")),!1):(b==="filled"&&f&&F(n("new.filled")),!0)},"ask"),gr=r.panels.some(qt),Oe=m.width>0&&m.height>0,Nt=r.layout.ball??(Oe?et(m.width,m.height):{x:C,y:C}),Rt=r.layout.ballEdge!==void 0?r.layout.ballEdge:Oe?yt(Nt,m.width,m.height,m.controls):null;(0,y.useEffect)(()=>{Oe&&r.layout.ballEdge===void 0&&e.setLayout({ballEdge:Rt})},[Oe,r.layout.ballEdge,Rt]);let Ae=T===void 0?Rt:yt(T,m.width,m.height,m.controls),fe=Oe?Jt(T??Nt,Ae,m.width,m.height,m.controls):T??Nt,yr=Math.max(120,m.width-Je*2),br=Math.min(pe??r.layout.width,yr),an=r.layout.dockHeight??Math.min(560,Math.max(be,m.height-Je*2)),vr=fe.y+I/2-tn,on=m.height-Je-vr,dn=on>=be?Math.max(be,Math.min(an,on)):an,je=Q??r.layout.dockHeight,oe=br,Me=Je,xr=r.layout.dock??Sa(fe,oe,m,dn),K=at(_??xr,oe,m,_===void 0&&r.layout.dock===null?dn:je??be,Me),sn=Math.max(I,m.height-K.y-Me),ln=je===void 0?void 0:Math.min(je,sn),cn=ln??sn;(0,y.useEffect)(()=>{if(!Oe||T!==void 0||_!==void 0||v)return;let s={};(r.layout.ball===null||r.layout.ball.x!==fe.x||r.layout.ball.y!==fe.y)&&(s.ball=fe),r.layout.expanded&&r.layout.dock!==null&&(r.layout.dock.x!==K.x||r.layout.dock.y!==K.y)&&(s.dock=K),Object.keys(s).length>0&&e.setLayout(s)},[Oe,T,_,v,r.layout.ball,r.layout.dock,r.layout.expanded,fe.x,fe.y,K.x,K.y]);let pn=r.layout.expanded?{x:K.x+oe-or-nn,y:K.y+ir}:fe,Ze=r.layout.expanded?null:Ae,wr=Ze==="right"?180:Ze==="top"?90:Ze==="bottom"?-90:0,un=(0,p.jsx)("div",{className:`dshpad-star-anchor${Ze===null?"":" is-arrow"}`,style:{left:pn.x,top:pn.y},"aria-hidden":"true",children:(0,p.jsx)("svg",{viewBox:"0 0 28 28",width:"28",height:"28",focusable:"false",children:Ze===null?(0,p.jsx)("path",{d:rr}):(0,p.jsx)("path",{d:"M10.5 8.5L16 14L10.5 19.5",transform:`rotate(${wr} 14 14)`})})}),kr={left:K.x,top:K.y,width:oe,height:ln,maxHeight:cn},Lt=!r.embeddedMode&&r.layout.expanded&&K.x+oe>=m.width-Je-2?Math.round(oe)+12:0;(0,y.useEffect)(()=>{let s=document.documentElement;s.classList.toggle("dshpad-reserve",Lt>0),s.style.setProperty("--dshpad-reserve",`${Lt}px`)},[Lt]),(0,y.useEffect)(()=>()=>{document.documentElement.classList.remove("dshpad-reserve"),document.documentElement.style.removeProperty("--dshpad-reserve")},[]);let Tt=o(s=>{E(e.setTree(s))},"commitTree"),hn=o(()=>{let s=e.getSnapshot();return Ke(s.layout.tree,s.panels.map(f=>f.id))},"currentTree"),fn=o((s,f)=>{let x=d.current;x!==null&&(x.style.pointerEvents="none");let b=document.elementFromPoint(s,f);x!==null&&(x.style.pointerEvents="");let w=b instanceof Element?b.closest("[data-panel-id]"):null;if(w===null)return;let L=w.getAttribute("data-panel-id");if(!(L===null||L===""))return{id:L,rect:w.getBoundingClientRect()}},"cardAt"),Pr=o((s,f)=>{if(f.button!==0)return;let x=f.clientX,b=f.clientY,w=!1,L=o(P=>{if(!w&&Math.hypot(P.clientX-x,P.clientY-b)<=$e)return;w||P.preventDefault(),w=!0;let D=fn(P.clientX,P.clientY),ie=D!==void 0&&D.id!==s?D.id:void 0,de=ie===void 0||D===void 0?void 0:Wt(D.rect,P.clientX,P.clientY);le({id:s,x:P.clientX,y:P.clientY,target:ie,...de===void 0?{}:{zone:de},blank:D===void 0})},"move"),Y=o(P=>{P.preventDefault(),P.stopPropagation(),P.stopImmediatePropagation()},"suppressClick"),V=o(P=>{let D=fn(P.clientX,P.clientY);if(le(void 0),!w)return;ne(),document.addEventListener("click",Y,{capture:!0,once:!0}),ge.current=()=>document.removeEventListener("click",Y,!0),me.current=setTimeout(ne,160);let ie=hn();ie!==null&&(D===void 0?Tt(Ln(ie,s)):D.id!==s&&Tt(Nn(ie,s,D.id,Wt(D.rect,P.clientX,P.clientY))))},"finish");R.start(f,{move:L,end:V,cancel:o(()=>le(void 0),"cancel")})},"startCardDrag"),Er=o((s,f,x)=>{if(x.button!==0||(x.preventDefault(),x.stopPropagation(),g===null))return;let b=g,w=An(b,s),L=x.currentTarget.parentElement;if(w===null||w.kind!=="split"||w.dir!=="row"||L===null||f+1>=w.children.length)return;let Y=L.getBoundingClientRect(),V=tr*(w.children.length-1),P=Math.max(1,Y.width-V),D=$t(w),ie=D.reduce((Ht,xn)=>Ht+xn,0),de=(D[f]??1)+(D[f+1]??1),dt=(D[f]??1)/ie*P,qe=de/ie*P,vn=Math.min(nr,qe/2),Ir=Math.max(vn,qe-nr),_r=x.clientX,Dt=b;R.cancel(),ue(!0);let Or=o(Ht=>{let wn=Ue(dt+Ht.clientX-_r,vn,Ir)/P*ie,Fr=D.map((zt,kn)=>kn===f?wn:kn===f+1?de-wn:zt);Dt=Bt(b,s,Fr),E(Ke(Dt,e.getSnapshot().panels.map(zt=>zt.id)))},"move");R.start(x,{move:Or,end:o(()=>{ue(!1),Tt(Dt)},"end"),cancel:o(()=>{ue(!1),E(hn())},"cancel")})},"startSplit"),Mr=o(()=>{if(v)return;R.cancel();let s,f;if(r.layout.dock===null)s=Ae,f=fe;else{let x=a.current?.querySelector(".dshpad-collapse")?.getBoundingClientRect(),b=x===void 0?{x:K.x+oe-dr,y:K.y+tn}:{x:x.left+x.width/2,y:x.top+x.height/2},w={x:b.x-I/2,y:b.y-I/2};s=null,f=tt(w,m.width,m.height,m.controls)}ee.current!==void 0&&(clearTimeout(ee.current),ee.current=void 0),ae({point:f,edge:s,mode:"closing"}),M(!0),He.current=setTimeout(()=>{M(!1),ae(void 0),e.setLayout({expanded:!1,ball:f,ballEdge:s})},160)},"collapse"),mn=o(s=>{ee.current!==void 0&&clearTimeout(ee.current),ae({point:s,edge:Ae,mode:"opening"}),e.setLayout({expanded:!0,...Ae===null?{}:{dock:null}}),ee.current=setTimeout(()=>{ae(void 0),ee.current=void 0},200)},"openFromBall"),Sr=o(s=>{if(s.button!==0)return;s.preventDefault();let f=s.clientX,x=s.clientY,b=fe,w=!1,L=b,Y=o(P=>{!w&&Math.hypot(P.clientX-f,P.clientY-x)<$e||(w=!0,L=tt({x:b.x+P.clientX-f,y:b.y+P.clientY-x},m.width,m.height,m.controls),A(L))},"move"),V=o(()=>{if(!w){A(void 0),mn(b);return}let P=yt(L,m.width,m.height,m.controls),D=Jt(L,P,m.width,m.height,m.controls);A(void 0),e.setLayout({ball:D,ballEdge:P,dock:null})},"up");R.start(s,{move:Y,end:V,cancel:o(()=>A(void 0),"cancel")})},"onBallPointerDown"),Nr=o(s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),mn(fe))},"onBallKey"),gn=o((s,f)=>{let x=K,b=oe,w=i.current?.getBoundingClientRect().height??be,L=Ue(Math.round(w),I,Math.max(I,m.height-Me*2)),Y=!1,V=x,P=o(de=>{!Y&&Math.hypot(de.clientX-s,de.clientY-f)<$e||(Y||(Y=!0,z(L),te(b)),V=at({x:x.x+de.clientX-s,y:x.y+de.clientY-f},b,m,L,Me),N(V))},"move"),D=o(()=>{N(void 0),z(void 0),te(void 0)},"cancel");return{move:P,end:o(()=>{D(),Y&&e.setLayout({dock:V,dockHeight:L,width:b})},"end"),cancel:D}},"dockMove"),Rr=o(s=>{s.button===0&&s.target.closest("button")===null&&(s.preventDefault(),R.start(s,gn(s.clientX,s.clientY)))},"onHeadPointerDown"),Lr=o(s=>{if(s.button!==0)return;s.stopPropagation(),R.cancel(),ne();let f=s.clientX,x=s.clientY,b=gn(f,x),w=!1,L=!1,Y=setTimeout(()=>{w=!0},260);R.start(s,{move:o(V=>{let P=Math.hypot(V.clientX-f,V.clientY-x);!L&&P<(w?$e:8)||(L=!0,b.move(V))},"move"),end:o(()=>{clearTimeout(Y),b.end(),L&&(G.current=!0,me.current=setTimeout(ne,500))},"end"),cancel:o(()=>{clearTimeout(Y),b.cancel(),G.current=!0,me.current=setTimeout(ne,500)},"cancel")})},"onCollapsePointerDown"),Tr=o(()=>{if(G.current){G.current=!1;return}Mr()},"onCollapseClick"),Ar=o(s=>{if(s.button!==0)return;s.preventDefault(),s.stopPropagation();let f=s.clientX,x=oe,b=K.x+x,w=Math.max(I,Math.min(Kt,b-Me)),L=Math.min(jt,w),Y=!1,V=x,P=K,D=o(de=>{!Y&&Math.abs(de.clientX-f)<$e||(Y=!0,V=Math.round(Ue(x+(f-de.clientX),L,w)),P=at({x:Math.round(b-V),y:K.y},V,m,je??cn,Me),te(V),N(P))},"move"),ie=o(()=>{te(void 0),N(void 0)},"cancel");R.start(s,{move:D,end:o(()=>{ie(),Y&&e.setLayout({width:V,dock:P})},"end"),cancel:ie})},"onResizePointerDown"),Cr=o(s=>{if(s.button!==0)return;s.preventDefault();let f=s.clientY,x=i.current?.getBoundingClientRect().height??je??be,b=Math.min(K.y+x,m.height-Me),w=K.y,L=Gt(K.x,oe,m,Me),Y=Math.max(L,b-Math.min(be,x)),V=!1,P=b-w,D=K,ie=o(dt=>{if(!V&&Math.abs(dt.clientY-f)<$e)return;V=!0;let qe=Math.round(Ue(w+dt.clientY-f,L,Y));P=Math.round(b-qe),D={x:K.x,y:qe},te(oe),z(P),N(D)},"move"),de=o(()=>{z(void 0),te(void 0),N(void 0)},"cancel");R.start(s,{move:ie,end:o(()=>{de(),V&&e.setLayout({dockHeight:P,dock:D,width:oe})},"end"),cancel:de})},"onTopEdgePointerDown"),Dr=o(s=>{if(s.button!==0)return;s.preventDefault();let f=s.clientY,x=i.current?.getBoundingClientRect().height??je??be,b=Math.max(I,m.height-K.y-Me),w=!1,L=x,Y=K,V=o(D=>{!w&&Math.abs(D.clientY-f)<$e||(w=!0,L=Math.round(Ue(x+D.clientY-f,Math.min(be,b),b)),Y=at(K,oe,m,L,Me),te(oe),z(L),N(Y))},"move"),P=o(()=>{z(void 0),te(void 0),N(void 0)},"cancel");R.start(s,{move:V,end:o(()=>{P(),w&&e.setLayout({dockHeight:L,dock:Y,width:oe})},"end"),cancel:P})},"onBottomEdgePointerDown"),At=o((s,f)=>{if(s.kind==="leaf"){let b=he.get(s.id);return b===void 0?null:(0,p.jsx)(Re,{resetKey:b.version,title:b.definition.title,t:n,children:(0,p.jsx)(kt,{view:b,client:e,theme:h,lang:Pe,t:n,clockActive:U,fresh:r.fresh===b.id,dragging:B?.id===b.id,dropTarget:B?.target===b.id,dropZone:B?.target===b.id?B.zone:void 0,onAsk:(w,L)=>{ot(w,L)},onExpand:()=>ce(b.id),onDragStart:w=>Pr(b.id,w)})},s.id)}let x=f.join(".")||"root";return s.dir==="col"?(0,p.jsx)("div",{className:"dshpad-split is-col",children:s.children.map((b,w)=>(0,p.jsx)("div",{className:"dshpad-pane",children:At(b,[...f,w])},`${x}.${w}`))},x):(0,p.jsx)("div",{className:"dshpad-split is-row",style:{gridTemplateColumns:Cn(s,tr)},children:s.children.map((b,w)=>(0,p.jsxs)(y.Fragment,{children:[w>0?(0,p.jsx)("div",{className:"dshpad-splitter",role:"separator","aria-orientation":"vertical",title:n("dock.split"),onPointerDown:L=>Er(f,w-1,L)}):null,(0,p.jsx)("div",{className:"dshpad-pane",children:At(b,[...f,w])})]},`${x}.${w}`))},x)},"renderNode");if(!r.layout.expanded)return(0,p.jsxs)("div",{className:"dshpad-root","data-mode":h.mode,ref:a,children:[(0,p.jsx)("div",{id:"dshpad-ball",className:`dshpad-ball${T!==void 0?" is-dragging":""}${Ae===null?"":` is-edge is-${Ae}`}`,"data-edge":Ae??void 0,style:{left:fe.x,top:fe.y},role:"button",tabIndex:0,title:gr?n("capsule.attention"):`${n("dock.open")} \xB7 ${n("dock.ballHint")}`,"aria-label":n("dock.open"),onPointerDown:Sr,onKeyDown:Nr,children:(0,p.jsx)(ar,{edge:Ae})}),un,T!==void 0?(0,p.jsx)("div",{className:"dshpad-drag-shield","aria-hidden":"true"}):null]});let Hr=(0,p.jsx)("button",{type:"button",className:"dshpad-collapse",title:`${n("dock.collapse")} \xB7 ${n("dock.holdDrag")}`,"aria-label":n("dock.collapse"),disabled:v,onClick:Tr,onPointerDown:Lr,onContextMenu:s=>s.preventDefault(),children:(0,p.jsx)("svg",{className:"dshpad-collapse-star",viewBox:"0 0 28 28",width:"28",height:"28","aria-hidden":"true",focusable:"false",children:(0,p.jsx)("path",{d:rr})})}),zr=["empty.example1","empty.example2","empty.example3"],it=B===void 0?void 0:he.get(B.id),yn=B===void 0?void 0:B.target!==void 0&&B.zone!==void 0?n(Mt[B.zone]):B.blank?n(Mt.root):n(Mt.hint),Ct=k?(0,p.jsx)("div",{className:"dshpad-focus",role:"dialog","aria-modal":"true","aria-label":k.definition.title,onClick:s=>{s.target===s.currentTarget&&ce(void 0)},children:(0,p.jsxs)("div",{className:"dshpad-focus-panel",ref:l,tabIndex:-1,children:[(0,p.jsxs)("header",{className:"dshpad-focus-head",children:[k.definition.icon?(0,p.jsx)("span",{className:"dshpad-card-icon",children:k.definition.icon}):null,(0,p.jsx)("span",{className:"dshpad-focus-title",children:k.definition.title}),(0,p.jsx)("button",{type:"button",className:"dshpad-icon-btn","aria-label":n("card.close"),title:n("card.close"),onClick:()=>ce(void 0),children:rt.close})]}),(0,p.jsxs)(Re,{resetKey:k.version,title:k.definition.title,t:n,children:[mt(k.definition,k.data)?(0,p.jsx)("p",{className:"dshpad-card-note",children:n("card.firstData")}):(0,p.jsx)(vt,{view:k,histories:()=>e.historiesOf(k.id),theme:h,lang:Pe,onRefresh:()=>{e.act({op:"refresh",panelId:k.id})},onAsk:s=>{ot(s,!1)},onRun:(s,f,x)=>e.run(k.id,s,f,x),onScriptError:xe,onEscape:()=>ce(void 0),resizeLabel:n("card.resize"),resizable:!1}),j?(0,p.jsx)("p",{className:"dshpad-card-note is-alert",children:j.split(`
`)[0]}):null]})]})}):null,bn=Ct;if(Ct&&typeof document<"u"&&document.body)try{let s=require("react-dom");typeof s?.createPortal=="function"&&(bn=s.createPortal(Ct,document.body))}catch{}return(0,p.jsxs)("div",{className:"dshpad-root","data-mode":h.mode,ref:a,children:[(0,p.jsxs)("aside",{ref:i,className:`dshpad-dock${oe<160?" is-narrow":""}${_!==void 0?" is-moving":""}${v?" is-closing":""}`,style:kr,"aria-label":n("dock.title"),children:[(0,p.jsx)("div",{className:"dshpad-dock-edge is-top",role:"separator","aria-orientation":"horizontal",title:n("dock.resizeHeight"),onPointerDown:Cr,onDoubleClick:()=>{z(void 0),e.setDockHeight(void 0)}}),(0,p.jsx)("div",{className:"dshpad-resize",title:n("dock.resize"),onPointerDown:Ar}),(0,p.jsxs)("header",{className:"dshpad-dock-head",title:n("dock.move"),onPointerDown:Rr,children:[(0,p.jsx)("span",{className:"dshpad-grip","aria-hidden":"true"}),(0,p.jsx)("span",{className:"dshpad-spacer"}),(0,p.jsx)("button",{type:"button",className:"dshpad-icon-btn",title:n("dock.newPanel"),"aria-label":n("dock.newPanel"),onClick:()=>{ot(n("new.prefix"),!1,!0)},children:rt.plus}),(0,p.jsx)("button",{type:"button",className:"dshpad-icon-btn",title:n("dock.refreshAll"),"aria-label":n("dock.refreshAll"),disabled:r.panels.length===0,onClick:()=>{for(let s of r.panels)e.act({op:"refresh",panelId:s.id})},children:rt.refresh}),W?.available===!0?(0,p.jsx)("button",{type:"button",className:"dshpad-icon-btn dshpad-update-btn",title:n("update.tooltip"),"aria-label":n("update.tooltip"),onClick:()=>we(s=>!s),children:rt.download}):null,Hr]}),Le?(0,p.jsxs)("section",{className:"dshpad-update",role:"dialog","aria-label":n("update.title"),children:[(0,p.jsxs)("div",{className:"dshpad-update-head",children:[(0,p.jsx)("strong",{children:W?.available?n("update.available"):n("update.title")}),(0,p.jsx)("button",{type:"button",className:"dshpad-update-close",title:n("common.close"),"aria-label":n("common.close"),onClick:()=>we(!1),children:rt.close})]}),W===void 0?(0,p.jsx)("p",{className:"dshpad-update-text",children:n("update.unavailable")}):W.applied!==void 0?(0,p.jsx)("p",{className:"dshpad-update-text is-ok",children:n("update.applied",{version:W.applied})}):W.reason==="disabled"?(0,p.jsx)("p",{className:"dshpad-update-text",children:n("update.disabled")}):W.reason==="error"?(0,p.jsx)("p",{className:"dshpad-update-text is-error",children:n("update.failed",{error:W.error??""})}):W.available?(0,p.jsxs)(p.Fragment,{children:[(0,p.jsxs)("p",{className:"dshpad-update-text",children:[n("update.current",{current:W.current}),W.latest===void 0?"":` \u2192 ${n("update.latest",{latest:W.latest})}`]}),W.reason==="source"?(0,p.jsx)("p",{className:"dshpad-update-text",children:n("update.source")}):null]}):(0,p.jsx)("p",{className:"dshpad-update-text",children:n("update.upToDate",{version:W.current})}),Ce===void 0?null:(0,p.jsx)("p",{className:"dshpad-update-text is-error",children:Ce}),(0,p.jsxs)("div",{className:"dshpad-update-actions",children:[W?.available===!0&&W.canApply?(0,p.jsx)("button",{type:"button",className:"dshpad-update-primary",disabled:ke,onClick:()=>{mr()},children:n(ke?"update.applying":"update.apply")}):(0,p.jsx)("button",{type:"button",className:"dshpad-update-secondary",disabled:ke,onClick:()=>{fr(!0)},children:n(ke?"update.checking":"update.check")}),W?.url===void 0?null:(0,p.jsx)("a",{className:"dshpad-update-link",href:W.url,target:"_blank",rel:"noreferrer",children:n("update.release")}),(0,p.jsx)("button",{type:"button",className:"dshpad-update-secondary",onClick:()=>we(!1),children:n("update.later")})]})]}):null,r.connected?null:(0,p.jsx)("p",{className:"dshpad-banner",role:"status",children:r.connectionError===void 0?n(r.loaded?"dock.offline":"dock.connecting"):n("dock.connectionFailed",{error:r.connectionError})}),S?(0,p.jsx)("p",{className:"dshpad-banner",children:S}):null,(0,p.jsx)("div",{className:"dshpad-list",children:r.loaded&&r.panels.length===0?(0,p.jsxs)("div",{className:"dshpad-empty",children:[(0,p.jsx)("p",{className:"dshpad-empty-title",children:n("empty.title")}),(0,p.jsx)("p",{children:n("empty.body")}),zr.map(s=>(0,p.jsx)("button",{type:"button",className:"dshpad-example",onClick:()=>ot(n(s),!1),children:n(s)},s))]}):(0,p.jsxs)("div",{className:"dshpad-rows",children:[g===null?null:At(g,[]),B?.blank?(0,p.jsx)("div",{className:"dshpad-root-drop",children:n(Mt.root)}):null]})}),(0,p.jsx)("div",{className:"dshpad-dock-foot",role:"separator","aria-orientation":"horizontal",title:n("dock.resizeHeight"),onPointerDown:Dr,onDoubleClick:()=>{z(void 0),e.setDockHeight(void 0)}})]}),O===void 0?null:(0,p.jsx)("div",{className:`dshpad-ball-transition is-${O.mode}`,style:{left:O.point.x,top:O.point.y},"aria-hidden":"true",children:(0,p.jsx)(ar,{edge:O.edge})}),un,_!==void 0?(0,p.jsx)("div",{className:"dshpad-drag-shield","aria-hidden":"true"}):null,Q!==void 0&&_===void 0?(0,p.jsx)("div",{className:"dshpad-drag-shield","aria-hidden":"true"}):null,J?(0,p.jsx)("div",{className:"dshpad-drag-shield is-splitting","aria-hidden":"true"}):null,B!==void 0?(0,p.jsx)("div",{className:"dshpad-drag-shield",ref:d,"aria-hidden":"true"}):null,B!==void 0&&it!==void 0?(0,p.jsxs)("div",{className:"dshpad-drag-ghost",style:{left:B.x+12,top:B.y+12},children:[it.definition.icon?(0,p.jsx)("span",{children:it.definition.icon}):null,(0,p.jsx)("span",{className:"dshpad-drag-name",children:it.definition.title}),yn===void 0?null:(0,p.jsx)("span",{className:"dshpad-drag-hint",children:yn})]}):null,bn]})},"Dock")}o(sr,"createDock");var lr={"dock.title":"\u9762\u677F","dock.open":"\u5C55\u5F00\u9762\u677F","dock.ballHint":"\u62D6\u5230\u5C4F\u5E55\u4EFB\u610F\u4F4D\u7F6E\uFF0C\u9760\u8FD1\u56DB\u8FB9\u4F1A\u81EA\u52A8\u5438\u9644","dock.collapse":"\u6536\u8D77\u6210\u60AC\u6D6E\u7403","dock.holdDrag":"\u957F\u6309\u62D6\u52A8\u9762\u677F","dock.new":"\u7528 AI \u65B0\u5EFA\u9762\u677F","dock.refreshAll":"\u5168\u90E8\u5237\u65B0","dock.offline":"\u548C dsh \u7684\u8FDE\u63A5\u65AD\u5F00\u4E86\uFF0C\u6B63\u5728\u91CD\u8FDE\u2026","dock.connecting":"\u6B63\u5728\u8FDE\u63A5\u9762\u677F\u6570\u636E\u2026","dock.connectionFailed":"\u9762\u677F\u8FDE\u63A5\u5931\u8D25\uFF0C\u6B63\u5728\u91CD\u8BD5\uFF1A{error}","render.failed":"\u9762\u677F\u663E\u793A\u6682\u65F6\u51FA\u9519","render.retry":"\u91CD\u65B0\u663E\u793A","render.details":"\u9519\u8BEF\u8BE6\u60C5","dock.resize":"\u62D6\u52A8\u8C03\u6574\u5BBD\u5EA6","dock.move":"\u62D6\u52A8\u7A97\u53E3\u5230\u4EFB\u610F\u4F4D\u7F6E","dock.resizeHeight":"\u62D6\u52A8\u4E0A\u4E0B\u8FB9\u7F18\u8C03\u6574\u9AD8\u5EA6\uFF0C\u53CC\u51FB\u6062\u590D\u81EA\u52A8","drop.left":"\u653E\u5230\u5DE6\u4FA7","drop.right":"\u653E\u5230\u53F3\u4FA7","drop.top":"\u653E\u5230\u4E0A\u65B9","drop.bottom":"\u653E\u5230\u4E0B\u65B9","drop.center":"\u4EA4\u6362\u4F4D\u7F6E","drop.root":"\u79FB\u5230\u672B\u5C3E\uFF08\u6574\u884C\uFF09","drop.hint":"\u62D6\u5230\u5361\u7247\u8FB9\u7F18\u53EF\u5206\u680F","capsule.label":"\u9762\u677F {count}","capsule.attention":"\u6709\u9762\u677F\u9700\u8981\u5904\u7406","empty.title":"\u8FD8\u6CA1\u6709\u9762\u677F","empty.body":"\u5728\u5BF9\u8BDD\u91CC\u544A\u8BC9 AI \u4F60\u60F3\u76EF\u7740\u4EC0\u4E48\uFF0C\u5B83\u4F1A\u505A\u6210\u4E00\u5F20\u9762\u677F\u653E\u5728\u8FD9\u91CC\u3002","empty.example1":"\u505A\u4E00\u4E2A\u89C2\u5BDF\u8FD9\u53F0\u670D\u52A1\u5668\u6027\u80FD\u7684\u9762\u677F\uFF1ACPU\u3001\u5185\u5B58\u3001\u78C1\u76D8\u3001\u8D1F\u8F7D\uFF0C\u6BCF 3 \u79D2\u5237\u65B0","empty.example2":"\u505A\u4E00\u4E2A\u9762\u677F\u663E\u793A\u6211\u7684 DeepSeek API \u8D26\u6237\u4F59\u989D","empty.example3":"\u505A\u4E00\u4E2A\u9762\u677F\u76EF\u7740 deepseek-ai/deepseek-harness \u7684\u6700\u65B0 release \u548C star \u6570","new.prefix":"\u7528 dsh-pad \u7684 pad_create \u521B\u5EFA\u4E00\u5F20\u81EA\u5B9A\u4E49\u60AC\u6D6E\u9762\u677F\uFF1A\u5148\u8C03 pad_guide \u9009\u7248\u5F0F\u548C\u914D\u65B9\uFF0C\u518D\u6309\u91CC\u9762\u7684\u786C\u89C4\u5219\u6765\u5199\u3002\u9700\u6C42\uFF1A","new.unavailable":"\u6CA1\u627E\u5230\u5BF9\u8BDD\u8F93\u5165\u6846\uFF0C\u5185\u5BB9\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F\u3002","new.filled":"\u5DF2\u586B\u5165\u8F93\u5165\u6846\uFF0C\u6309\u56DE\u8F66\u53D1\u7ED9 AI\u3002","whale.add":"\u6DFB\u52A0\u9762\u677F","whale.addTitle":"\u6DFB\u52A0\u81EA\u5B9A\u4E49\u9762\u677F","whale.close":"\u5173\u95ED","whale.hide":"\u4ECE\u4FA7\u680F\u79FB\u9664","whale.restore":"\u6062\u590D\uFF1A{title}","whale.prompt":"\u60F3\u521B\u5EFA\u4EC0\u4E48\u9762\u677F\uFF1F","whale.draft":"\u653E\u5165\u5BF9\u8BDD","whale.unavailable":"\u8F93\u5165\u6846\u5C1A\u672A\u5C31\u7EEA\uFF0C\u8BF7\u56DE\u5230\u9CB8\u9C7C\u5A18\u5BF9\u8BDD\u91CD\u8BD5\u3002","whale.filled":"\u5DF2\u653E\u5165\u8F93\u5165\u6846\uFF0C\u68C0\u67E5\u540E\u53D1\u9001\u3002","card.refresh":"\u5237\u65B0","card.resize":"\u62D6\u52A8\u8C03\u6574\u9AD8\u5EA6\uFF0C\u53CC\u51FB\u6062\u590D\u81EA\u52A8","card.fold":"\u6298\u53E0","card.unfold":"\u5C55\u5F00","card.more":"\u66F4\u591A\u64CD\u4F5C","card.moveUp":"\u4E0A\u79FB","card.moveDown":"\u4E0B\u79FB","card.undo":"\u64A4\u9500\u4E0A\u6B21\u4FEE\u6539","card.edit":"\u8BA9 AI \u4FEE\u6539\u2026","card.expand":"\u653E\u5927\u67E5\u770B","card.close":"\u5173\u95ED","dock.newPanel":"\u521B\u5EFA\u4E00\u4E2A\u9762\u677F","dock.split":"\u62D6\u52A8\u8C03\u6574\u6BD4\u4F8B","dock.autoLayout":"\u81EA\u52A8\u6392\u5217\uFF08\u91CD\u7F6E\u5361\u7247\u4F4D\u7F6E\uFF09","dock.columns":"\u5E03\u5C40\uFF1A{n} \u5217","card.editPrompt":"\u4FEE\u6539\u60AC\u6D6E\u9762\u677F\u300C{title}\u300D\uFF08id: {id}\uFF09\uFF1A","card.delete":"\u5220\u9664\u9762\u677F","card.deleteAction":"\u5220\u9664","card.deleteCannotUndo":"\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\u3002","card.model":"\u9762\u677F\u6A21\u578B","card.drag":"\u62D6\u52A8\u5361\u7247\uFF08\u653E\u5230\u8FB9\u7F18\u5206\u680F\uFF0C\u653E\u5230\u4E2D\u95F4\u4EA4\u6362\uFF09","card.resizeWidth":"\u62D6\u52A8\u8C03\u6574\u5361\u7247\u5BBD\u5EA6","card.auto":"\u6062\u590D\u81EA\u52A8\u6392\u5217","card.span":"\u5360\u51E0\u5217","card.modelDefault":"\u8DDF\u968F\u9ED8\u8BA4","card.modelFollowDefault":"\u5168\u5C40\u9ED8\u8BA4\u6A21\u578B","card.modelLoading":"\u6B63\u5728\u8BFB\u53D6\u6A21\u578B\u5217\u8868\u2026","card.modelEmpty":"\u6CA1\u6709\u53EF\u7528\u7684\u6A21\u578B","card.modelSwitchFailed":"\u5207\u6362\u6A21\u578B\u5931\u8D25","card.modelLoadFailed":"\u8BFB\u53D6\u6A21\u578B\u5217\u8868\u5931\u8D25\uFF1A{error}","common.cancel":"\u53D6\u6D88","common.close":"\u5173\u95ED","card.deleteConfirm":"\u5220\u9664\u9762\u677F\u300C{title}\u300D\uFF1F","card.updated":"{ago}\u66F4\u65B0","card.waiting":"\u7B49\u5F85\u6570\u636E\u2026","card.firstData":"\u6B63\u5728\u8BFB\u53D6\u6570\u636E\u2026","card.agentEvery":"AI \u6BCF {every}\u5237\u65B0","card.agentRunning":"AI \u6B63\u5728\u5237\u65B0\u2026","card.agentFailed":"AI \u5237\u65B0\u5931\u8D25\uFF1A{error}","card.agentNext":"\u4E0B\u6B21 {time}","card.sourceError":"{id}\uFF1A{error}","update.title":"\u66F4\u65B0","update.tooltip":"\u68C0\u67E5\u66F4\u65B0","update.checking":"\u6B63\u5728\u68C0\u67E5\u2026","update.current":"\u5F53\u524D v{current}","update.latest":"\u6700\u65B0 v{latest}","update.available":"\u53D1\u73B0\u65B0\u7248\u672C","update.apply":"\u66F4\u65B0","update.release":"Release \u8BF4\u660E","update.later":"\u7A0D\u540E","update.check":"\u91CD\u65B0\u68C0\u67E5","update.applying":"\u6B63\u5728\u66F4\u65B0\u2026","update.upToDate":"\u5DF2\u662F\u6700\u65B0\u7248\u672C v{version}","update.source":"\u8FD9\u662F\u5F00\u53D1\u76EE\u5F55\u5B89\u88C5\uFF0C\u81EA\u52A8\u66F4\u65B0\u4E0D\u4F1A\u8986\u76D6\u6E90\u7801\uFF1B\u8BF7\u5728\u63D2\u4EF6\u76EE\u5F55\u6267\u884C git pull && npm run build\u3002","update.applied":"\u5DF2\u4E0B\u8F7D v{version}\uFF0C\u91CD\u542F dsh \u540E\u751F\u6548\u3002","update.failed":"\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A{error}","update.applyFailed":"\u66F4\u65B0\u5931\u8D25\uFF1A{error}","update.disabled":"\u81EA\u52A8\u68C0\u67E5\u66F4\u65B0\u5DF2\u5173\u95ED\uFF08updateCheck: false\uFF09","update.unavailable":"\u8FD8\u6CA1\u6709\u53EF\u7528\u7684\u66F4\u65B0\u4FE1\u606F","time.justNow":"\u521A\u521A","time.seconds":"{n} \u79D2\u524D","time.minutes":"{n} \u5206\u949F\u524D","time.hours":"{n} \u5C0F\u65F6\u524D","time.days":"{n} \u5929\u524D","every.minutes":"{n} \u5206\u949F","every.hours":"{n} \u5C0F\u65F6","every.days":"{n} \u5929"},cr={"dock.title":"Panels","dock.open":"Open panels","dock.ballHint":"Drag anywhere; it snaps to the nearest screen edge","dock.collapse":"Collapse to floating ball","dock.holdDrag":"Hold to drag the window","dock.new":"New panel with AI","dock.refreshAll":"Refresh all","dock.offline":"Lost connection to dsh, reconnecting\u2026","dock.connecting":"Connecting to panel data\u2026","dock.connectionFailed":"Panel connection failed, retrying: {error}","render.failed":"Panel display temporarily failed","render.retry":"Show again","render.details":"Error details","dock.resize":"Drag to resize","dock.move":"Drag the window anywhere","dock.resizeHeight":"Drag the top or bottom edge to resize, double-click for auto","drop.left":"Split left","drop.right":"Split right","drop.top":"Split above","drop.bottom":"Split below","drop.center":"Swap places","drop.root":"Move to the bottom","drop.hint":"Drop on a card edge to split","capsule.label":"Panels {count}","capsule.attention":"A panel needs attention","empty.title":"No panels yet","empty.body":"Tell the AI what you want to keep an eye on and it will build a panel here.","empty.example1":"Make a panel watching this server: CPU, memory, disk and load, refreshing every 3 seconds","empty.example2":"Make a panel showing my DeepSeek API balance","empty.example3":"Make a panel tracking the latest release and stars of deepseek-ai/deepseek-harness","new.prefix":"Create a custom floating panel with dsh-pad. Call pad_guide first to pick a layout and a recipe, then follow its hard rules. Requirements: ","new.unavailable":"No composer found. The text was copied to the clipboard.","new.filled":"Put into the composer. Press Enter to send it to the AI.","whale.add":"Add panel","whale.addTitle":"Add a custom panel","whale.close":"Close","whale.hide":"Remove from sidebar","whale.restore":"Restore: {title}","whale.prompt":"What should the new panel show?","whale.draft":"Add to draft","whale.unavailable":"Open the assistant conversation and try again.","whale.filled":"Added to your draft. Review and send.","card.refresh":"Refresh","card.resize":"Drag to resize, double-click for auto","card.fold":"Fold","card.unfold":"Unfold","card.more":"More actions","card.moveUp":"Move up","card.moveDown":"Move down","card.undo":"Undo last change","card.edit":"Ask AI to change\u2026","card.expand":"Expand","card.close":"Close","dock.newPanel":"Create a panel","dock.split":"Drag to resize columns","dock.autoLayout":"Auto arrange (reset card positions)","dock.columns":"Layout: {n} columns","card.editPrompt":'Change the floating panel "{title}" (id: {id}): ',"card.delete":"Delete panel","card.deleteAction":"Delete","card.deleteCannotUndo":"This cannot be undone.","card.model":"Panel model","card.drag":"Drag card (edge to split, centre to swap)","card.resizeWidth":"Drag to resize card width","card.auto":"Return to auto layout","card.span":"Columns","card.modelDefault":"Follow default","card.modelFollowDefault":"Global default","card.modelLoading":"Loading models\u2026","card.modelEmpty":"No models available","card.modelSwitchFailed":"Could not switch model","card.modelLoadFailed":"Could not load models: {error}","common.cancel":"Cancel","common.close":"Close","card.deleteConfirm":'Delete panel "{title}"?',"card.updated":"Updated {ago}","card.waiting":"Waiting for data\u2026","card.firstData":"Reading data\u2026","card.agentEvery":"AI refreshes every {every}","card.agentRunning":"AI is refreshing\u2026","card.agentFailed":"AI refresh failed: {error}","card.agentNext":"next {time}","card.sourceError":"{id}: {error}","update.title":"Update","update.tooltip":"Check for updates","update.checking":"Checking\u2026","update.current":"Current v{current}","update.latest":"Latest v{latest}","update.available":"Update available","update.apply":"Update","update.release":"Release notes","update.later":"Later","update.check":"Check again","update.applying":"Updating\u2026","update.upToDate":"Up to date (v{version})","update.source":"This is a source checkout; auto-update never overwrites it. Run git pull && npm run build in the plugin directory.","update.applied":"Downloaded v{version}. Restart dsh to apply.","update.failed":"Update check failed: {error}","update.applyFailed":"Update failed: {error}","update.disabled":"Update checks are off (updateCheck: false)","update.unavailable":"No update information yet","time.justNow":"just now","time.seconds":"{n}s ago","time.minutes":"{n}m ago","time.hours":"{n}h ago","time.days":"{n}d ago","every.minutes":"{n} min","every.hours":"{n} h","every.days":"{n} d"};var pr=`
.dshpad-root{position:fixed;top:0;right:0;width:0;height:0;z-index:9000;
  --dshpad-fg:var(--dsw-alias-label-primary,#1f2329);
  --dshpad-fg-2:var(--dsw-alias-label-secondary,#545a63);
  --dshpad-fg-3:var(--dsw-alias-label-tertiary,#8a9099);
  --dshpad-surface:var(--dsw-alias-bg-layer-1,#fff);
  --dshpad-hover:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));
  --dshpad-border:var(--dsw-alias-border-l1,rgba(0,0,0,.08));
  --dshpad-accent:var(--dsw-alias-brand-primary,#4d6bfe);
  --dshpad-danger:var(--dsw-alias-state-error-primary,#e5484d);
  --dshpad-warn:var(--dsw-alias-state-warn-primary,#d97706);
  --dshpad-ball-hi:color-mix(in srgb,var(--dshpad-surface) 90%,var(--dshpad-fg) 10%);
  --dshpad-card-tint:color-mix(in srgb,var(--dsw-alias-settings-card-fill,transparent) 55%,transparent);
  --dshpad-ease:cubic-bezier(.22,.8,.24,1);
  color:var(--dshpad-fg)}
/* When dsh's --dsw-* aliases do not resolve (or resolve to a light surface in
   a dark theme), every var() above lands on the light fallback and the dock
   turns white inside a dark app. The dock reports the mode it detected, and a
   dark mode gets a dark palette outright: a missing token must never be able to
   make a dark dock light. */
.dshpad-root[data-mode=dark]{
  --dshpad-fg:#e9e9ec;
  --dshpad-fg-2:#b7b9bf;
  --dshpad-fg-3:#8e9198;
  --dshpad-surface:#232326;
  --dshpad-hover:rgba(255,255,255,.08);
  --dshpad-border:rgba(255,255,255,.14);
  --dshpad-accent:#7c93ff;
  --dshpad-danger:#ff6369;
  --dshpad-warn:#f5a524;
  --dshpad-card-tint:rgba(255,255,255,.035)}
.dshpad-root svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.dshpad-root circle{fill:currentColor;stroke:none}
.dshpad-root button{font:inherit;color:inherit}
.dshpad-root.dshpad-recovery-root{width:min(340px,calc(100vw - 24px));height:auto;top:64px;right:12px}
.dshpad-recovery{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px;border-radius:12px;background:var(--dshpad-surface);color:var(--dshpad-fg);box-shadow:inset 0 0 0 1px var(--dshpad-border);font:13px/18px system-ui,sans-serif;pointer-events:auto}
.dshpad-recovery strong{flex-basis:100%;overflow-wrap:anywhere}
.dshpad-recovery button{padding:4px 8px;border:1px solid var(--dshpad-border);border-radius:6px;background:var(--dshpad-hover);cursor:pointer}
.dshpad-recovery details{width:100%;font-size:12px;color:var(--dshpad-fg-2)}
.dshpad-recovery pre{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}

.dshpad-root #dshpad-ball{position:fixed!important;display:grid;place-items:center;width:28px!important;height:28px!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;clip-path:none!important;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-app-region:no-drag;overflow:visible!important;
  opacity:1!important;pointer-events:auto!important}
.dshpad-root .dshpad-ball-disc{display:block;width:28px!important;height:28px!important;overflow:visible;filter:drop-shadow(0 5px 14px rgba(0,0,0,.24))}
.dshpad-root .dshpad-ball-disc .dshpad-ball-fill{fill:url(#dshpad-ball-surface)!important;fill-opacity:1;stroke:var(--dsw-alias-border-l1,var(--dshpad-border))!important;stroke-width:1!important;transition:stroke .15s}
.dshpad-root .dshpad-ball-disc .dshpad-ball-stop-a{stop-color:var(--dshpad-ball-hi)!important}
.dshpad-root .dshpad-ball-disc .dshpad-ball-stop-b{stop-color:var(--dshpad-surface)!important}
.dshpad-root #dshpad-ball:active,.dshpad-root #dshpad-ball.is-dragging{cursor:grabbing}
.dshpad-root #dshpad-ball:focus-visible{outline:none}
.dshpad-root #dshpad-ball:focus-visible .dshpad-ball-fill{stroke:var(--dshpad-fg)!important;stroke-width:2!important}

/* One visible star for both states: it stays exactly where the ball / the
   header button is, while the surface around it cross-fades. */
.dshpad-root .dshpad-star-anchor{position:fixed;display:grid;place-items:center;width:28px;height:28px;pointer-events:none!important;z-index:3;color:var(--dshpad-fg-2)}
.dshpad-root .dshpad-star-anchor *{pointer-events:none!important}
.dshpad-root .dshpad-star-anchor svg{display:block;width:28px!important;height:28px!important;overflow:visible}
.dshpad-root .dshpad-star-anchor path{fill:currentColor!important;stroke:none!important}
.dshpad-root .dshpad-star-anchor.is-arrow path{fill:none!important;stroke:currentColor!important;stroke-width:1.8!important}
.dshpad-root:has(#dshpad-ball:hover) .dshpad-star-anchor,
.dshpad-root:has(.dshpad-collapse:hover) .dshpad-star-anchor{color:var(--dshpad-fg)}
.dshpad-root .dshpad-ball-transition{position:fixed;display:grid;place-items:center;width:28px;height:28px;pointer-events:none;z-index:2}
.dshpad-root .dshpad-ball-transition.is-opening{animation:dshpad-ball-out .2s var(--dshpad-ease) forwards}

.dshpad-collapse{position:absolute!important;top:2px!important;right:9px!important;display:grid;place-items:center;width:28px!important;height:28px!important;min-width:0!important;min-height:0!important;padding:0!important;border:0!important;border-radius:9px!important;box-sizing:border-box!important;cursor:pointer;touch-action:none;user-select:none;pointer-events:auto!important;-webkit-app-region:no-drag;
  background:transparent!important;color:var(--dshpad-fg-2)!important;transition:background-color .18s}
.dshpad-collapse:disabled{pointer-events:none!important}
.dshpad-collapse:hover{background:var(--dshpad-hover)!important}
.dshpad-collapse svg{display:block;width:28px!important;height:28px!important}
.dshpad-collapse-star{visibility:hidden}

.dshpad-dock{position:fixed;left:8px;top:52px;max-height:calc(100vh - 16px);max-width:calc(100vw - 16px);pointer-events:auto;display:flex;flex-direction:column;
  background:color-mix(in srgb, var(--dshpad-surface) 88%, transparent);border:0;border-radius:var(--dsw-radius-xl,16px);box-shadow:var(--dsw-elevation-panel,0 8px 28px rgba(0,0,0,.14));
  -webkit-backdrop-filter:blur(26px) saturate(1.45);backdrop-filter:blur(26px) saturate(1.45);
  font-size:13px;line-height:18px;animation:dshpad-dock-in .18s var(--dshpad-ease)}
/* Corner-constrained docks can be narrower than a normal panel. Wrap their
   actions inside the safe area rather than overflowing into window buttons. */
.dshpad-dock.is-narrow{overflow:clip}
.dshpad-dock.is-narrow .dshpad-dock-head{height:auto;min-height:32px;flex-wrap:wrap;justify-content:flex-end}
.dshpad-dock.is-narrow .dshpad-grip,.dshpad-dock.is-narrow .dshpad-spacer{display:none}
.dshpad-dock.is-closing{animation:dshpad-dock-out .16s var(--dshpad-ease) forwards;pointer-events:none}
.dshpad-dock.is-closing .dshpad-collapse{pointer-events:none!important}
.dshpad-resize{position:absolute;left:-3px;top:16px;bottom:16px;width:7px;cursor:ew-resize;touch-action:none;z-index:2}
.dshpad-resize::after{content:"";position:absolute;left:3px;top:50%;width:2px;height:36px;margin-top:-18px;border-radius:1px;background:var(--dshpad-border);opacity:0;transition:opacity .15s}
.dshpad-resize:hover::after,.dshpad-resize:active::after{opacity:1}

.dshpad-dock-head{display:flex;align-items:center;gap:2px;height:32px;padding:0 42px 0 4px;flex:none;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.dshpad-dock.is-moving .dshpad-dock-head{cursor:grabbing}
.dshpad-grip{flex:none;width:10px;height:14px;margin-right:2px;color:var(--dshpad-fg-3);opacity:.5;
  background-image:radial-gradient(circle,currentColor 1px,transparent 1.2px);background-size:5px 5px;background-position:0 2px;transition:opacity .15s}
.dshpad-dock-head:hover .dshpad-grip{opacity:.9}
.dshpad-dock-edge{position:absolute;left:4px;right:102px;height:6px;z-index:3;cursor:ns-resize;touch-action:none}
.dshpad-dock-edge.is-top{top:0}
.dshpad-dock-edge::after{content:"";position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;border-radius:1px;background:var(--dshpad-border);opacity:0;transition:opacity .15s}
.dshpad-dock-edge:hover::after{opacity:.9}
.dshpad-dock-foot{flex:none;height:14px;display:grid;place-items:center;cursor:ns-resize;touch-action:none;user-select:none}
.dshpad-dock-foot::after{content:"";width:36px;height:3px;border-radius:2px;background:var(--dshpad-border);opacity:.75;transition:opacity .15s,background-color .15s}
.dshpad-dock-foot:hover::after{opacity:1;background:var(--dshpad-fg-3)}
.dshpad-spacer{flex:1}

.dshpad-icon-btn{flex:none;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dshpad-fg-2)!important;cursor:pointer;transition:background-color .15s,color .15s}
.dshpad-icon-btn:hover:not(:disabled),.dshpad-icon-btn.is-active{background:var(--dshpad-hover);color:var(--dshpad-fg)!important}
.dshpad-icon-btn:disabled{opacity:.4;cursor:default}
.dshpad-update{flex:none;margin:0 6px 5px;padding:8px 9px;border-radius:11px;background-color:var(--dshpad-surface);background-image:linear-gradient(var(--dshpad-card-tint),var(--dshpad-card-tint));
  box-shadow:inset 0 0 0 .5px var(--dshpad-border);font-size:12px}
.dshpad-update-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
.dshpad-update-close{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dshpad-fg-3);cursor:pointer}
.dshpad-update-close:hover{background:var(--dshpad-hover);color:var(--dshpad-fg)}
.dshpad-update-text{margin:5px 0 0;color:var(--dshpad-fg-2);line-height:1.45}
.dshpad-update-text.is-error{color:var(--dshpad-danger)}
.dshpad-update-text.is-ok{color:var(--dsw-alias-state-success-primary,#16a34a)}
.dshpad-update-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:7px}
.dshpad-update-primary{padding:4px 10px;border:0;border-radius:7px;background:var(--dshpad-accent);color:#fff;font-size:12px;cursor:pointer}
.dshpad-update-primary:disabled{opacity:.55;cursor:default}
.dshpad-update-secondary{padding:3px 8px;border:0;border-radius:7px;background:transparent;color:var(--dshpad-fg-2);font-size:12px;cursor:pointer}
.dshpad-update-secondary:hover{background:var(--dshpad-hover);color:var(--dshpad-fg)}
.dshpad-update-link{color:var(--dshpad-accent);text-decoration:none;font-size:12px}
.dshpad-update-link:hover{text-decoration:underline}
.dshpad-root :focus-visible{outline:2px solid var(--dshpad-accent);outline-offset:1px}

.dshpad-banner{margin:0 6px 4px;padding:4px 5px;border-radius:8px;background:var(--dsw-alias-state-warn-tertiary,rgba(217,119,6,.1));color:var(--dsw-alias-state-warn-label,var(--dshpad-fg));font-size:12px;flex:none}

.dshpad-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:1px 5px 6px;position:relative}
.dshpad-rows{display:flex;flex-direction:column;gap:4px;min-width:0}
.dshpad-split{min-width:0;min-height:0}
.dshpad-split.is-row{display:grid;align-items:stretch}
.dshpad-split.is-col{display:flex;flex-direction:column;gap:4px}
.dshpad-pane{display:flex;flex-direction:column;min-width:0;min-height:0}
.dshpad-pane>.dshpad-card{width:100%}
.dshpad-root-drop{display:grid;place-items:center;min-height:58px;margin-top:2px;border:1.5px dashed color-mix(in srgb,var(--dshpad-accent) 55%, transparent);border-radius:12px;background:color-mix(in srgb,var(--dshpad-accent) 8%, transparent);color:var(--dshpad-accent);font-size:12px;pointer-events:none}
.dshpad-splitter{position:relative;min-height:24px;cursor:col-resize;touch-action:none;z-index:1;border-radius:3px;background:transparent}
.dshpad-splitter::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:1px;transform:translateX(-50%);border-radius:1px;background:var(--dshpad-fg-3);opacity:.42;transition:background-color .15s,opacity .15s}
.dshpad-splitter:hover::before,.dshpad-splitter:active::before{background:var(--dshpad-fg-3);opacity:.68}

.dshpad-card{position:relative;min-width:0;border-radius:12px;background-color:var(--dshpad-surface);background-image:linear-gradient(var(--dshpad-card-tint),var(--dshpad-card-tint));box-shadow:inset 0 0 0 .5px var(--dsw-alias-settings-card-stroke,var(--dshpad-border));animation:dshpad-fade .24s ease-out}
.dshpad-card.is-dragging{opacity:.45}
.dshpad-card.is-drop-target{box-shadow:inset 0 0 0 2px var(--dshpad-accent),0 8px 24px rgba(0,0,0,.12)}
.dshpad-card.is-drop-left::after,.dshpad-card.is-drop-right::after,.dshpad-card.is-drop-top::after,.dshpad-card.is-drop-bottom::after,.dshpad-card.is-drop-center::after{content:"";position:absolute;z-index:3;pointer-events:none;border-radius:12px;background:color-mix(in srgb,var(--dshpad-accent) 14%, transparent)}
.dshpad-card.is-drop-left::after{inset:0 52% 0 0;border-right:2px solid var(--dshpad-accent);border-radius:12px 0 0 12px}
.dshpad-card.is-drop-right::after{inset:0 0 0 52%;border-left:2px solid var(--dshpad-accent);border-radius:0 12px 12px 0}
.dshpad-card.is-drop-top::after{inset:0 0 52% 0;border-bottom:2px solid var(--dshpad-accent);border-radius:12px 12px 0 0}
.dshpad-card.is-drop-bottom::after{inset:52% 0 0 0;border-top:2px solid var(--dshpad-accent);border-radius:0 0 12px 12px}
.dshpad-card.is-drop-center::after{inset:0;background:color-mix(in srgb,var(--dshpad-accent) 9%, transparent);box-shadow:inset 0 0 0 2px var(--dshpad-accent)}
.dshpad-card.is-fresh{animation:dshpad-flash 2.4s ease-out}
.dshpad-card-head{display:flex;align-items:center;gap:2px;height:38px;padding:0 3px;cursor:grab;touch-action:none}
.dshpad-card-head button{cursor:pointer}
.dshpad-card-grip{flex:none;display:grid;place-items:center;width:14px;height:28px;color:var(--dshpad-fg-3);opacity:.55;cursor:grab;touch-action:none;border-radius:5px}
.dshpad-card-grip:hover{opacity:1;background:var(--dshpad-hover)}
.dshpad-card-grip:active{cursor:grabbing}
.dshpad-card-grip svg{width:12px;height:12px;fill:currentColor;stroke:none}
.dshpad-card-title{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;height:28px;padding:0 4px;border:0;border-radius:8px;background:none;cursor:pointer;text-align:left;font-weight:600}
.dshpad-card-title:hover{background:var(--dshpad-hover)}
.dshpad-card-chevron{display:grid;color:var(--dshpad-fg-3);transition:transform .2s var(--dshpad-ease)}
.dshpad-card-chevron svg{width:12px;height:12px}
.dshpad-card.is-folded .dshpad-card-chevron{transform:rotate(-90deg)}
.dshpad-card-icon{flex:none;font-size:14px;line-height:1}
.dshpad-card-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshpad-card-meta{flex:none;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dshpad-fg-3);font-size:11px;font-variant-numeric:tabular-nums}
.dshpad-card-meta.is-alert{color:var(--dshpad-warn)}
.dshpad-card-actions{position:relative;flex:none;display:flex}
.dshpad-more{display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dshpad-fg-2)!important;cursor:pointer;transition:background-color .15s,color .15s}
.dshpad-more:hover{background:transparent;color:var(--dshpad-fg)!important}
.dshpad-more svg{width:14px;height:14px}
.dshpad-card-body{padding:0 6px 5px}
.dshpad-drag-shield{position:fixed;inset:0;z-index:99990;cursor:grabbing;background:transparent;touch-action:none;user-select:none}
.dshpad-drag-shield.is-splitting{cursor:col-resize}
.dshpad-drag-ghost{position:fixed;z-index:99999;display:flex;align-items:center;gap:6px;max-width:280px;padding:6px 9px;border-radius:9px;  background:color-mix(in srgb, var(--dsw-alias-button-floating-fill,var(--dshpad-surface)) 88%, transparent);
  -webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);
  box-shadow:var(--dsw-elevation-panel,0 6px 20px rgba(0,0,0,.16));color:var(--dshpad-fg);
  font-size:12px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.dshpad-drag-name{overflow:hidden;text-overflow:ellipsis}
.dshpad-drag-hint{flex:none;padding-left:6px;border-left:.5px solid var(--dshpad-border);color:var(--dshpad-fg-3);font-size:11px}
.dshpad-card-note{margin:3px 0 0;color:var(--dshpad-fg-3);font-size:11px;line-height:16px;overflow-wrap:anywhere}
.dshpad-card-note.is-alert{color:var(--dshpad-danger)}

.dshpad-confirm{margin:0 6px 5px;padding:6px 7px;border-radius:9px;background:var(--dsw-alias-state-error-tertiary,rgba(229,72,77,.1));box-shadow:inset 0 0 0 .5px rgba(229,72,77,.32);animation:dshpad-pop .14s ease-out}
.dshpad-confirm p{margin:0}
.dshpad-confirm-text{font-size:12px;line-height:16px;color:var(--dshpad-fg);overflow-wrap:anywhere}
.dshpad-confirm-hint{margin-top:2px;color:var(--dshpad-fg-3);font-size:11px;line-height:15px}
.dshpad-confirm-actions{display:flex;justify-content:flex-end;gap:4px;margin-top:6px}
.dshpad-confirm-actions button{height:24px;padding:0 9px;border:0;border-radius:7px;font-family:inherit;font-size:12px;cursor:pointer;transition:background-color .15s,filter .15s}
.dshpad-confirm-cancel{background:transparent;color:var(--dshpad-fg-2)!important}
.dshpad-confirm-cancel:hover{background:var(--dshpad-hover);color:var(--dshpad-fg)!important}
.dshpad-confirm-delete{background:var(--dshpad-danger,#e5484d);color:#fff!important;font-weight:500}
.dshpad-confirm-delete:hover{filter:brightness(1.08)}

.dshpad-menu-value{margin-left:auto;max-width:86px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dshpad-fg-3);font-size:11px}
.dshpad-models{margin:0 6px 5px;padding:6px 7px;border-radius:9px;background:var(--dshpad-hover);box-shadow:inset 0 0 0 .5px var(--dshpad-border);animation:dshpad-pop .14s ease-out}
.dshpad-models-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-size:12px;font-weight:600}
.dshpad-models-close{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dshpad-fg-3)!important;font-size:16px;line-height:1;cursor:pointer}
.dshpad-models-close:hover{background:var(--dshpad-hover);color:var(--dshpad-fg)!important}
.dshpad-models-list{display:flex;flex-direction:column;gap:1px;max-height:220px;overflow-y:auto;scrollbar-gutter:stable}
.dshpad-model-group{margin-top:4px}
.dshpad-model-provider{margin:2px 5px;color:var(--dshpad-fg-3);font-size:10px;letter-spacing:.03em}
.dshpad-model-row{display:flex;align-items:center;gap:6px;width:100%;padding:5px 6px;border:0;border-radius:7px;background:none;text-align:left;font-size:12px;cursor:pointer}
.dshpad-model-row:hover:not(:disabled){background:var(--dshpad-hover)}
.dshpad-model-row.is-current{background:var(--dsw-alias-interactive-bg-active,var(--dshpad-hover))}
.dshpad-model-row:disabled{opacity:.5;cursor:default}
.dshpad-model-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshpad-model-meta{flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dshpad-fg-3);font-size:10px}
.dshpad-model-check{flex:none;color:var(--dshpad-accent);font-size:11px}
.dshpad-models-hint{margin:4px;color:var(--dshpad-fg-3);font-size:11px}
.dshpad-models-error{margin:4px;color:var(--dshpad-danger);font-size:11px}

/* Opaque, not transparent, and its own compositing layer: inside the dock's
   composited subtree Electron painted this frame's canvas but culled the
   content layer, so the panel came up blank while its document had loaded. */
.dshpad-frame{display:block;width:100%;border:0;background:var(--dshpad-surface);transform:translateZ(0);transition:height .2s var(--dshpad-ease)}
.dshpad-frame.is-resizing{transition:none}
.dshpad-frame-stopped{padding:10px;border-radius:8px;background:var(--dsw-alias-state-error-tertiary,rgba(229,72,77,.1));color:var(--dshpad-danger);font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.dshpad-frame-handle{height:10px;margin-top:2px;display:flex;align-items:center;justify-content:center;cursor:ns-resize;touch-action:none}
.dshpad-frame-handle::after{content:"";width:28px;height:3px;border-radius:2px;background:var(--dshpad-border);opacity:.7;transition:opacity .15s,background-color .15s}
.dshpad-frame-handle:hover::after{opacity:1;background:var(--dshpad-fg-3)}

.dshpad-menu{position:absolute;left:0;top:28px;z-index:10;min-width:176px;padding:6px;display:flex;flex-direction:column;gap:1px;border-radius:12px;
  background-color:var(--dshpad-surface);background-image:linear-gradient(var(--dshpad-card-tint),var(--dshpad-card-tint));-webkit-backdrop-filter:blur(18px) saturate(1.15);backdrop-filter:blur(18px) saturate(1.15);border:.5px solid var(--dshpad-border);
  box-shadow:var(--dsw-elevation-prominent,0 10px 30px rgba(0,0,0,.18));animation:dshpad-pop .14s ease-out}
.dshpad-menu button{display:flex;align-items:center;gap:9px;width:100%;padding:7px 9px;border:0;border-radius:8px;background:none;text-align:left;font-size:13px;color:inherit;cursor:pointer}
.dshpad-menu button:hover:not(:disabled){background:var(--dshpad-hover)}
.dshpad-menu button:disabled{opacity:.4;cursor:default}
.dshpad-menu button.is-danger{color:var(--dshpad-danger)!important}
.dshpad-menu hr{margin:4px;border:0;border-top:.5px solid var(--dshpad-border)}
.dshpad-mi{display:grid;place-items:center;flex:none;width:16px;height:16px;color:var(--dshpad-fg-2)}
.dshpad-mi svg{width:15px;height:15px}
.dshpad-menu button.is-danger .dshpad-mi{color:inherit}

.dshpad-focus{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.42);animation:dshpad-fade .18s ease-out}
.dshpad-focus-panel{display:flex;flex-direction:column;width:min(640px,92vw);padding:8px 14px 12px;border-radius:16px;background-color:var(--dshpad-surface);background-image:linear-gradient(var(--dshpad-card-tint),var(--dshpad-card-tint));-webkit-backdrop-filter:blur(40px) saturate(1.2);backdrop-filter:blur(40px) saturate(1.2);border:.5px solid var(--dshpad-border);box-shadow:var(--dsw-elevation-prominent,0 24px 60px rgba(0,0,0,.35))}
.dshpad-focus-head{display:flex;align-items:center;gap:8px;height:40px;flex:none}
.dshpad-focus-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}

.dshpad-empty{padding:14px 5px 4px;color:var(--dshpad-fg-2);font-size:12px;text-align:center}
.dshpad-empty p{margin:0 0 6px}
.dshpad-empty .dshpad-empty-title{margin-bottom:2px;color:var(--dshpad-fg);font-size:14px;font-weight:600}
.dshpad-example{display:block;width:100%;margin:3px 0 0;padding:4px 6px;border:0;border-radius:10px;background:var(--dshpad-hover);text-align:left;font-size:12px;line-height:17px;cursor:pointer;transition:background-color .15s}
.dshpad-example:hover{background:var(--dsw-alias-interactive-bg-active,var(--dshpad-hover))}

/* Wide windows: the expanded dock reserves its own column. Padding the frame
   pushes the conversation and the (optional) right panel left, so the dock sits
   in the gap and covers neither \u2014 the panel no longer disappears under it. */
@media (min-width:1280px){
  html.dshpad-reserve [data-titlebar-density]{padding-right:var(--dshpad-reserve,0px)}
  /* The right panel's drag handle is positioned from viewport pixels, so pull it
     back onto the panel's edge while the dock holds that column. */
  html.dshpad-reserve [data-titlebar-density] [data-side=rightbar]{transform:translateX(calc(var(--dshpad-reserve,0px) * -1))}
  /* dsh hides the turn rail (the jump-to-turn column on the conversation's right
     edge) below a 900px conversation. While the dock has reserved its column the
     rail still sits in the conversation margin, left of the dock, so keep it as
     soon as there is room for it \u2014 opening the dock must not take it away. */
  @container (width >= 800px){
    html.dshpad-reserve [class*="_slot"]>nav[class*="_frame"]{display:block}
  }
}
[data-titlebar-density]{transition:padding-right .26s cubic-bezier(.22,.8,.24,1)}

@keyframes dshpad-dock-in{from{opacity:0}to{opacity:1}}
@keyframes dshpad-dock-out{to{opacity:0}}
@keyframes dshpad-ball-out{to{opacity:0}}
@keyframes dshpad-pop{from{opacity:0;scale:.96}to{opacity:1;scale:1}}
@keyframes dshpad-fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes dshpad-flash{0%,30%{box-shadow:inset 0 0 0 1.5px var(--dshpad-accent)}100%{box-shadow:inset 0 0 0 .5px var(--dsw-alias-settings-card-stroke,var(--dshpad-border))}}
.dshpad-root.dshpad-whale-panels{position:static;top:auto;right:auto;width:100%;height:auto;z-index:auto;display:flex;flex-direction:column;gap:8px}
.dshpad-whale-panels .dshpad-card-head{cursor:default}
.dshpad-whale-notice{margin:0;padding:6px 8px;border-radius:8px;background:var(--dsw-alias-state-warn-tertiary,rgba(217,119,6,.1));color:var(--dsw-alias-state-warn-label,var(--dshpad-fg,var(--dsw-alias-label-primary,#1f2329)));font-size:12px;line-height:1.4}
.dshpad-whale-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:18px 12px;border-radius:12px;background:var(--dshpad-surface);box-shadow:inset 0 0 0 .5px var(--dshpad-border);color:var(--dshpad-fg-2);font-size:12px;text-align:center}
.dshpad-whale-add{display:flex;flex-direction:column;gap:10px;padding:4px 0}

@media (prefers-reduced-motion:reduce){
  .dshpad-root *{animation-duration:1ms!important;transition-duration:1ms!important}
}
`;function rn(e,t,n,r){e.effect(()=>{let a=!1,i=!1,d=!1,l,h,u,S=0,F=o(()=>{clearTimeout(u),u=void 0},"cancelRetry"),m=o(()=>{let N=l;l=void 0,h=void 0,N?.()},"release"),X=o(N=>{if(i||!d||u!==void 0)return;let Q=Math.min(6e4,3e3*2**Math.min(S++,5));console.error(`[dsh-pad] ${t} \u5165\u53E3\u6682\u65F6\u4E0D\u53EF\u7528\uFF0C${Q/1e3} \u79D2\u540E\u91CD\u8BD5\uFF1A`,N),u=setTimeout(()=>{u=void 0,!(i||!d)&&(m(),T())},Q)},"schedule"),T=o(()=>{try{l=r(),h=e.slots.entries(t).find(N=>N.options.id===n)}catch(N){if(!a)throw N;X(N)}},"install"),A=e.slots.inject(t,()=>(d=!0,S=0,T(),()=>{d=!1,F(),m()}));a=!0;let _=e.slots.onEntryError((N,Q,z,pe)=>{N===t&&Q===h&&pe.abdicated&&X(z)});return()=>{i=!0,F(),_(),A(),m()}},`dsh-pad: recover ${t}`)}o(rn,"recoverableSlot");var Ie=require("@deepseek-ai/dsh-client-ui-primitives"),re=require("react");var se=require("react/jsx-runtime"),ur="dsh-whale:pad-display";function Na(){try{let e=JSON.parse(localStorage.getItem(ur)??"{}");return{hidden:Array.isArray(e?.hidden)?e.hidden:[],order:Array.isArray(e?.order)?e.order:[]}}catch{return{hidden:[],order:[]}}}o(Na,"readDisplay");function Ra(e){let{client:t,view:n,clockActive:r}=e;return(0,re.useEffect)(()=>{if(r&&!n.collapsed)return t.watchPanel(n.id,"embedded")},[t,r,n.id,n.collapsed]),(0,se.jsx)(Re,{t:e.t,resetKey:n.version,title:n.definition.title,children:(0,se.jsx)(kt,{...e})})}o(Ra,"SidebarCard");function hr(e){return o(function({t:n,requestAdd:r=0,active:a=!0,onDraftInserted:i}){let d=(0,re.useSyncExternalStore)(e.subscribe,e.getSnapshot),[l,h]=(0,re.useState)(Na),[u,S]=(0,re.useState)({}),[F,m]=(0,re.useState)(!1),[X,T]=(0,re.useState)(""),[A,_]=(0,re.useState)(),[N,Q]=(0,re.useState)({mode:"light",css:":root{}"}),z=(0,re.useRef)(null),pe=(0,re.useRef)(r),te=n("dock.title")==="\u9762\u677F"?"zh-CN":"en";(0,re.useEffect)(()=>(e.setEmbeddedMode(a),()=>e.setEmbeddedMode(!1)),[a]),(0,re.useEffect)(()=>{r!==pe.current&&(pe.current=r,r>0&&a&&(_(void 0),m(!0)))},[r,a]),(0,re.useEffect)(()=>{a||(m(!1),_(void 0))},[a]),(0,re.useEffect)(()=>{if(A===void 0)return;let v=setTimeout(()=>_(void 0),4e3);return()=>clearTimeout(v)},[A]),(0,re.useEffect)(()=>{if(!a)return;let v=o(()=>{if(!z.current)return;let M=Pt(z.current);Q(O=>O.css===M.css?O:M)},"update");return v(),Et(v)},[a]);let J=new Map(l.order.map((v,M)=>[v,M])),ue=d.panels.filter(v=>!l.hidden.includes(v.id)).sort((v,M)=>(J.get(v.id)??1/0)-(J.get(M.id)??1/0)),B=o(v=>{try{localStorage.setItem(ur,JSON.stringify(v))}catch{}h(v)},"persist"),le=o((v,M)=>{S(O=>{if(M===void 0){if(!(v in O))return O;let ae={...O};return delete ae[v],ae}return{...O,[v]:M}})},"setLocalHeight"),q=o((v,M,O)=>{let ae=ue.map(ye=>ye.id),W=ae[M+O];W!==void 0&&(ae[M+O]=v.id,ae[M]=W,B({...l,order:ae}))},"move"),ce=o(v=>{let M=Be.insert(v)!=="unavailable";return _(M?"whale.filled":"whale.unavailable"),M&&i?.(),M},"ask"),j=o(()=>{_(void 0),m(!0)},"showAdd"),xe=A&&(0,se.jsx)("p",{className:"dshpad-whale-notice",role:"status",children:n(A)});return(0,se.jsxs)("div",{className:"dshpad-root dshpad-whale-panels","data-mode":N.mode,ref:z,children:[!d.connected&&(0,se.jsx)("p",{className:"dshpad-whale-notice",role:"status",children:n(d.loaded?"dock.offline":"dock.connecting")}),!(F&&a)&&xe,ue.map((v,M)=>(0,se.jsx)(Ra,{view:v,client:e,theme:N,lang:te,t:n,clockActive:a,fresh:d.fresh===v.id,dragging:!1,dropTarget:!1,height:u[v.id],onHeightChange:O=>le(v.id,O),onAsk:ce,onExpand:()=>le(v.id,u[v.id]===void 0?480:void 0),sidebarActions:[{label:n("card.moveUp"),icon:"up",disabled:M===0,run:o(()=>q(v,M,-1),"run")},{label:n("card.moveDown"),icon:"down",disabled:M===ue.length-1,run:o(()=>q(v,M,1),"run")},{label:n("whale.hide"),icon:"trash",run:o(()=>B({...l,hidden:[...l.hidden,v.id]}),"run")}]},v.id)),d.loaded&&ue.length===0&&(0,se.jsx)("div",{className:"dshpad-whale-empty",children:(0,se.jsx)(Ie.Button,{variant:"outline",onClick:j,children:n("whale.add")})}),(0,se.jsx)(Ie.Modal,{open:F&&a,title:n("whale.addTitle"),closeLabel:n("whale.close"),onClose:()=>m(!1),children:(0,se.jsxs)("div",{className:"dshpad-whale-add",children:[d.panels.filter(v=>l.hidden.includes(v.id)).map(v=>(0,se.jsx)(Ie.Button,{variant:"outline",onClick:()=>{B({...l,hidden:l.hidden.filter(M=>M!==v.id)}),m(!1)},children:n("whale.restore",{title:v.definition.title})},v.id)),(0,se.jsx)(Ie.Input,{"aria-label":n("whale.prompt"),placeholder:n("whale.prompt"),value:X,onChange:v=>T(v.target.value)}),(0,se.jsx)(Ie.Button,{variant:"primary",disabled:!X.trim(),onClick:()=>{ce(n("new.prefix")+X.trim())&&(m(!1),T(""))},children:n("whale.draft")}),F&&a&&xe]})})]})},"WhalePanels")}o(hr,"createWhalePanels");var St="dsh-pad",La=["slots","locale"];function Ta({inputActions:e}){return(0,ve.useEffect)(()=>Be.attach(e),[e]),null}o(Ta,"ComposerBridge");function Aa(e){try{Ca(e)}catch(t){throw console.error("[dsh-pad] \u9762\u677F\u575E\u542F\u52A8\u5931\u8D25\uFF0C\u53EF\u5728\u5BA2\u6237\u7AEF\u63D2\u4EF6\u8BCA\u65AD\u4E2D\u91CD\u8BD5\uFF1A",t),t}}o(Aa,"apply");function Ca(e){e.effect(()=>e.locale.register(St,{zh:lr,en:cr}),"dsh-pad: dictionaries"),e.effect(()=>{let d=document.createElement("style");return d.dataset.plugin=St,d.textContent=pr,document.head.appendChild(d),()=>d.remove()},"dsh-pad: styles");let t=new ht,n=sr(t);function r(d){let l=(0,ve.useSyncExternalStore)(t.subscribe,t.getSnapshot),h=JSON.stringify([l.layout,l.panels.map(u=>[u.id,u.version])]);return(0,ve.createElement)(Re,{t:d.t,resetKey:h,dock:!0},(0,ve.createElement)(n,{t:d.t}))}o(r,"DockEntrance"),rn(e,"shell.overlay","dsh-pad",()=>e.slots.register({name:"shell.overlay",id:"dsh-pad",order:50,locale:St},r));let a=hr(t);function i(d){let l=(0,ve.useSyncExternalStore)(t.subscribe,t.getSnapshot),h=JSON.stringify(l.panels.map(u=>[u.id,u.version]));return(0,ve.createElement)(Re,{t:d.t,resetKey:h},(0,ve.createElement)(a,d))}o(i,"WhalePanelsEntrance"),e.slots.inject("whale.panels",()=>e.slots.register({name:"whale.panels",id:"dsh-pad.whale",registrant:"dsh-pad.whale",locale:St},i)),rn(e,"conversation.input.overlay","dsh-pad.composer-bridge",()=>e.slots.register({name:"conversation.input.overlay",id:"dsh-pad.composer-bridge",order:1e3},d=>(0,ve.createElement)(Ta,{inputActions:d.inputActions}))),e.effect(()=>(t.start(),()=>t.stop()),"dsh-pad: stream")}o(Ca,"start");
return module.exports; } });
//# sourceMappingURL=client.js.map
