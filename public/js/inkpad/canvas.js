"use strict";
/* page rendering */
const dark=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*.3+((n>>8)&255)*.6+(n&255)*.1)<110};
function drawBg(c,paper,t){c.fillStyle=paper;c.fillRect(0,0,PW,PH);const d=dark(paper),ln=d?"#3d465a":"#c3cde0";c.strokeStyle=c.fillStyle=ln;c.lineWidth=1;c.beginPath();
 const rule=(a,b,s)=>{for(let y=a;y<b;y+=s){c.moveTo(0,y);c.lineTo(PW,y)}};
 if(t==="ruled"){rule(110,PH-30,32);c.stroke();c.strokeStyle=d?"#6b3b44":"#eba9a9";c.beginPath();c.moveTo(80,0);c.lineTo(80,PH);c.stroke()}
 if(t==="cornell"){rule(110,PH-230,32);c.moveTo(210,70);c.lineTo(210,PH-230);c.moveTo(0,PH-230);c.lineTo(PW,PH-230);c.moveTo(0,70);c.lineTo(PW,70);c.stroke()}
 if(t==="grid"){for(let x=28;x<PW;x+=28){c.moveTo(x,0);c.lineTo(x,PH)}rule(28,PH,28);c.stroke()}
 if(t==="dot"){for(let x=28;x<PW;x+=28)for(let y=28;y<PH;y+=28){c.moveTo(x+1.5,y);c.arc(x,y,1.5,0,6.3)}c.fill()}
 if(t==="music"){for(let g=0;g<11;g++){const y0=90+g*95;for(let i=0;i<5;i++){c.moveTo(50,y0+i*10);c.lineTo(PW-50,y0+i*10)}}c.stroke()}
 if(t==="planner"){c.strokeRect(40,40,PW-80,70);rule(160,PH-40,44);c.stroke();c.beginPath();for(let y=160;y<PH-60;y+=44)c.rect(46,y+14,16,16);c.stroke()}}
const R={on:false,cx:0,cy:0,len:520,ang:0};let RL=null,lastMv=0;
function RLset(e){lastMv=performance.now();RL=null;PRset(e);if(RL)return;if(!R.on||S.tool==="er"||S.tool==="laser"||S.tool==="lasso")return;const d=[Math.cos(R.ang),Math.sin(R.ang)],n=[-d[1],d[0]],v=[e.clientX-R.cx,e.clientY-R.cy],nd=v[0]*n[0]+v[1]*n[1],t=v[0]*d[0]+v[1]*d[1];for(const o of[-28,28])if(Math.abs(nd-o)<30&&Math.abs(t)<R.len/2+20){RL={d,n,o};return}}
function rulerUI(){$("#ruler")?.remove();if(!R.on)return;const D=$("#desk").getBoundingClientRect();if(!R.cx){R.cx=D.left+D.width/2;R.cy=D.top+D.height/3;R.len=Math.min(520,D.width-60)}
 const r=el(`<div id="ruler"><b class="rh" data-k="m" title="Drag to move"></b><b class="rh" data-k="r" title="Drag to rotate"></b><b class="rh" data-k="l" title="Drag to change length"></b></div>`),place=()=>{r.style.cssText=`left:${R.cx-R.len/2}px;top:${R.cy-28}px;width:${R.len}px;transform:rotate(${R.ang}rad)`};document.body.append(r);place();
 r.onpointerdown=e=>{const k=e.target.dataset.k;if(!k)return;e.target.setPointerCapture(e.pointerId);r._k=k;r._o=[e.clientX-R.cx,e.clientY-R.cy];e.preventDefault()};
 r.onpointermove=e=>{if(!r._k)return;if(r._k==="m"){R.cx=e.clientX-r._o[0];R.cy=e.clientY-r._o[1]}else if(r._k==="l"){R.len=Math.max(120,Math.min(1600,2*Math.abs((e.clientX-R.cx)*Math.cos(R.ang)+(e.clientY-R.cy)*Math.sin(R.ang))))}else R.ang=Math.atan2(e.clientY-R.cy,e.clientX-R.cx);place()};r.onpointerup=r.onpointercancel=()=>{r._k=null}}
function mkShape(p){const k=S.shape.kind;return{id:uid(),tool:"shape",kind:PG.includes(k)?"poly":k,gen:PG.includes(k)?k:0,color:S.shape.color,size:S.shape.size,x1:p[0],y1:p[1],x2:p[0],y2:p[1],pts:[p]}}
function drawShape(c,s){c.save();c.lineCap=c.lineJoin="round";c.strokeStyle=s.color;c.lineWidth=s.size*1.3;c.beginPath();const k=s.kind;
 if(k==="line"||k==="arrow"){c.moveTo(s.x1,s.y1);c.lineTo(s.x2,s.y2);if(k==="arrow"){const a=Math.atan2(s.y2-s.y1,s.x2-s.x1),h=12+s.size*3;[.45,-.45].forEach(d=>{c.moveTo(s.x2,s.y2);c.lineTo(s.x2-h*Math.cos(a+d),s.y2-h*Math.sin(a+d))})}}
 else if(k==="rect")c.rect(Math.min(s.x1,s.x2),Math.min(s.y1,s.y2),Math.abs(s.x2-s.x1),Math.abs(s.y2-s.y1));
 else if(k==="ellipse")c.ellipse((s.x1+s.x2)/2,(s.y1+s.y2)/2,Math.abs(s.x2-s.x1)/2||.1,Math.abs(s.y2-s.y1)/2||.1,0,0,6.2832);
 else if(s.v){s.v.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()}c.stroke();c.restore()}
