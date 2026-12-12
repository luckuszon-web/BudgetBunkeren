import{c as l,j as t}from"./index-B_7gi8MV.js";import{e as s}from"./stock-view-V6vDUKZk.js";/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const i=l("FileSearch",[["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3",key:"ms7g94"}],["path",{d:"m9 18-1.5-1.5",key:"1j6qii"}],["circle",{cx:"5",cy:"14",r:"3",key:"ufru5t"}]]);function o({s:e}){const r=s(e.value),a=e.kind==="samlet";return t.jsxs("span",{className:`flex w-11 shrink-0 flex-col items-center rounded-xl py-1 ${a?"bg-primary/15":"bg-muted"}`,title:a?`Samlet score ${e.value}/100 (${r.label}) – fuld analyse ${e.date??""}`:`Teknisk score ${e.value}/100 – kun ud fra kursen`,children:[t.jsx("span",{className:`text-sm font-semibold leading-tight num ${a?r.tone:"text-foreground"}`,children:e.value}),t.jsx("span",{className:"text-[9px] uppercase tracking-wide text-muted-foreground",children:a?"samlet":"teknisk"})]})}export{i as F,o as S};
