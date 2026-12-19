"use client";
import { useEffect, useState, useRef } from "react";
type Card={id:string;name:string;message:string;style:string;createdAt:number};
const templates=[
 "May your Christmas be filled with love, laughter and little miracles.",
 "Peace on earth, joy in our hearts, and hope for the year ahead.",
 "May the magic of Christmas stay with you all year long.",
 "Here's to warm hugs, happy memories, and a beautiful Christmas!",
 "Sending love to everyone spending Christmas far from home.",
 "May every home be filled with kindness, warmth and happiness.",
 "May the light of Christmas guide us toward a brighter tomorrow.",
 "Merry Christmas! Wishing you and your loved ones endless joy."
];
const themes=[{id:"classic",name:"Evergreen",bg:"#183d2f",ink:"#ffedc3",accent:"#e5ba65"},{id:"snow",name:"Snowfall",bg:"#edf1e9",ink:"#234438",accent:"#92a69a"},{id:"berry",name:"Cranberry",bg:"#7b2637",ink:"#fff0da",accent:"#e3b878"},{id:"gold",name:"Golden glow",bg:"#e2ba72",ink:"#412d1a",accent:"#fff2c5"}];
const positions=Array.from({length:40},(_,i)=>{const row=Math.floor(i/8),n=i%8, width=24+row*12;return {left:50+(n-3.5)*width/8+(row%2?1:-1),top:24+row*13+(n%2)*3};});
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];for(const word of text.split(/\s+/)){let last=lines.at(-1);if(last&&ctx.measureText(last+" "+word).width<max)lines[lines.length-1]=last+" "+word;else if(ctx.measureText(word).width>max){let chunk="";for(const ch of word){if(ctx.measureText(chunk+ch).width>max){lines.push(chunk);chunk=ch}else chunk+=ch;}if(chunk)lines.push(chunk);}else lines.push(word)}return lines;}
async function storyFile(card:Card){
 const theme=themes.find(t=>t.id===card.style)||themes[0];
 const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;const c=canvas.getContext("2d")!;
 c.fillStyle=theme.bg;c.fillRect(0,0,1080,1920);c.strokeStyle=theme.accent;c.lineWidth=3;c.strokeRect(55,55,970,1810);
 for(let i=0;i<65;i++){const x=(i*179+83)%1080,y=(i*233+91)%1920;c.globalAlpha=.22;c.fillStyle=theme.accent;c.beginPath();c.arc(x,y,2+i%5,0,Math.PI*2);c.fill();}c.globalAlpha=1;
 c.textAlign="center";c.fillStyle=theme.ink;c.font="bold 38px Georgia";c.fillText("W I S H T R E E",540,210);
 c.font="50px Georgia";c.fillText("✦",540,340);c.font="italic 68px Georgia";c.fillText("A Christmas wish",540,455);
 c.font="italic 66px Georgia";const lines=wrap(c,card.message,830);let y=880-(lines.length-1)*45;for(const line of lines){c.fillText(line,540,y);y+=90;}
 c.font="36px Georgia";c.fillText("With love, "+card.name,540,Math.max(1200,y+100),880);
 c.fillStyle=theme.accent;c.font="104px Georgia";c.fillText("✧",540,1440);c.fillStyle=theme.ink;c.font="bold 38px Arial";c.fillText("Add your wish to our Christmas tree",540,1570,950);
 c.font="25px Arial";c.fillText(location.host,540,1640,930);c.font="24px Arial";c.fillText("CHRISTMAS 2026",540,1760);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Unable to create image")),"image/png"));return new File([blob],"my-wishtree-card.png",{type:"image/png"});
}
type SoundEffect = "tap" | "shuffle" | "bell" | "success" | "copy";
const soundNotes: Record<SoundEffect, [number, number, number][]> = {
 tap: [[660,0,.09]],
 shuffle: [[530,0,.10],[790,.08,.14]],
 bell: [[880,0,.22],[1320,.025,.18]],
 success: [[523.25,0,.24],[659.25,.12,.24],[783.99,.24,.28],[1046.5,.41,.48],[1318.5,.52,.32]],
 copy: [[784,0,.10],[1046.5,.09,.16]],
};
function ring(ctx: AudioContext,kind:SoundEffect){
 const start=ctx.currentTime+.015;
 for(const [freq,offset,duration] of soundNotes[kind]){
  const oscillator=ctx.createOscillator(),gain=ctx.createGain();
  oscillator.type="sine";oscillator.frequency.value=freq;
  const t=start+offset;
  gain.gain.setValueAtTime(.001,t);
  gain.gain.exponentialRampToValueAtTime(.065,t+.012);
  gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  oscillator.connect(gain);gain.connect(ctx.destination);
  oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
  oscillator.start(t);oscillator.stop(t+duration+.02);
 }
}
export default function Home(){
 const [name,setName]=useState(""),[message,setMessage]=useState(""),[style,setStyle]=useState("classic"),[list,setList]=useState<Card[]>([]),[total,setTotal]=useState(0),[selected,setSelected]=useState<Card|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[feedError,setFeedError]=useState(""),[notice,setNotice]=useState(""),[loaded,setLoaded]=useState(false);
 const editor=useRef<HTMLElement>(null);
 const [soundOn,setSoundOn]=useState(false);
 const soundEnabled=useRef(false),audio=useRef<AudioContext|null>(null);
 useEffect(()=>{
  try{const enabled=localStorage.getItem("wishtree-sound")==="on";soundEnabled.current=enabled;setSoundOn(enabled)}catch{}
  return()=>{const ctx=audio.current;audio.current=null;if(ctx)void ctx.close().catch(()=>{})};
 },[]);
 function playSound(kind:SoundEffect){
  if(!soundEnabled.current)return;
  try{
   const AudioClass=window.AudioContext||(window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
   if(!AudioClass)return;
   const ctx=audio.current??(audio.current=new AudioClass());
   if(ctx.state==="running")ring(ctx,kind);
   else void ctx.resume().then(()=>{if(soundEnabled.current&&ctx.state==="running")ring(ctx,kind)}).catch(()=>{});
  }catch{}
 }
 function toggleSound(){
  const enabled=!soundEnabled.current;soundEnabled.current=enabled;setSoundOn(enabled);
  try{localStorage.setItem("wishtree-sound",enabled?"on":"off")}catch{}
  if(enabled)playSound("bell");else if(audio.current?.state==="running")void audio.current.suspend().catch(()=>{});
 }
 const [celebrate,setCelebrate]=useState(false);const [newCard,setNewCard]=useState(false);
 const growth=0.48+0.52*(1-Math.exp(-total/18));
 const milestone=total<10?10:total<25?25:total<50?50:total<100?100:Math.ceil((total+1)/100)*100;
 const theme=themes.find(t=>t.id===style)!;
 async function refresh(){try{const r=await fetch("/api/cards",{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json() as {cards:Card[];total:number};setList(d.cards);setTotal(d.total);setFeedError("");setLoaded(true);}catch{setFeedError("The tree is reconnecting. Try refreshing in a moment.");}}
 useEffect(()=>{refresh();const timer=setInterval(refresh,12000);const id=new URLSearchParams(location.search).get("card");if(id)fetch("/api/cards?id="+encodeURIComponent(id)).then(r=>r.ok?r.json() as Promise<{card:Card}>:null).then(d=>{if(d?.card)setSelected(d.card)}).catch(()=>{});return()=>clearInterval(timer)},[]);
 useEffect(()=>{if(!selected)return;const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setSelected(null)};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[selected]);
 const link=(card?:Card)=>location.origin+(card?"?card="+encodeURIComponent(card.id):"");
 async function copy(card?:Card){playSound("tap");try{await navigator.clipboard.writeText(link(card));playSound("copy");setNotice("Link copied! Add it to your story or status.");}catch{setNotice("Copy this link: "+link(card));}}
 async function post(e:React.FormEvent){e.preventDefault();if(busy)return;playSound("tap");setBusy(true);setError("");try{const r=await fetch("/api/cards",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,message,style})});const d=await r.json() as {error?:string;card?:Card};if(!r.ok||!d.card)throw Error(d.error||"Unable to add your wish.");setList(old=>[d.card!,...old.filter(c=>c.id!==d.card!.id)]);setTotal(n=>n+1);setMessage("");setNewCard(true);setCelebrate(true);playSound("success");setSelected(d.card);refresh();setTimeout(()=>setCelebrate(false),3200);}catch(e){setError(e instanceof Error?e.message:"Something went wrong.");}finally{setBusy(false)}}
 async function download(card:Card,share=false){playSound("tap");try{const file=await storyFile(card);if(share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:"My Christmas wish",text:"Add your wish to WishTree!",url:link(card)});return;}const url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);setNotice("Story image downloaded. Upload it to Instagram Stories or WhatsApp Status, and add your card link.");}catch(e){if((e as Error).name!=="AbortError")setNotice("Sharing wasn't available. Try downloading the image instead.");}}
 function random(){playSound("shuffle");const others=templates.filter(t=>t!==message);setMessage(others[Math.floor(Math.random()*others.length)]);}
 function cardFace(card:Card){const t=themes.find(x=>x.id===card.style)||themes[0];return <div className="wish-face" style={{background:t.bg,color:t.ink,borderColor:t.accent}}><span className="card-star">✦</span><small>Merry Christmas</small><p>{card.message}</p><span className="signature">With love, {card.name}</span></div>}
 return <main>
 <header><a className="brand" href="/"><span className="brand-icon">✦</span> WishTree<span className="brand-year">2026</span></a><div className="header-actions"><button className="outline sound-toggle" type="button" aria-pressed={soundOn} aria-label={soundOn?"Mute sound effects":"Enable sound effects"} onClick={toggleSound}><span aria-hidden="true">{soundOn?"🔔":"🔕"}</span> <span>{soundOn?"Sound on":"Sound off"}</span></button><button className="outline" onClick={()=>copy()}>Share the tree</button></div></header>
 <section className="hero"><div className="hero-copy"><div className="eyebrow"><span>✦</span> A little Christmas magic</div><h1>One tree.<br/><em>A world of wishes.</em></h1><p>Every wish makes our Christmas tree grow. Add yours, watch it come to life, and challenge your friends to make it even bigger.</p><button className="primary hero-cta" onClick={()=>{playSound("bell");editor.current?.scrollIntoView({behavior:"smooth"})}}>Add your Christmas card <span>✧</span></button><div className="counter"><span className="pulse"/> {loaded?total.toLocaleString()+" wishes on the tree":"Connecting to the tree…"}</div><div className="growth-meter"><div className="growth-label"><span>Next milestone</span><strong>{total} / {milestone} wishes</strong></div><div className="growth-track" role="progressbar" aria-label="Next wish milestone" aria-valuenow={total} aria-valuemin={0} aria-valuemax={milestone}><span style={{width:Math.min(100,total/milestone*100)+"%"}}/></div><p>Invite a friend. One wish at a time, we can grow something magical.</p></div></div>
 <div className="tree-scene" aria-label="Community Christmas tree"><div className="moon"/><div className="snowflakes">{Array.from({length:36},(_,i)=><i key={i} style={{left:(i*29%97)+"%",top:(i*37%96)+"%",opacity:.2+(i%5)*.12,width:2+i%4,height:2+i%4}}/>)}</div><div className={"tree"+(celebrate?" tree-celebrate":"")} style={{transform:"scale("+growth+")"}}><div className="tree-star">✦</div><div className="trunk"/>{[0,1,2,3,4,5].map(i=><div key={i} className="bough" style={{width:28+i*13+"%",height:33+i*2+"%",top:8+i*9+"%",zIndex:8-i,background:"linear-gradient(145deg,"+(i%2?"#37694d":"#2e6048")+",#0c3328)"}}/>)}<div className="tree-lights">{positions.map((p,i)=><span key={i} className="light" style={{left:p.left+"%",top:p.top+"%",background:i%3===0?"#eac779":"#f9f0c5",animationDelay:i*.14+"s"}}/>)}</div>{list.slice(0,30).map((card,i)=><button key={card.id} title={card.name+"'s wish"} aria-label={"Read "+card.name+"'s wish"} className={"ornament "+card.style} style={{left:positions[i].left+"%",top:positions[i].top+"%"}} onClick={()=>{playSound("bell");setNewCard(false);setSelected(card)}}>✉</button>)}</div><div className="tree-ground"/><div className="tree-caption">THE CHRISTMAS WISH TREE <span>✦</span> Tap a card to read a wish</div></div></section>
 {feedError&&<p className="status">{feedError}</p>}{notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss">×</button></div>}
 <section className="creator" ref={editor}><div className="section-head"><span className="eyebrow">Make it yours</span><h2>A wish worth sharing.</h2><p>Create a little keepsake for your Christmas story.</p></div><div className="editor-grid"><form onSubmit={post}><label htmlFor="name">Your name <small>(optional)</small></label><input id="name" value={name} maxLength={32} placeholder="e.g. Alex" onChange={e=>setName(e.target.value)}/><div className="label-line"><label htmlFor="message">Your Christmas wish</label><button type="button" className="text-btn" onClick={random}>⤨ Pick a random wish</button></div><textarea id="message" value={message} maxLength={180} minLength={3} required rows={4} placeholder="Write something warm and festive…" onChange={e=>setMessage(e.target.value)}/><div className="count">{message.length}/180</div><label>Choose a card</label><div className="themes">{themes.map(t=><button type="button" key={t.id} className={style===t.id?"theme chosen":"theme"} onClick={()=>{playSound("tap");setStyle(t.id)}} aria-pressed={style===t.id}><span style={{background:t.bg,color:t.ink}}>✦</span>{t.name}</button>)}</div><p className="privacy">Your card is public. Please avoid private information or anything unsuitable for a community Christmas tree.</p>{error&&<p role="alert" className="error">{error}</p>}<button className="primary submit" disabled={busy||message.trim().length<3}>{busy?"Hanging your card…":"Hang my card on the tree"} ✦</button></form><div className="preview"><span className="preview-label">YOUR CARD PREVIEW</span>{cardFace({id:"",name:name||"you",message:message||"May your Christmas be filled with joy, love and a little magic.",style,createdAt:0})}<p>Your wish grows the tree and becomes a shareable Christmas card.</p></div></div></section>
 <section className="community"><div className="section-head left"><span className="eyebrow">The community</span><h2>Little wishes, big joy.</h2><p>Messages from our Christmas tree.</p></div>{list.length===0?<div className="empty"><span>✧</span><h3>{loaded?"Be the first to hang a wish!":"Loading wishes…"}</h3><p>{loaded?"Start a little Christmas tradition today.":"We're connecting to the community tree."}</p></div>:<div className="feed">{list.map(c=><button key={c.id} className="feed-card" onClick={()=>{playSound("bell");setNewCard(false);setSelected(c)}}>{cardFace(c)}</button>)}</div>}</section><footer><span>✦ WishTree</span><span>Made for Christmas, shared with love.</span></footer>
 {celebrate&&<div className="santa-celebration" aria-hidden="true"><span>🎅🏻</span><span>🦌</span><span>🦌</span><span className="santa-sparkles">✦ ✨ ✦</span></div>}
 {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section role="dialog" aria-modal="true" aria-label="Christmas card" className="modal" onClick={e=>e.stopPropagation()}><button className="close" aria-label="Close" onClick={()=>setSelected(null)}>×</button><div className="eyebrow">{newCard?"Your wish is on the tree!":"A Christmas wish"}</div>{newCard&&<div className="success-santa" role="status"><span className="santa-icon" aria-hidden="true">🎅</span><div><strong>Ho ho ho! The tree just grew.</strong><p>Share your card and invite a friend to help it grow again.</p></div></div>}{cardFace(selected)}<button className="primary" onClick={()=>download(selected,true)}>Share story card</button><button className="outline dark" onClick={()=>download(selected)}>Download image · 9:16</button><button className="outline dark" onClick={()=>copy(selected)}>Copy card link</button><p className="privacy">Add the image to your Instagram Story or WhatsApp Status, and paste the card link so friends can add their wishes.</p>{notice&&<p role="status" className="modal-notice">{notice}</p>}</section></div>}
 </main>
}