function outline(s){const o=[],seg=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let i=0;i<=n;i++)o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.5])},poly=v=>v.forEach((q,i)=>seg(q,v[(i+1)%v.length])),k=s.kind;
 if(k==="line"||k==="arrow")seg([s.x1,s.y1],[s.x2,s.y2]);else if(k==="rect"){const a=Math.min(s.x1,s.x2),b=Math.min(s.y1,s.y2),c=Math.max(s.x1,s.x2),d=Math.max(s.y1,s.y2);poly([[a,b],[c,b],[c,d],[a,d]])}
 else if(k==="ellipse"){const cx=(s.x1+s.x2)/2,cy=(s.y1+s.y2)/2,rx=Math.abs(s.x2-s.x1)/2,ry=Math.abs(s.y2-s.y1)/2,n=Math.max(12,Math.ceil((rx+ry)*3.14/6));for(let i=0;i<n;i++){const t=i/n*6.2832;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t),.5])}}else if(s.v)poly(s.v);return o}
function dp(p,e){if(p.length<3)return p;const a=p[0],b=p[p.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let m=0,k=0;for(let i=1;i<p.length-1;i++){const d=Math.abs(dy*(p[i][0]-a[0])-dx*(p[i][1]-a[1]))/L;if(d>m){m=d;k=i}}return m>e?dp(p.slice(0,k+1),e).slice(0,-1).concat(dp(p.slice(k),e)):[a,b]}
function recognizeOld(src,color,size){const p=src.map(q=>[q[0],q[1]]);let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
 const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys),diag=Math.hypot(x2-x1,y2-y1);if(diag<24)return null;
 const a=p[0],b=p[p.length-1],ch=Math.hypot(b[0]-a[0],b[1]-a[1]),base={id:uid(),tool:"shape",color,size};
 if(ch>.5*L&&dp(p,.06*ch).length===2)return{...base,kind:"line",x1:a[0],y1:a[1],x2:b[0],y2:b[1]};
 if(ch>.25*diag||L<1.6*diag)return null;
 const cx=(x1+x2)/2,cy=(y1+y2)/2,rx=(x2-x1)/2,ry=(y2-y1)/2;if(rx>6&&ry>6){const rs=p.map(q=>Math.hypot((q[0]-cx)/rx,(q[1]-cy)/ry)),m=rs.reduce((u,v)=>u+v,0)/rs.length,sd=Math.sqrt(rs.reduce((u,v)=>u+(v-m)**2,0)/rs.length);
  if(Math.abs(m-1)<.12&&sd<.12){if(Math.abs(rx-ry)<.12*Math.max(rx,ry)){const r=(rx+ry)/2;return{...base,kind:"ellipse",x1:cx-r,y1:cy-r,x2:cx+r,y2:cy+r}}return{...base,kind:"ellipse",x1,y1,x2,y2}}}
 let k=0,fm=0;p.forEach((q,i)=>{const d=Math.hypot(q[0]-a[0],q[1]-a[1]);if(d>fm){fm=d;k=i}});const e=.08*diag,f=dp(p.slice(0,k+1),e),g=dp(p.slice(k).concat([a]),e),v=f.concat(g.slice(1,-1));
 if(v.length===3)return{...base,kind:"poly",v};
 if(v.length===4){const cs=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]];if(v.every(q=>cs.some(c=>Math.hypot(c[0]-q[0],c[1]-q[1])<.25*diag)))return{...base,kind:"rect",x1,y1,x2,y2};return{...base,kind:"poly",v}}return null}
