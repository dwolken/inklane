const stage = document.querySelector("#stage");
const template = document.querySelector("#workspace-template");
template.replaceWith(template.content.cloneNode(true));
const review = document.querySelector("#review");
const expand = document.querySelector("#expand");
const surrounding = [...document.querySelectorAll(".skip,.topbar,.intro,.experiments,.continuity,.platforms,.workspace-foot,.desktop,footer")];
let expandedInPage = false;
expand.hidden = false;

function showFrameState() {
  const expanded = expandedInPage || document.fullscreenElement === stage;
  expand.setAttribute("aria-pressed", String(expanded));
  expand.querySelector("span").textContent = expanded ? expand.dataset.exit : expand.dataset.enter;
}
function usePageExpansion(expanded) {
  expandedInPage = expanded;
  stage.classList.toggle("expanded", expanded);
  document.body.classList.toggle("has-expanded-stage", expanded);
  surrounding.forEach(node => { node.inert = expanded; });
  showFrameState();
  expand.focus();
}
expand.addEventListener("click", async () => {
  if (expandedInPage) return usePageExpansion(false);
  if (document.fullscreenElement === stage) return document.exitFullscreen();
  // Expanding the existing frame preserves marks, selection and undo history.
  try {
    if (document.fullscreenEnabled && stage.requestFullscreen) {
      await stage.requestFullscreen();
      return;
    }
  } catch { /* A browser policy may disable native fullscreen. */ }
  usePageExpansion(true);
});
document.addEventListener("fullscreenchange", showFrameState);
function escapePageExpansion(event) {
  if (event.key !== "Escape" || !expandedInPage || event.defaultPrevented) return;
  if (event.target?.closest?.("input,textarea,[contenteditable=true],dialog[open]")) return;
  usePageExpansion(false);
}
document.addEventListener("keydown", escapePageExpansion);
review.addEventListener("load", () => {
  if (review.contentWindow.location.origin === location.origin) {
    review.contentWindow.addEventListener("keydown", escapePageExpansion);
  }
});

const shot = document.querySelector("#desktop-shot");
for (const link of document.querySelectorAll(".view-choice")) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = link.className;
  button.textContent = link.textContent;
  button.dataset.view = link.dataset.view;
  button.setAttribute("aria-controls", shot.id);
  button.setAttribute("aria-pressed", String(link.dataset.view === "notebook"));
  button.addEventListener("click", () => {
    shot.src = link.href;
    shot.alt = link.dataset.imageAlt;
    shot.parentElement.href = link.href;
    for (const choice of document.querySelectorAll("button.view-choice")) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
  });
  link.replaceWith(button);
}

const motion = document.querySelector("#motion");
const trigger = document.querySelector("#motion-link");
const movie = motion.querySelector("video");
trigger.addEventListener("click", event => {
  if (!motion.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  movie.src = trigger.href;
  motion.showModal();
  document.querySelector("#motion-close").focus();
  movie.play().catch(() => { /* Native playback controls remain available. */ });
});
document.querySelector("#motion-close").addEventListener("click", () => motion.close());
motion.addEventListener("click", event => {
  if (event.target === motion) {
    const r = motion.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) motion.close();
  }
});
motion.addEventListener("close", () => {
  movie.pause();
  movie.removeAttribute("src");
  movie.load();
  trigger.focus();
});

