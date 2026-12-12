import{c as o}from"./index-DeT4flpd.js";/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m=o("Camera",[["path",{d:"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z",key:"1tc9qg"}],["circle",{cx:"12",cy:"13",r:"3",key:"1vg3eu"}]]);async function g(e,n=1600,r=.8){try{const a=await createImageBitmap(e),h=Math.min(1,n/Math.max(a.width,a.height)),t=document.createElement("canvas");t.width=Math.round(a.width*h),t.height=Math.round(a.height*h),t.getContext("2d").drawImage(a,0,0,t.width,t.height);const c=await new Promise(i=>t.toBlob(i,"image/jpeg",r));return c&&c.size<e.size?c:e}catch{return e}}export{m as C,g as s};