let SEL=null,LP=null,CLIP=[];
function pip(x,y,P){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
function sbox(ss){let a=1e9,b=1e9,c=-1e9,d=-1e9;ss.forEach(s=>s.pts.forEach(q=>{a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}));return[a-6,b-6,c+6,d+6]}
function shift(s,dx,dy){s.pts.forEach(q=>{q[0]+=dx;q[1]+=dy});if(s.tool==="image"){s.cx+=dx;s.cy+=dy}if(s.tool==="text"){s.x+=dx;s.y+=dy}if(s.tool==="shape"){s.x1+=dx;s.x2+=dx;s.y1+=dy;s.y2+=dy;s.v&&s.v.forEach(q=>{q[0]+=dx;q[1]+=dy})}}
const selStrokes=()=>SEL?SEL.page.strokes.filter(s=>SEL.ids.includes(s.id)):[];
const clone=s=>JSON.parse(JSON.stringify(s));
function overlay(c,pg){c.save();c.lineWidth=1.5;c.setLineDash([6,4]);c.strokeStyle="#2f7bf6";if(ZW.on&&ZW.page===pg){c.setLineDash([]);c.lineWidth=2/zoom;c.strokeRect(ZW.x,ZW.y,ZW.w,ZW.h);c.fillStyle="#2f7bf6";const hh=6/zoom;c.fillRect(ZW.x+ZW.w-hh,ZW.y+ZW.h-hh,2*hh,2*hh);c.fillRect(ZW.x-hh,ZW.y-hh,2*hh,2*hh);c.setLineDash([6,4]);c.lineWidth=1.5}if(PGN&&PGN.page===pg){c.strokeStyle=S.shape.color;c.lineWidth=S.shape.size*1.3;c.setLineDash([]);c.beginPath();PGN.pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));if(PGN.cur)c.lineTo(PGN.cur[0],PGN.cur[1]);c.stroke();c.fillStyle=S.shape.color;PGN.pts.forEach(q=>{c.beginPath();c.arc(q[0],q[1],3/zoom+2,0,6.3);c.fill()});c.setLineDash([6,4]);c.strokeStyle="#2f7bf6";c.lineWidth=1.5}if(LP&&LP.pg===pg){c.beginPath();LP.pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}
 if(SEL&&SEL.page===pg){const b=SEL.box;c.fillStyle="rgba(47,123,246,.08)";c.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);c.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);c.setLineDash([]);c.fillStyle="#fff";const h=7/zoom;[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].forEach(q=>{c.beginPath();c.rect(q[0]-h,q[1]-h,2*h,2*h);c.fill();c.stroke()});const oo=selStrokes();if(oo.length===1&&oo[0].tool==="image"&&!oo[0].locked){const hx=(b[0]+b[2])/2,hy=b[1]-26/zoom;c.beginPath();c.moveTo(hx,b[1]);c.lineTo(hx,hy);c.stroke();c.beginPath();c.arc(hx,hy,8/zoom,0,6.3);c.fill();c.stroke()}}c.restore()}
function selClear(){SEL=null;LP=null;selBar();redrawAll()}
function selPick(pg,ss){SEL={page:pg,ids:ss.map(s=>s.id),box:sbox(ss)};selBar();redrawAll()}
function selDel(){if(!SEL)return;const pg=SEL.page,ss=selStrokes().filter(s=>!s.locked);if(!ss.length)return;ss.forEach(s=>s._i=pg.strokes.indexOf(s));pg.strokes=pg.strokes.filter(s=>!ss.includes(s));push({t:"del",page:pg.id,strokes:ss});selClear()}
function selDup(){if(!SEL)return;const pg=SEL.page,cl=selStrokes().map(s=>{const c=clone(s);c.id=uid();shift(c,24,24);return c});pg.strokes.push(...cl);push({t:"addm",page:pg.id,strokes:cl});selPick(pg,cl)}
function selCopy(){CLIP=selStrokes().map(clone)}
function selPaste(){const pg=doc.pages[curPage],cl=CLIP.map(s=>{const c=clone(s);c.id=uid();shift(c,24,24);return c});CLIP=cl.map(clone);pg.strokes.push(...cl);push({t:"addm",page:pg.id,strokes:cl});selPick(pg,cl)}
function selColor(col){if(!SEL)return;const ss=selStrokes(),old={};ss.forEach(s=>{old[s.id]=s.color;s.color=col});push({t:"col",page:SEL.page.id,ids:ss.map(s=>s.id),old,nw:col});redrawAll()}
function selBar(){$("#sb")?.remove();if(!SEL)return;const b=el(`<div id="sb" class="pop" style="width:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center"></div>`);
 const add=(i,l,f)=>{const x=el(`<button title="${l}" aria-label="${l}">${ic(i,18)}</button>`);x.onclick=f;b.append(x)};add("copy","Duplicate",selDup);add("trash","Delete",selDel);
 const ss=selStrokes(),imgs=ss.filter(s=>s.tool==="image");if(ss.some(s=>s.tool!=="image"))INKS.slice(0,6).forEach(c=>{const d=el(`<span class="dot" style="background:${c}" tabindex="0" aria-label="Recolor ${c}"></span>`);d.onclick=()=>selColor(c);b.append(d)});
 if(ss.length===1&&ss[0].rec&&(doc.audio||[]).some(a=>a.id===ss[0].rec.id))add("play","Play audio from here",()=>playFrom(ss[0].rec));if(RG.s&&ss.some(x=>x.tool!=="text"&&x.tool!=="image")){add("type","Convert handwriting to text",()=>convertInk("text"));add("sigma","Convert handwriting to math",()=>convertInk("math"));add("wand","Beautify handwriting (English and Chinese)",()=>beautifyInk(selStrokes(),SEL.page,false))}else if(S.inp.fastEngine&&ss.some(x=>x.tool!=="text"&&x.tool!=="image")){add("type","Convert handwriting to text (fast)",()=>beautifyInk(selStrokes(),SEL.page,false,"sans"));add("wand","Beautify handwriting (English and Chinese)",()=>beautifyInk(selStrokes(),SEL.page,false))}if(ss.length===1&&ss[0].tool==="text"&&ss[0].latex!==undefined)add("sigma","Edit equation",()=>eqDlg({latex:ss[0].latex,ok:l=>selSet(()=>({text:latexToUnicode(l),latex:l}),false)}));add("up","Bring to front",()=>selOrder(true));add("down","Send to back",()=>selOrder(false));const allL=ss.every(s=>s.locked);add(allL?"lock":"unlock",allL?"Unlock":"Lock",()=>selSet(()=>({locked:!allL}),false,true));
 if(imgs.length){add("restore","Rotate 90°",()=>selSet(s=>({rot:(s.rot||0)+Math.PI/2}),true));add("fliph","Flip horizontally",()=>selSet(s=>({flipX:!s.flipX}),true));add("flipv","Flip vertically",()=>selSet(s=>({flipY:!s.flipY}),true));if(imgs.length===1&&ss.length===1)add("crop","Crop",()=>cropDialog(imgs[0]));
  const o=el(`<input type="range" min=".1" max="1" step=".05" value="${imgs[0].opacity??1}" aria-label="Opacity" style="width:90px">`);let old=null;o.oninput=()=>{if(!old){old={};imgs.forEach(s=>old[s.id]=s.opacity??1)}imgs.forEach(s=>s.opacity=+o.value);redrawAll()};o.onchange=()=>{if(old){push({t:"edm",page:SEL.page.id,list:imgs.map(s=>({id:s.id,old:{opacity:old[s.id]},nw:{opacity:+o.value}}))});old=null}};b.append(o)}
 $(".tbw").append(b)}
