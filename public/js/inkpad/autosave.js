"use strict";
/* autosave */
const setSt=s=>{if(statusEl)statusEl.textContent=s};
let dirty=false;function schedule(){dirty=true;setSt("Saving…");clearTimeout(saveT);saveT=setTimeout(save,450)}
async function save(){if(!doc)return;doc.modified=Date.now();try{await putDoc(doc);dirty=false;setSt(db?"Saved":"Not saved to disk")}catch(e){storageOK=false;setSt("Not saved")}}
addEventListener("pagehide",()=>{if(doc){clearTimeout(saveT);save()}});document.addEventListener("visibilitychange",()=>{if(document.hidden&&doc){clearTimeout(saveT);save()}});
addEventListener("resize",()=>{if(doc&&!manual&&$("#desk")){fit();applyZoom()}});
openDB().then(syncInit).then(async()=>{const id=new URLSearchParams(location.search).get("doc");if(id){const d=await getDoc(id);if(d&&!d.deleted&&!isF(d)){openDoc(d);return}}showLibrary()});