// Small session-only demonstrations. No file, account or browser storage is used.
const experiments=document.querySelector(".experiments");
const ink=document.querySelector("#demo-ink");
let drawing=null;
const point=event=>{const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(ink.getScreenCTM().inverse());return [Math.max(0,Math.min(600,p.x)),Math.max(0,Math.min(300,p.y))];};
ink.addEventListener("pointerdown",event=>{
  if(event.button!==0)return;event.preventDefault();ink.setPointerCapture(event.pointerId);
  drawing=document.createElementNS("http://www.w3.org/2000/svg","polyline");drawing.setAttribute("stroke",document.querySelector("#demo-color").value);drawing.setAttribute("points",point(event).join(","));ink.append(drawing);
});
ink.addEventListener("pointermove",event=>{if(drawing && ink.hasPointerCapture(event.pointerId))drawing.setAttribute("points",drawing.getAttribute("points")+" "+point(event).join(","));});
const finishDrawing=()=>{drawing=null;};
ink.addEventListener("pointerup",finishDrawing);ink.addEventListener("pointercancel",finishDrawing);
ink.addEventListener("keydown",event=>{if(event.key==="Delete" || (event.ctrlKey && event.key==="z")){ink.lastElementChild?.remove();event.preventDefault();}});
const pin=document.querySelector("#demo-pin"), card=document.querySelector("#demo-card");
function showRemark(open){card.hidden=!open;pin.setAttribute("aria-expanded",String(open));if(open)document.querySelector("#demo-remark").focus();else pin.focus();}
pin.addEventListener("click",()=>showRemark(card.hidden));document.querySelector("#demo-collapse").addEventListener("click",()=>showRemark(false));
card.addEventListener("keydown",event=>{if(event.key==="Escape"){showRemark(false);event.preventDefault();}});
const object=document.querySelector("#demo-object"), content=document.querySelector("#demo-text"), bold=document.querySelector("#demo-bold");
bold.addEventListener("click",()=>{const enabled=bold.getAttribute("aria-pressed")!=="true";bold.setAttribute("aria-pressed",String(enabled));content.style.fontWeight=enabled?"700":"400";});
for(const kind of ["move","resize"]){
 const handle=document.querySelector("#demo-"+kind);let drag=null;
 function adjust(dx,dy){const parent=object.parentElement;const w=parent.clientWidth,h=parent.clientHeight;
  if(kind==="move"){object.style.left=Math.max(0,Math.min(w-object.offsetWidth,drag.x+dx))+"px";object.style.top=Math.max(0,Math.min(h-object.offsetHeight,drag.y+dy))+"px";}
  else{object.style.width=Math.max(120,Math.min(w-object.offsetLeft,drag.w+dx))+"px";object.style.height=Math.max(76,Math.min(h-object.offsetTop,drag.h+dy))+"px";}
 }
 function snapshot(){return{x:object.offsetLeft,y:object.offsetTop,w:object.offsetWidth,h:object.offsetHeight};}
 handle.addEventListener("pointerdown",event=>{if(event.button!==0)return;event.preventDefault();drag={...snapshot(),px:event.clientX,py:event.clientY};handle.setPointerCapture(event.pointerId);});
 handle.addEventListener("pointermove",event=>{if(drag&&handle.hasPointerCapture(event.pointerId))adjust(event.clientX-drag.px,event.clientY-drag.py);});
 handle.addEventListener("pointerup",()=>drag=null);handle.addEventListener("pointercancel",()=>drag=null);
 handle.addEventListener("keydown",event=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;event.preventDefault();drag=snapshot();const step=event.shiftKey?20:5;adjust(event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0,event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0);drag=null;});
}
// Connector demonstration: an arrow stays attached between a note and a marker,
// snapping to each edge exactly like the workspace connectors. Nothing is stored.
const connectStage=document.querySelector(".connect-demo");
const connectArrow=document.querySelector("#connect-arrow"),connectHead=document.querySelector("#connect-head");
const connectNote=document.querySelector("#connect-note"),connectDot=document.querySelector("#connect-dot");
function edgePoint(box,from,to){
 const dx=to.x-from.x,dy=to.y-from.y;
 const factor=Math.min(box.w/2/Math.max(.001,Math.abs(dx)),box.h/2/Math.max(.001,Math.abs(dy)));
 return{x:from.x+dx*factor,y:from.y+dy*factor};
}
function connectBox(node){return{x:node.offsetLeft,y:node.offsetTop,w:node.offsetWidth,h:node.offsetHeight};}
function drawConnector(){
 const a=connectBox(connectNote),b=connectBox(connectDot);
 const ca={x:a.x+a.w/2,y:a.y+a.h/2},cb={x:b.x+b.w/2,y:b.y+b.h/2};
 const p=edgePoint(a,ca,cb),q=edgePoint(b,cb,ca);
 connectArrow.setAttribute("d",`M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`);
 const angle=Math.atan2(q.y-p.y,q.x-p.x),size=12;
 const left={x:q.x-size*Math.cos(angle-.45),y:q.y-size*Math.sin(angle-.45)};
 const right={x:q.x-size*Math.cos(angle+.45),y:q.y-size*Math.sin(angle+.45)};
 connectHead.setAttribute("d",`M${left.x.toFixed(1)} ${left.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}L${right.x.toFixed(1)} ${right.y.toFixed(1)}`);
}
for(const node of [connectNote,connectDot]){
 let drag=null;
 function moveTo(x,y){const w=connectStage.clientWidth,h=connectStage.clientHeight;
  node.style.left=Math.max(0,Math.min(w-node.offsetWidth,x))+"px";
  node.style.top=Math.max(0,Math.min(h-node.offsetHeight,y))+"px";drawConnector();}
 node.addEventListener("pointerdown",event=>{if(event.button!==0)return;event.preventDefault();drag={x:node.offsetLeft,y:node.offsetTop,px:event.clientX,py:event.clientY};node.setPointerCapture(event.pointerId);});
 node.addEventListener("pointermove",event=>{if(drag&&node.hasPointerCapture(event.pointerId))moveTo(drag.x+event.clientX-drag.px,drag.y+event.clientY-drag.py);});
 node.addEventListener("pointerup",()=>drag=null);node.addEventListener("pointercancel",()=>drag=null);
 node.addEventListener("keydown",event=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;event.preventDefault();
  const step=event.shiftKey?20:5;
  moveTo(node.offsetLeft+(event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0),
         node.offsetTop+(event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0));});
}
addEventListener("resize",drawConnector);
addEventListener("load",drawConnector);
drawConnector();