const PG=["tri","diamond","pentagon","star"];
function polyOf(k,x1,y1,x2,y2){const l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2),mx=(l+r)/2,my=(t+b)/2,rx=(r-l)/2,ry=(b-t)/2;
 const reg=(n,ir)=>{const o=[];for(let i=0;i<n*(ir?2:1);i++){const a=-Math.PI/2+i*Math.PI/(ir?n:n/2),q=ir&&i%2?ir:1;o.push([mx+rx*q*Math.cos(a),my+ry*q*Math.sin(a)])}return o};
 return k==="tri"?[[mx,t],[r,b],[l,b]]:k==="diamond"?[[mx,t],[r,my],[mx,b],[l,my]]:k==="pentagon"?reg(5):reg(5,.42)}
const MC=document.createElement("canvas").getContext("2d"),FONTS={sans:'system-ui,"Noto Sans Khmer","Noto Sans SC",sans-serif',serif:'Georgia,"Noto Serif Khmer",serif',mono:'ui-monospace,Menlo,monospace',hand:'"Caveat","Bradley Hand","Segoe Script","Ma Shan Zheng","Kaiti SC","STKaiti","KaiTi",cursive'};let TE=null;
const fontOf=s=>`${s.italic?"italic ":""}${s.bold?"700 ":""}${s.size}px ${FONTS[s.font]||FONTS.sans}`;
function wrapLines(s){MC.font=fontOf(s);const out=[];for(const para of s.text.split("\n")){if(!para){out.push("");continue}const sp=para.includes(" "),tk=sp?para.split(" "):[...para],j=sp?" ":"";let ln="";for(const t of tk){const tr=ln?ln+j+t:t;if(ln&&MC.measureText(tr).width>s.w){out.push(ln);ln=t}else ln=tr}out.push(ln)}return out}
const textH=s=>Math.max(1,wrapLines(s).length)*s.size*1.3;
function textFix(s){const h=textH(s);s.pts=[[s.x,s.y,.5],[s.x+s.w,s.y,.5],[s.x+s.w,s.y+h,.5],[s.x,s.y+h,.5]]}
const tsnap=s=>({text:s.text,font:s.font,size:s.size,color:s.color,bold:s.bold,italic:s.italic,underline:s.underline,align:s.align,w:s.w});
function mkText(p){const s={id:uid(),tool:"text",x:p[0],y:p[1],w:Math.max(80,Math.min(280,PW-p[0]-10)),text:"",size:S.text.size,font:S.text.font,color:S.text.color,bold:false,italic:false,underline:false,align:"left",pts:[]};textFix(s);return s}
function drawText(c,s){if(s.editing&&TE)return;const L=wrapLines(s);c.save();c.font=fontOf(s);c.fillStyle=s.color;c.textBaseline="top";c.textAlign=s.align||"left";const x=s.align==="center"?s.x+s.w/2:s.align==="right"?s.x+s.w:s.x;
 L.forEach((l,i)=>{const y=s.y+i*s.size*1.3+s.size*.15;c.fillText(l,x,y);if(s.underline&&l){const w=c.measureText(l).width,x0=s.align==="center"?x-w/2:s.align==="right"?x-w:x;c.fillRect(x0,y+s.size*1.02,w,Math.max(1,s.size/16))}});c.restore()}
function scaleObj(s,ox,oy,fx,fy){const P=q=>{q[0]=ox+(q[0]-ox)*fx;q[1]=oy+(q[1]-oy)*fy};s.pts.forEach(P);
 if(s.tool==="shape"){const a=[s.x1,s.y1],b=[s.x2,s.y2];P(a);P(b);s.x1=a[0];s.y1=a[1];s.x2=b[0];s.y2=b[1];s.v&&s.v.forEach(P)}
 if(s.tool==="image"){s.cx=ox+(s.cx-ox)*fx;s.cy=oy+(s.cy-oy)*fy;s.w*=fx;s.h*=fy}if(s.tool==="text"){s.x=ox+(s.x-ox)*fx;s.y=oy+(s.y-oy)*fy;s.w*=fx;s.size*=(fx+fy)/2}}
function handleAt(p){const b=SEL.box,cs=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],rad=20/zoom;for(let i=0;i<4;i++)if(Math.hypot(p[0]-cs[i][0],p[1]-cs[i][1])<rad){const o=cs[(i+2)%4];return{gx:cs[i][0],gy:cs[i][1],ax:o[0],ay:o[1]}}return null}
function hitObj(pg,p){for(let i=pg.strokes.length-1;i>=0;i--){const s=pg.strokes[i];if(s.tool==="text"){if(p[0]>=s.x-4&&p[0]<=s.x+s.w+4&&p[1]>=s.y-4&&p[1]<=s.y+textH(s)+4)return s}else if(s.tool==="image"){if(pip(p[0],p[1],s.pts))return s}else if(s.pts.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<10+s.size))return s}return null}
function closeText(){if(TE)TE.commit()}
function editText(page,s,isNew,cv){closeText();if(S.inp.live)s.w=Math.max(s.w,Math.min(PW-s.x-10,380));const old=tsnap(s);s.editing=true;if(isNew)page.strokes.push(s);redrawAll();
 const r=cv.getBoundingClientRect(),top=r.top+s.y*zoom,d=el(`<div id="te" style="position:fixed;z-index:30;left:${r.left+s.x*zoom}px;top:${top}px"></div>`),
  bar=el(`<div class="pop" style="position:absolute;left:0;transform:none;width:auto;display:flex;gap:4px;align-items:center;flex-wrap:wrap;padding:6px;${top<110?"top:100%;margin-top:6px":"top:auto;bottom:100%;margin-bottom:6px"}"></div>`),
  fs=el(`<select aria-label="Font">${Object.keys(FONTS).map(k=>`<option value="${k}">${k}</option>`).join("")}</select>`),sz=el(`<input type="number" min="8" max="120" value="${Math.round(s.size)}" style="width:58px" aria-label="Font size">`),
  col=el(`<input type="color" value="${s.color}" style="width:30px;height:30px;padding:0" aria-label="Text color">`),
  ta=el(`<textarea rows="${S.inp.live?3:1}" aria-label="Text" ${S.inp.live?`placeholder="Write here with your Pencil" autocomplete="off" autocorrect="off" spellcheck="false"`:""} ${{zh:"lang=\"zh-Hans\"",zht:"lang=\"zh-Hant\"",en:"lang=\"en\""}[S.inp.lang]||""} style="display:block;width:${s.w*zoom}px;padding:0;margin:0;border:1.5px dashed var(--acc);background:${doc.paper};outline:none;resize:none;overflow:hidden;line-height:1.3;white-space:pre-wrap;word-break:break-word;box-sizing:content-box;-webkit-user-select:text;user-select:text"></textarea>`);
 fs.value=s.font;ta.value=s.text;
 const sync=()=>{s.font=fs.value;s.size=Math.max(8,Math.min(120,+sz.value||s.size));s.color=col.value;s.text=ta.value;Object.assign(ta.style,{fontFamily:FONTS[s.font],fontSize:s.size*zoom+"px",fontWeight:s.bold?700:400,fontStyle:s.italic?"italic":"normal",textDecoration:s.underline?"underline":"none",textAlign:s.align,color:s.color});ta.style.height="auto";ta.style.height=ta.scrollHeight+"px"};
 const tg=(h,k)=>{const b=el(`<button style="min-width:30px;justify-content:center" class="${s[k]?"on":""}" aria-label="${k}">${h}</button>`);b.onclick=()=>{s[k]=!s[k];b.classList.toggle("on",s[k]);sync()};return b};
 const aB=["left","center","right"].map(a=>{const b=el(`<button class="${s.align===a?"on":""}" aria-label="Align ${a}">${ic("align"+a[0],16)}</button>`);b.onclick=()=>{s.align=a;aB.forEach(x=>x.classList.remove("on"));b.classList.add("on");sync()};return b});
 const dn=el(`<button class="pri">Done</button>`);[fs,sz,col].forEach(x=>x.oninput=sync);ta.oninput=sync;dn.onclick=()=>commit();
 ta.onkeydown=e=>{if(e.key==="Escape")commit()};bar.append(fs,sz,tg("<b>B</b>","bold"),tg("<i>I</i>","italic"),tg("<u>U</u>","underline"),...aB,col,dn);d.append(ta,bar);document.body.append(d);sync();
 const rh=el(`<span aria-label="Resize text box" style="position:absolute;right:-9px;top:50%;width:16px;height:32px;margin-top:-16px;background:var(--acc);border-radius:8px;cursor:ew-resize;touch-action:none"></span>`);
 rh.onpointerdown=e=>{e.preventDefault();rh.setPointerCapture(e.pointerId);rh._d=1};rh.onpointermove=e=>{if(!rh._d)return;s.w=Math.max(60,Math.min(PW-s.x,(e.clientX-parseFloat(d.style.left))/zoom));ta.style.width=s.w*zoom+"px";sync()};rh.onpointerup=()=>{rh._d=0;ta.focus()};d.append(rh);
 const out=e=>{if(!d.contains(e.target))commit()};document.addEventListener("pointerdown",out,true);
 function commit(){if(!TE)return;TE=null;d.remove();document.removeEventListener("pointerdown",out,true);s.editing=false;s.text=ta.value;
  if(!s.text.trim()){const i=page.strokes.indexOf(s);if(i>=0)page.strokes.splice(i,1);if(!isNew){Object.assign(s,old);s._i=i;push({t:"del",page:page.id,strokes:[s]})}}
  else{textFix(s);const nw=tsnap(s);if(isNew)push({t:"addm",page:page.id,strokes:[s]});else if(JSON.stringify(old)!==JSON.stringify(nw))push({t:"edt",page:page.id,id:s.id,old,nw})}redrawAll()}
 TE={commit};setTimeout(()=>ta.focus(),30);addEventListener("pointerup",()=>ta.focus(),{once:true})}