// Hero annotation scene: a hand-drawn underline and an arrow draw themselves
// onto the headline once per page load, the same quiet gesture as the launch motion.
const heroInk=document.getElementById("hero-ink");
if(heroInk&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
 const paths=[...heroInk.querySelectorAll("path")];
 for(const p of paths){p.style.strokeDashoffset="0";}
 heroInk.style.opacity="0";
 const wave=(x1,y1,x2,y2,amp)=>{const n=22;let d=`M${x1} ${y1}`;
  for(let i=1;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t+Math.sin(t*Math.PI*2.2)*amp*(1-Math.abs(t-.5)*.7);d+=`L${x.toFixed(2)} ${y.toFixed(2)}`;}return d;};
 const layout=()=>{
  const intro=document.querySelector(".intro"),box=intro.getBoundingClientRect();
  const h1=document.getElementById("headline"),line=h1.getClientRects();
  const px=v=>(v-box.left)/box.width*100,py=v=>(v-box.top)/box.height*100;
  const band=line.length?line[line.length-1]:h1.getBoundingClientRect();
  heroInk.querySelector(".hero-underline").setAttribute("d",
    wave(px(band.left)+.4,py(band.bottom)+1.15,px(band.right)-.4,py(band.bottom)+.75,box.height*.006));
  const anchor=h1.querySelector("span")||h1,ab=anchor.getBoundingClientRect();
  const ax=px(ab.left+ab.width*.62),ay=py(ab.top)-7.8,tx=px(ab.left+ab.width*.24),ty=py(ab.top)-.9;
  heroInk.querySelector(".hero-arrow").setAttribute("d",
    `M${ax.toFixed(2)} ${(ay+1.6).toFixed(2)}Q${(ax+1.8).toFixed(2)} ${(ay-3.4).toFixed(2)} ${tx.toFixed(2)} ${ty.toFixed(2)}`);
  const angle=Math.atan2(ty-(ay-3.4),tx-(ax+1.8)),s=2.4;
  heroInk.querySelector(".hero-arrow-head").setAttribute("d",
    `M${(tx-s*Math.cos(angle-.5)).toFixed(2)} ${(ty-s*Math.sin(angle-.5)).toFixed(2)}L${tx.toFixed(2)} ${ty.toFixed(2)}L${(tx-s*Math.cos(angle+.5)).toFixed(2)} ${(ty-s*Math.sin(angle+.5)).toFixed(2)}`);
 };
 const start=()=>{
  layout();
  heroInk.style.opacity="1";
  let delay=450;
  for(const p of paths){
   const len=Math.ceil(p.getTotalLength()||1);
   p.style.transition="none";p.style.strokeDasharray=len;p.style.strokeDashoffset=len;
  }
  void heroInk.getBoundingClientRect();
  for(const p of paths){
   const len=Math.ceil(p.getTotalLength()||1);
   p.style.transition=`stroke-dashoffset ${Math.min(1400,420+len*1.6)}ms ${delay}ms cubic-bezier(.3,.1,.2,1)`;
   p.style.strokeDashoffset="0";delay+=400;
  }
 };
 addEventListener("load",start);
 addEventListener("resize",()=>{
  layout();
  for(const p of paths){p.style.transition="none";p.style.strokeDasharray="none";p.style.strokeDashoffset="0";}
 });
}

for(const reset of document.querySelectorAll("[data-reset]"))reset.addEventListener("click",()=>{
 if(reset.dataset.reset==="draw"){ink.replaceChildren();drawing=null;}
 if(reset.dataset.reset==="remark"){document.querySelector("#demo-remark").value=experiments.dataset.demoRemark;showRemark(false);}
 if(reset.dataset.reset==="text"){object.removeAttribute("style");content.value=experiments.dataset.demoLabel;content.removeAttribute("style");bold.setAttribute("aria-pressed","false");}
 if(reset.dataset.reset==="connect"){connectNote.removeAttribute("style");connectDot.removeAttribute("style");drawConnector();}
});