const IMGS=new Map();let IT=0;
const fixObj=s=>{if(s.tool==="text")textFix(s);else if(s.tool==="image")imageFix(s)};
function imageFix(s){const c=Math.cos(s.rot||0),n=Math.sin(s.rot||0),hw=s.w/2,hh=s.h/2;s.pts=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([x,y])=>[s.cx+x*c-y*n,s.cy+x*n+y*c,.5])}
function getImg(bid){let e=IMGS.get(bid);if(e)return e.img;e={img:null};IMGS.set(bid,e);getBlob(bid).then(r=>{if(!r)return;const im=new Image();im.onload=()=>{e.img=im;clearTimeout(IT);IT=setTimeout(()=>{if(doc){redrawAll();thumbsSoon()}else showLibrary()},40)};im.src=URL.createObjectURL(new Blob([r.data],{type:r.mime}))}).catch(()=>{});return null}
function drawImage(c,s){const im=getImg(s.bid);c.save();c.translate(s.cx,s.cy);c.rotate(s.rot||0);c.scale(s.flipX?-1:1,s.flipY?-1:1);c.globalAlpha=s.opacity??1;
 if(!im){c.fillStyle="rgba(128,128,128,.18)";c.fillRect(-s.w/2,-s.h/2,s.w,s.h)}else{const k=s.crop||{x:0,y:0,w:1,h:1},W=im.naturalWidth,H=im.naturalHeight;c.drawImage(im,k.x*W,k.y*H,k.w*W,k.h*H,-s.w/2,-s.h/2,s.w,s.h)}c.restore()}
function mkImage(rec,pt,H=PH){let w=Math.min(rec.nw,420),h=w*rec.nh/rec.nw;if(h>600){h=600;w=h*rec.nw/rec.nh}const s={id:uid(),tool:"image",bid:rec.id,nw:rec.nw,nh:rec.nh,cx:Math.max(w/2,Math.min(PW-w/2,pt[0])),cy:Math.max(h/2,Math.min(H-h/2,pt[1])),w,h,rot:0,opacity:1,flipX:false,flipY:false,locked:false,crop:{x:0,y:0,w:1,h:1},pts:[]};imageFix(s);return s}
function defPt(){const cvs=$$("#desk canvas"),c=cvs[curPage],dk=$("#desk").getBoundingClientRect(),r=c.getBoundingClientRect();return[PW/2,Math.max(150,Math.min(pgH(doc.pages[curPage])-150,((dk.top+dk.height/2)-r.top)/zoom))]}
async function addImages(files,pt){if(!doc)return;const pg=doc.pages[curPage],objs=[],base=pt||defPt();
 for(const f of files){if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)){alert(`“${f.name||"That file"}” isn’t a supported image. Use PNG, JPEG, WebP or GIF.`);continue}if(f.size>25e6){alert("Images over 25 MB aren’t supported.");continue}
  try{const bm=await createImageBitmap(f,{imageOrientation:"from-image"}).catch(()=>createImageBitmap(f)),k=Math.min(1,2048/Math.max(bm.width,bm.height)),cv=document.createElement("canvas");cv.width=Math.round(bm.width*k);cv.height=Math.round(bm.height*k);cv.getContext("2d").drawImage(bm,0,0,cv.width,cv.height);
   const mime=f.type==="image/jpeg"?"image/jpeg":"image/png",bl=await new Promise(r=>cv.toBlob(r,mime,.92)),rec={id:"img:"+uid()+uid(),type:"image",mime,data:await bl.arrayBuffer(),nw:cv.width,nh:cv.height,name:f.name||"image",created:Date.now()};
   await putBlob(rec);objs.push(mkImage(rec,[base[0]+24*objs.length,base[1]+24*objs.length],pgH(pg)))}catch(e){alert("Couldn’t read that image.")}}
 if(!objs.length)return;pg.strokes.push(...objs);push({t:"addm",page:pg.id,strokes:objs});S.tool="lasso";popOpen=false;buildTools();selPick(pg,objs)}
function selSet(fn,onlyImg,allowLocked){if(!SEL)return;const list=[];selStrokes().forEach(s=>{if(onlyImg&&s.tool!=="image")return;if(s.locked&&!allowLocked)return;const nw=fn(s),old={};for(const k in nw)old[k]=s[k];Object.assign(s,nw);fixObj(s);list.push({id:s.id,old,nw})});if(!list.length)return;push({t:"edm",page:SEL.page.id,list});SEL.box=sbox(selStrokes());redrawAll();selBar()}
function selOrder(front){if(!SEL)return;const pg=SEL.page,from=pg.strokes.slice(),sel=selStrokes(),rest=pg.strokes.filter(s=>!sel.includes(s));pg.strokes=front?rest.concat(sel):sel.concat(rest);push({t:"swap",page:pg.id,from,to:pg.strokes.slice()});redrawAll()}
function rotAt(p){const o=selStrokes();if(o.length!==1||o[0].tool!=="image"||o[0].locked)return null;const b=SEL.box,hx=(b[0]+b[2])/2,hy=b[1]-26/zoom;return Math.hypot(p[0]-hx,p[1]-hy)<20/zoom?o[0]:null}
function cropDialog(s){const im=getImg(s.bid);if(!im){alert("The image is still loading. Try again in a moment.");return}
 const k0=s.crop||{x:0,y:0,w:1,h:1},v={l:k0.x*100,t:k0.y*100,r:(1-k0.x-k0.w)*100,b:(1-k0.y-k0.h)*100},W=im.naturalWidth,H=im.naturalHeight,sc=Math.min(1,300/Math.max(W,H)),
  d=el(`<dialog><h2 style="margin:0 0 8px;font-size:18px">Crop image</h2><canvas style="max-width:100%;border:1px solid var(--line);border-radius:8px"></canvas><div id="cs"></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button id="cr">Reset</button><button id="cx">Cancel</button><button class="pri" id="ca">Apply</button></div></dialog>`),cv=$("canvas",d),rs={};
 cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
 const draw=()=>{const c=cv.getContext("2d"),x=v.l/100*cv.width,y=v.t/100*cv.height,w=cv.width*(1-(v.l+v.r)/100),h=cv.height*(1-(v.t+v.b)/100);c.clearRect(0,0,cv.width,cv.height);c.drawImage(im,0,0,cv.width,cv.height);c.fillStyle="rgba(0,0,0,.5)";c.fillRect(0,0,cv.width,y);c.fillRect(0,y+h,cv.width,cv.height-y-h);c.fillRect(0,y,x,h);c.fillRect(x+w,y,cv.width-x-w,h);c.strokeStyle="#2f7bf6";c.lineWidth=2;c.strokeRect(x,y,w,h)};
 [["l","Left","r"],["t","Top","b"],["r","Right","l"],["b","Bottom","t"]].forEach(([k,l,o])=>{const r=el(`<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><span style="width:56px">${l}</span><input type="range" min="0" max="90" step="1" value="${Math.round(v[k])}" style="flex:1"></label>`),i=$("input",r);rs[k]=i;
  i.oninput=()=>{v[k]=+i.value;if(v[k]+v[o]>90){v[k]=90-v[o];i.value=v[k]}draw()};$("#cs",d).append(r)});
 $("#cr",d).onclick=e=>{e.preventDefault();for(const k in v){v[k]=0;rs[k].value=0}draw()};$("#cx",d).onclick=e=>{e.preventDefault();d.close()};
 $("#ca",d).onclick=e=>{e.preventDefault();const k={x:v.l/100,y:v.t/100,w:1-(v.l+v.r)/100,h:1-(v.t+v.b)/100},kk=s.w/(k0.w*W);selSet(x=>x===s?{crop:k,w:kk*k.w*W,h:kk*k.h*H}:{},true);d.close()};
 d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal()}
let holdT=0;
const autoRow=()=>{const r=el(`<label style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:14px"><span>Auto shape (hold to snap)</span><input type="checkbox" ${S.inp.auto?"checked":""} style="width:auto"></label>`);$("input",r).onchange=e=>{S.inp.auto=e.target.checked;try{localStorage.setItem("inkpad-inp",JSON.stringify(S.inp))}catch(x){}};return r};
function snapA(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1),ang=Math.atan2(y2-y1,x2-x1),sn=Math.round(ang/(Math.PI/4))*Math.PI/4;return Math.abs(ang-sn)<.11?[x1+d*Math.cos(sn),y1+d*Math.sin(sn)]:[x2,y2]}
function recognize(src,color,size){const p=src.map(q=>[q[0],q[1]]);let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
 const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys),diag=Math.hypot(x2-x1,y2-y1);if(diag<24)return null;
 const a=p[0],b=p[p.length-1],ch=Math.hypot(b[0]-a[0],b[1]-a[1]),base={id:uid(),tool:"shape",color,size};
 if(ch>.5*L&&dp(p,.06*ch).length===2){const e=snapA(a[0],a[1],b[0],b[1]);return{...base,kind:"line",x1:a[0],y1:a[1],x2:e[0],y2:e[1]}}
 let tk=0,td=0,sh=0;p.forEach((q,i)=>{const d=Math.hypot(q[0]-a[0],q[1]-a[1]);if(d>td){td=d;tk=i}});for(let i=1;i<=tk;i++)sh+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const v=[a,p[tk]];const isArrow=tk>2&&tk<p.length-3&&dp(p.slice(0,tk+1),.07*td).length===2&&p.slice(tk).every(q=>Math.hypot(q[0]-p[tk][0],q[1]-p[tk][1])<.4*td)&&L-sh>.2*td;
 if(isArrow){{const e=snapA(v[0][0],v[0][1],v[1][0],v[1][1]);return{...base,kind:"arrow",x1:v[0][0],y1:v[0][1],x2:e[0],y2:e[1]}}}
 if(ch>.3*diag||L<1.5*diag)return null;
 const cx=(x1+x2)/2,cy=(y1+y2)/2,rx=(x2-x1)/2,ry=(y2-y1)/2;
 if(rx>6&&ry>6){const rs=p.map(q=>Math.hypot((q[0]-cx)/rx,(q[1]-cy)/ry)),m=rs.reduce((u,w)=>u+w,0)/rs.length,sd=Math.sqrt(rs.reduce((u,w)=>u+(w-m)**2,0)/rs.length);
  if(Math.abs(m-1)<.12&&sd<.1){if(Math.abs(rx-ry)<.18*Math.max(rx,ry)){const r=(rx+ry)/2;return{...base,kind:"ellipse",x1:cx-r,y1:cy-r,x2:cx+r,y2:cy+r}}return{...base,kind:"ellipse",x1,y1,x2,y2}}}
 let k=0,fm=0;p.forEach((q,i)=>{const d=Math.hypot(q[0]-a[0],q[1]-a[1]);if(d>fm){fm=d;k=i}});const e=.08*diag,f=dp(p.slice(0,k+1),e),g=dp(p.slice(k).concat([a]),e),vv=f.concat(g.slice(1,-1));
 if(vv.length===3)return{...base,kind:"poly",v:vv};
 if(vv.length===4){const cs=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]];if(vv.every(q=>cs.some(c=>Math.hypot(c[0]-q[0],c[1]-q[1])<.25*diag))){const w=x2-x1,h=y2-y1;if(Math.abs(w-h)<.18*Math.max(w,h)){const s=(w+h)/2;return{...base,kind:"rect",x1:cx-s/2,y1:cy-s/2,x2:cx+s/2,y2:cy+s/2}}return{...base,kind:"rect",x1,y1,x2,y2}}return{...base,kind:"poly",v:vv}}return null}
function drawStroke(c,s){if(s.tool==="image"){drawImage(c,s);return}if(s.tool==="text"){drawText(c,s);return}if(s.tool==="shape"){drawShape(c,s);return}const p=s.pts;if(!p.length)return;c.save();c.lineCap=c.lineJoin="round";c.strokeStyle=c.fillStyle=s.color;
 if(s.tool==="hl"){c.globalAlpha=s.alpha??.35;c.globalCompositeOperation="multiply";c.lineWidth=s.size*4;c.beginPath();c.moveTo(p[0][0],p[0][1]);p.forEach(q=>c.lineTo(q[0],q[1]));if(p.length===1)c.lineTo(p[0][0]+.01,p[0][1]);c.stroke();c.restore();return}
 if(s.style==="pencil"&&s.tl&&tiltInk(c,s)){c.restore();return}
 if(s.style==="pencil"){const av=p.reduce((a,q)=>a+q[2],0)/p.length;c.lineWidth=s.size*(.8+av*.5);c.globalAlpha=.5+av*.45;c.beginPath();c.moveTo(p[0][0],p[0][1]);p.forEach(q=>c.lineTo(q[0],q[1]));if(p.length===1)c.lineTo(p[0][0]+.01,p[0][1]);c.stroke();c.globalAlpha*=.3;c.lineWidth*=1.9;c.stroke();c.restore();return}
 const st=s.style||"fountain",w=q=>st==="ball"?s.size:st==="brush"?s.size*(.25+(q??.5)*2):s.size*(.45+(q??.5)*1.1);
 if(p.length===1){c.beginPath();c.arc(p[0][0],p[0][1],w(p[0][2])/2,0,6.3);c.fill();c.restore();return}
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m0=i>1?[(p[i-2][0]+a[0])/2,(p[i-2][1]+a[1])/2]:a,m1=[(a[0]+b[0])/2,(a[1]+b[1])/2];c.lineWidth=w((a[2]+b[2])/2);c.beginPath();c.moveTo(m0[0],m0[1]);c.quadraticCurveTo(a[0],a[1],m1[0],m1[1]);c.stroke()}c.restore()}
const pgH=pg=>pg.h||PH;
function renderPage(cv,d,pg,live){const c=cv.getContext("2d");c.setTransform(cv.width/PW,0,0,cv.height/pgH(pg),0,0);if(pg.bg&&pg.bg.k==="pdf")pdfBackdrop(c,pg,cv);else drawBg(c,d.paper,d.tpl);pg.strokes.forEach(s=>{if(REPLAY&&cv.dataset.ed&&s.rec&&s.rec.id===REPLAY.id&&s.rec.t>REPLAY.t)return;drawStroke(c,s)});if(live)drawStroke(c,live);if(cv.dataset.ed){overlay(c,pg);cv._inkpadRendered=true}return c}
const dpr=()=>Math.min(devicePixelRatio||1,3);
function thumb(d,pg,w){const cv=document.createElement("canvas");cv.width=w*dpr();cv.height=Math.round(w*pgH(pg)/PW*dpr());cv.style.width=w+"px";cv.style.height=Math.round(w*pgH(pg)/PW)+"px";renderPage(cv,d,pg);return cv}
