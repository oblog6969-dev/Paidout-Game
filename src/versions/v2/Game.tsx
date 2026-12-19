import { useState, useCallback, useEffect, useRef, useMemo } from "react";

const CITIES = {
  new_york: { name: "New York", difficulty: 7, mealCheap: 7, mealGood: 18, shelter: 25, coat: 60, blanket: 15, medicine: 12, winterSeverity: 4, blizzardChance: 0.12, skyline: "🗽", flavor: "The city that never sleeps doesn't care if you freeze.", bg: "linear-gradient(180deg, #0c1929 0%, #1a2a40 40%, #2c3e50 70%, #1a1a2e 100%)" },
  tokyo: { name: "Tokyo", difficulty: 6, mealCheap: 5, mealGood: 15, shelter: 20, coat: 50, blanket: 12, medicine: 8, winterSeverity: 3, blizzardChance: 0.05, skyline: "🗼", flavor: "Neon silence. Nobody sees you.", bg: "linear-gradient(180deg, #1a0a2e 0%, #2d1b4e 40%, #1a1a3e 70%, #0a0a18 100%)" },
  berlin: { name: "Berlin", difficulty: 5, mealCheap: 4, mealGood: 12, shelter: 15, coat: 40, blanket: 10, medicine: 6, winterSeverity: 4, blizzardChance: 0.15, skyline: "🏛️", flavor: "Cold concrete, colder wind.", bg: "linear-gradient(180deg, #1c1c24 0%, #2a2a38 40%, #3a3a48 70%, #1a1a22 100%)" },
  mumbai: { name: "Mumbai", difficulty: 4, mealCheap: 1.5, mealGood: 5, shelter: 6, coat: 15, blanket: 4, medicine: 2, winterSeverity: 1, blizzardChance: 0, skyline: "🕌", flavor: "Warm air, but the streets bite back.", bg: "linear-gradient(180deg, #2e1a0a 0%, #4a2a10 40%, #3a2a1a 70%, #1a1208 100%)" },
  moscow: { name: "Moscow", difficulty: 8, mealCheap: 4, mealGood: 14, shelter: 18, coat: 45, blanket: 12, medicine: 7, winterSeverity: 5, blizzardChance: 0.25, skyline: "⛪", flavor: "The cold can kill in hours.", bg: "linear-gradient(180deg, #0a1220 0%, #152238 40%, #1a2a44 70%, #080e18 100%)" },
  lagos: { name: "Lagos", difficulty: 3, mealCheap: 1, mealGood: 4, shelter: 4, coat: 10, blanket: 3, medicine: 2, winterSeverity: 0, blizzardChance: 0, skyline: "🌍", flavor: "No winter, different dangers.", bg: "linear-gradient(180deg, #1a2e0a 0%, #2a4a1a 40%, #2a3a1a 70%, #101a08 100%)" },
};

const WEATHERS = [
  { type: "Clear", sev: 1, wm: -2, icon: "☀️", desc: "Cold but clear skies.", particles: "none" },
  { type: "Overcast", sev: 1, wm: -4, icon: "☁️", desc: "Heavy grey blanket above.", particles: "none" },
  { type: "Rain", sev: 2, wm: -8, icon: "🌧️", desc: "Cold rain soaks everything.", particles: "rain" },
  { type: "Snow", sev: 3, wm: -12, icon: "❄️", desc: "Snow drifts through the streets.", particles: "snow" },
  { type: "Heavy Snow", sev: 3, wm: -15, icon: "❄️", desc: "Thick snow blankets the city.", particles: "snow-heavy" },
  { type: "Extreme Cold", sev: 4, wm: -20, icon: "🥶", desc: "Every breath burns your lungs.", particles: "frost" },
  { type: "Blizzard", sev: 5, wm: -28, icon: "🌪️", desc: "Whiteout. Deadly.", particles: "blizzard" },
];

const EVENTS = [
  { id:"wallet", cat:"moral", title:"Lost Wallet", desc:"A wallet lies in the gutter. Cash visible inside. No one around.", choices:[
    { text:"Keep the money", fx:{money:15,reputation:-8}, tag:"criminal", icon:"💰" },
    { text:"Turn it in to a shop", fx:{reputation:10,morale:8}, tag:"compassionate", icon:"🏪" },
    { text:"Take half, leave the rest", fx:{money:7,reputation:-3}, tag:"pragmatic", icon:"🤷" },
  ]},
  { id:"dumpster", cat:"survival", title:"Dumpster Find", desc:"Behind a restaurant — discarded food. Looks mostly edible.", choices:[
    { text:"Eat it", fx:{hunger:20,health:-5}, tag:"desperate", chance:0.7, failFx:{hunger:10,health:-15}, icon:"🍕" },
    { text:"Leave it", fx:{morale:-3}, tag:"cautious", icon:"🚶" },
    { text:"Share with someone", fx:{hunger:10,reputation:5,morale:5}, tag:"compassionate", icon:"🤝" },
  ]},
  { id:"mugger", cat:"survival", title:"Dark Alley", desc:"A figure blocks your path. Demands everything you have.", choices:[
    { text:"Hand it over", fx:{money:-10,morale:-8}, tag:"cautious", icon:"🙌" },
    { text:"Fight back", fx:{health:-12,energy:-15}, tag:"aggressive", chance:0.5, failFx:{health:-20,money:-15,energy:-20}, icon:"👊" },
    { text:"Run for it", fx:{energy:-20}, tag:"cautious", chance:0.7, failFx:{health:-10,money:-10}, icon:"🏃" },
  ]},
  { id:"charity", cat:"opportunity", title:"Warm Soup", desc:"A charity van. Hot soup, fresh bread, kind faces.", choices:[
    { text:"Join the line", fx:{hunger:25,warmth:5,morale:5}, tag:"pragmatic", icon:"🍲" },
    { text:"Let others go first", fx:{hunger:10,reputation:5,morale:8}, tag:"compassionate", icon:"🫶" },
    { text:"Too proud", fx:{energy:-5}, tag:"pragmatic", icon:"😤" },
  ]},
  { id:"shelter_spot", cat:"survival", title:"Hidden Alcove", desc:"A dry spot behind a building. Sheltered from the wind.", choices:[
    { text:"Claim it", fx:{warmth:10,morale:5}, tag:"pragmatic", icon:"🏕️" },
    { text:"Share the spot", fx:{warmth:5,reputation:5}, tag:"compassionate", icon:"🤝" },
    { text:"Remember for later", fx:{morale:3}, tag:"cautious", icon:"📝" },
  ]},
  { id:"sick", cat:"moral", title:"Someone Worse Off", desc:"A person lies shivering on the ground. Clearly very sick.", choices:[
    { text:"Call for help", fx:{energy:-10,reputation:5,morale:5}, tag:"compassionate", icon:"📞" },
    { text:"Give your blanket", fx:{warmth:-15,reputation:12,morale:10}, tag:"compassionate", icon:"🛏️", needsItem:"blanket" },
    { text:"Walk past", fx:{morale:-5,reputation:-3}, tag:"pragmatic", icon:"🚶" },
  ]},
  { id:"odd_job", cat:"opportunity", title:"Quick Work", desc:"Shop owner needs help unloading a truck. Pays cash.", choices:[
    { text:"Do it", fx:{money:8,energy:-25,hunger:-10}, tag:"pragmatic", icon:"📦" },
    { text:"Negotiate more", fx:{money:12,energy:-25,hunger:-10}, tag:"pragmatic", chance:0.5, failFx:{}, icon:"🤑" },
    { text:"Pass", fx:{}, tag:"cautious", icon:"✋" },
  ]},
  { id:"gamble", cat:"risk", title:"Street Game", desc:"Card game on a milk crate. They wave you over with grins.", choices:[
    { text:"Bet $5", fx:{money:10}, tag:"criminal", chance:0.4, failFx:{money:-5,morale:-5}, icon:"🎰" },
    { text:"Watch and learn", fx:{morale:3}, tag:"cautious", icon:"👀" },
    { text:"Walk away", fx:{}, tag:"cautious", icon:"🚶" },
  ]},
  { id:"medicine", cat:"opportunity", title:"Pharmacy Bag", desc:"Someone dropped a bag on a bench. Medicine and bandages inside.", choices:[
    { text:"Keep it all", fx:{health:10}, tag:"pragmatic", addItem:"medicine", icon:"💊" },
    { text:"Return it", fx:{reputation:8,morale:5}, tag:"compassionate", icon:"🏥" },
    { text:"Take just the medicine", fx:{health:5}, tag:"pragmatic", icon:"💉" },
  ]},
  { id:"dog", cat:"survival", title:"Stray Dog", desc:"A skinny dog follows you. Whimpering. Hopeful eyes.", choices:[
    { text:"Share your food", fx:{hunger:-10,morale:12,reputation:3}, tag:"compassionate", icon:"🦴" },
    { text:"Shoo it away", fx:{morale:-3}, tag:"pragmatic", icon:"👋" },
    { text:"Let it follow", fx:{morale:8,warmth:3}, tag:"compassionate", icon:"🐕" },
  ]},
  { id:"police", cat:"survival", title:"Move Along", desc:"Officers tell you to leave. This area is off-limits.", choices:[
    { text:"Comply quietly", fx:{morale:-8,warmth:-5}, tag:"cautious", icon:"🚔" },
    { text:"Plead your case", fx:{morale:-3}, tag:"pragmatic", chance:0.4, failFx:{morale:-10,reputation:-5}, icon:"🗣️" },
    { text:"Argue", fx:{reputation:-5,morale:-5}, tag:"aggressive", icon:"😡" },
  ]},
  { id:"kindness", cat:"opportunity", title:"Kind Stranger", desc:"Someone stops. Hands you a warm drink and a few bills.", choices:[
    { text:"Thank them warmly", fx:{money:5,warmth:8,morale:10,hunger:5}, tag:"compassionate", icon:"🙏" },
    { text:"Ask about work", fx:{money:5,warmth:5,morale:8}, tag:"pragmatic", icon:"💼" },
    { text:"Take it silently", fx:{money:5,warmth:5}, tag:"cautious", icon:"😶" },
  ]},
  { id:"theft", cat:"risk", title:"Open Register", desc:"Corner store. Register wide open. Clerk has his back turned.", choices:[
    { text:"Grab and run", fx:{money:30,reputation:-20}, tag:"criminal", chance:0.5, failFx:{health:-10,reputation:-15}, icon:"💸" },
    { text:"Buy something", fx:{money:-3,hunger:15,morale:3}, tag:"honest", icon:"🛒" },
    { text:"Leave quietly", fx:{morale:3}, tag:"honest", icon:"🚪" },
  ]},
  { id:"storm_caught", cat:"survival", title:"Caught Outside", desc:"Wind howls. Temperature drops fast. You're exposed.", choices:[
    { text:"Sprint for shelter", fx:{energy:-15,warmth:5}, tag:"cautious", icon:"🏃" },
    { text:"Endure it", fx:{warmth:-15,health:-8}, tag:"aggressive", icon:"🧊" },
    { text:"Ask a shop for refuge", fx:{warmth:10}, tag:"compassionate", chance:0.6, failFx:{warmth:-10,morale:-5}, icon:"🏪" },
  ]},
];

const REVELATIONS = {
  5: { title:"Uneasy Feeling", desc:"Your supervisor leans close: \"Don't ask where the shipments go. Better that way.\"", choices:[
    { text:"Ignore it", fx:{morale:-3}, tag:"cautious", icon:"🙈" },
    { text:"Ask questions", fx:{morale:3}, tag:"compassionate", icon:"❓" },
    { text:"Note it mentally", fx:{}, tag:"cautious", icon:"📝" },
  ]},
  10: { title:"The Truth", desc:"You discover the operation launders money through shell accounts. Your work is part of it.", choices:[
    { text:"Keep working", fx:{morale:-10,reputation:-5}, tag:"criminal", icon:"💰" },
    { text:"Confront your boss", fx:{morale:5,reputation:5}, tag:"aggressive", icon:"😤" },
    { text:"Gather evidence", fx:{morale:3}, tag:"honest", icon:"🔍" },
  ]},
  20: { title:"Point of No Return", desc:"Someone got hurt because of the operation. You know too much now.", choices:[
    { text:"Quit the job", fx:{morale:15,reputation:10}, tag:"honest", quitJob:true, icon:"🚪" },
    { text:"Keep going", fx:{morale:-15,reputation:-10}, tag:"criminal", icon:"😔" },
    { text:"Whistleblow", fx:{morale:10,reputation:15}, tag:"compassionate", quitJob:true, icon:"📢" },
  ]},
};

const ENDINGS = [
  { id:"fallen", name:"The Fallen", test:(s)=>s.health<=0, desc:"The city claimed another soul. You deserved better.", color:"#8b2020", icon:"💀" },
  { id:"criminal", name:"The Criminal", test:(s,t)=>s.reputation<25&&t.criminal>20, desc:"You survived. But what did it cost your soul?", color:"#6b2fa0", icon:"🔒" },
  { id:"hero", name:"The Community Hero", test:(s)=>s.reputation>75, desc:"With nothing, you gave everything. The city remembers.", color:"#1a8a5a", icon:"🌟" },
  { id:"billionaire", name:"The Billionaire", test:(s)=>s.money>1e8, desc:"From zero to the summit. The view is lonely up here.", color:"#b8960c", icon:"👑" },
  { id:"entrepreneur", name:"The Entrepreneur", test:(s)=>s.money>50000, desc:"You built something from nothing.", color:"#2070b0", icon:"📈" },
  { id:"survivor", name:"The Survivor", test:()=>true, desc:"You made it. Barely. But you made it through.", color:"#505050", icon:"🔥" },
];

const clamp = (v, lo=0, hi=100) => Math.max(lo, Math.min(hi, v));
const fmt = n => { if(n>=1e9) return `$${(n/1e9).toFixed(1)}B`; if(n>=1e6) return `$${(n/1e6).toFixed(1)}M`; if(n>=1e3) return `$${(n/1e3).toFixed(1)}K`; return `$${Math.floor(n)}`; };
const sal = d => Math.pow(2, d-1);
const txr = d => d<=10?0:d<=20?0.3:0.5;
const strs = d => { if(d<15) return {hp:0,mp:0,inj:0}; if(d<20) return {hp:2,mp:3,inj:0}; if(d<25) return {hp:5,mp:5,inj:.1}; return {hp:8,mp:8,inj:.2}; };

function genW(c) {
  const r = Math.random();
  if(r<c.blizzardChance) return WEATHERS[6];
  if(r<c.blizzardChance+.08) return WEATHERS[5];
  if(c.winterSeverity>=3&&r<.45) return WEATHERS[Math.random()<.5?3:4];
  if(r<.6) return WEATHERS[2];
  if(r<.8) return WEATHERS[1];
  return WEATHERS[0];
}

function pickEv(day, used) {
  if(REVELATIONS[day]) return {...REVELATIONS[day], id:`rev_${day}`, cat:"revelation"};
  const avail = EVENTS.filter(e=>!used.has(e.id));
  const pool = avail.length>0?avail:EVENTS;
  return pool[Math.floor(Math.random()*pool.length)];
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bitter:ital,wght@0,300;0,400;0,600;0,700;1,400&family=DM+Mono:wght@300;400;500&display=swap');
:root{--bg:#090b10;--sf:#10131a;--sf2:#161a24;--bd:#1e2230;--tx:#c8ccd4;--txd:#6a7080;--txb:#eaecf0;--ac:#4a9e8e;--dn:#c0392b;--wn:#d4920a;--mn:DM Mono,monospace;--sr:Bitter,Georgia,serif}
*{box-sizing:border-box;margin:0;padding:0}
@keyframes snowfall{0%{transform:translateY(-10px) translateX(0);opacity:0}10%{opacity:1}90%{opacity:.8}100%{transform:translateY(100vh) translateX(40px);opacity:0}}
@keyframes rainfall{0%{transform:translateY(-10px);opacity:0}10%{opacity:.6}100%{transform:translateY(100vh);opacity:0}}
@keyframes blizzWind{0%{transform:translateY(-10px) translateX(0);opacity:0}10%{opacity:1}100%{transform:translateY(80vh) translateX(120px);opacity:0}}
@keyframes frostP{0%,100%{opacity:.08}50%{opacity:.22}}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideIn{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
@keyframes pulseG{0%,100%{box-shadow:0 0 0 0 rgba(74,158,142,0)}50%{box-shadow:0 0 24px 4px rgba(74,158,142,.12)}}
@keyframes dangerP{0%,100%{opacity:1}50%{opacity:.5}}
@keyframes floatUp{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-36px)}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.02)}}
.ptcl{position:fixed;pointer-events:none;z-index:10}
.p-snow{width:4px;height:4px;background:#fff;border-radius:50%;animation:snowfall linear infinite;opacity:0}
.p-rain{width:1px;height:12px;background:linear-gradient(transparent,rgba(150,180,220,.5));animation:rainfall linear infinite}
.p-bliz{width:5px;height:5px;background:#fff;border-radius:50%;filter:blur(1px);animation:blizzWind linear infinite}
.frost-ov{position:fixed;inset:0;background:radial-gradient(ellipse at top,rgba(180,220,255,.07) 0%,transparent 60%),radial-gradient(ellipse at bottom left,rgba(180,220,255,.04) 0%,transparent 40%);pointer-events:none;animation:frostP 4s ease infinite;z-index:5}
.act-card{padding:10px 12px;background:var(--sf2);border:1px solid var(--bd);border-radius:10px;cursor:pointer;transition:all .25s cubic-bezier(.4,0,.2,1);text-align:left;position:relative;overflow:hidden;color:var(--tx);font-family:var(--sr)}
.act-card:hover:not(:disabled){border-color:var(--ac);transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.3)}
.act-card:active:not(:disabled){transform:translateY(0)}
.act-card:disabled{opacity:.2;cursor:not-allowed;filter:grayscale(.5)}
.act-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:var(--ac);opacity:0;transition:opacity .25s}
.act-card:hover:not(:disabled)::before{opacity:1}
.ch-btn{padding:12px 16px;background:var(--sf);border:1px solid var(--bd);border-radius:10px;cursor:pointer;transition:all .2s;text-align:left;display:flex;align-items:center;gap:10px;color:var(--tx);font-family:var(--sr);font-size:14px}
.ch-btn:hover{border-color:var(--ac);background:rgba(74,158,142,.08);transform:translateX(4px)}
.end-btn{padding:14px;background:linear-gradient(135deg,rgba(74,158,142,.1),rgba(74,158,142,.04));border:1px solid rgba(74,158,142,.25);border-radius:12px;color:var(--ac);cursor:pointer;font-family:var(--mn);font-size:13px;font-weight:500;letter-spacing:1px;transition:all .3s;animation:pulseG 3s infinite}
.end-btn:hover{background:linear-gradient(135deg,rgba(74,158,142,.18),rgba(74,158,142,.08));transform:translateY(-1px)}
.city-card{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:18px;cursor:pointer;transition:all .3s cubic-bezier(.4,0,.2,1);position:relative;overflow:hidden}
.city-card:hover{border-color:var(--ac);transform:translateY(-4px);box-shadow:0 12px 40px rgba(0,0,0,.4)}
.city-card::after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;background:var(--ac);transform:scaleX(0);transition:transform .3s}
.city-card:hover::after{transform:scaleX(1)}
`;

function Particles({ type }) {
  const pts = useMemo(() => {
    if(type==="none") return [];
    const n = type==="blizzard"?70:type==="snow-heavy"?45:type==="rain"?55:type==="snow"?25:0;
    return Array.from({length:n},(_,i)=>({id:i,left:Math.random()*100,delay:Math.random()*5,dur:type==="rain"?.5+Math.random()*.4:type==="blizzard"?2+Math.random()*2:4+Math.random()*6,sz:type==="rain"?1:2+Math.random()*3}));
  }, [type]);
  if(type==="frost") return <div className="frost-ov"/>;
  if(type==="none") return null;
  const cls = type==="rain"?"p-rain":type.includes("blizzard")?"p-bliz":"p-snow";
  return <>{type==="blizzard"&&<div className="frost-ov"/>}{pts.map(p=><div key={p.id} className={`ptcl ${cls}`} style={{left:`${p.left}%`,animationDuration:`${p.dur}s`,animationDelay:`${p.delay}s`,width:type==="rain"?1:p.sz,height:type==="rain"?8+p.sz*3:p.sz}}/>)}</>;
}

function StatRing({value,label,icon,color,danger}:{value:any;label:any;icon:any;color:any;danger?:any}) {
  const r=22,c=2*Math.PI*r,off=c-(value/100)*c;
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
      <div style={{position:"relative",width:56,height:56,animation:danger?"dangerP 1s infinite":"none"}}>
        <svg width="56" height="56" viewBox="0 0 56 56" style={{transform:"rotate(-90deg)"}}>
          <circle cx="28" cy="28" r={r} fill="none" stroke="var(--bd)" strokeWidth="4"/>
          <circle cx="28" cy="28" r={r} fill="none" stroke={value<25?"#c0392b":color} strokeWidth="4" strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" style={{transition:"stroke-dashoffset .8s ease,stroke .3s"}}/>
        </svg>
        <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{icon}</div>
      </div>
      <div style={{fontFamily:"var(--mn)",fontSize:11,color:value<25?"#c0392b":"var(--txd)",fontWeight:500}}>{value}</div>
      <div style={{fontFamily:"var(--mn)",fontSize:8,color:"var(--txd)",letterSpacing:1,textTransform:"uppercase"}}>{label}</div>
    </div>
  );
}

function CityScene({city,weather}) {
  return (
    <div style={{position:"relative",width:"100%",height:140,borderRadius:16,overflow:"hidden",background:city.bg,marginBottom:14,animation:"breathe 8s ease infinite"}}>
      {[...Array(18)].map((_,i)=><div key={i} style={{position:"absolute",width:2,height:2,borderRadius:"50%",background:`rgba(255,255,255,${weather?.sev>=3?.1:.3+Math.random()*.3})`,left:`${(i*37+11)%100}%`,top:`${(i*23+5)%40}%`}}/>)}
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:60}}>
        <svg width="100%" height="60" viewBox="0 0 400 60" preserveAspectRatio="none">
          <path d="M0,60 L0,35 L20,35 L20,25 L30,25 L30,15 L35,15 L35,25 L50,25 L50,30 L65,30 L65,18 L70,18 L70,10 L78,10 L78,18 L85,18 L85,30 L100,30 L100,22 L115,22 L115,35 L130,35 L130,20 L140,20 L140,8 L148,5 L156,8 L156,20 L170,20 L170,35 L190,35 L190,28 L200,28 L200,15 L210,15 L210,28 L225,28 L225,35 L245,35 L245,25 L255,25 L255,12 L260,12 L260,25 L275,25 L275,30 L290,30 L290,20 L300,20 L300,35 L320,35 L320,22 L330,22 L330,30 L350,30 L350,18 L360,18 L360,30 L375,30 L375,35 L400,35 L400,60 Z" fill="rgba(0,0,0,.55)"/>
        </svg>
        {[...Array(14)].map((_,i)=><div key={i} style={{position:"absolute",bottom:12+Math.random()*28,left:`${8+i*6.2}%`,width:3,height:4,background:`rgba(255,220,120,${.25+Math.random()*.5})`,borderRadius:1}}/>)}
      </div>
      {/* Character silhouette */}
      <div style={{position:"absolute",bottom:4,left:"50%",transform:"translateX(-50%)",fontSize:32,filter:"drop-shadow(0 0 8px rgba(0,0,0,.6))",opacity:.7}}>🧍</div>
      <div style={{position:"absolute",top:12,left:16,fontFamily:"var(--mn)",fontSize:9,letterSpacing:3,color:"rgba(255,255,255,.25)",textTransform:"uppercase"}}>{city.name}</div>
      <div style={{position:"absolute",top:8,right:16,fontSize:30,opacity:.7,filter:weather?.sev>=4?"drop-shadow(0 0 10px rgba(200,220,255,.3))":"none"}}>{weather?.icon}</div>
      <div style={{position:"absolute",bottom:8,right:14,fontFamily:"var(--sr)",fontSize:11,fontStyle:"italic",color:"rgba(255,255,255,.3)",maxWidth:200,textAlign:"right"}}>{weather?.desc}</div>
    </div>
  );
}

export default function Game() {
  const [screen,setScreen]=useState("title");
  const [cityId,setCityId]=useState(null);
  const [day,setDay]=useState(0);
  const [stats,setStats]=useState({health:70,warmth:30,hunger:40,morale:50,energy:60,reputation:50});
  const [money,setMoney]=useState(0);
  const [hasJob,setHasJob]=useState(true);
  const [quitDay,setQuitDay]=useState(null);
  const [ap,setAp]=useState(4);
  const [weather,setWeather]=useState(null);
  const [event,setEvent]=useState(null);
  const [inventory,setInventory]=useState([]);
  const [usedIds,setUsedIds]=useState(new Set());
  const [tags,setTags]=useState({compassionate:0,pragmatic:0,criminal:0,cautious:0,aggressive:0,honest:0});
  const [ending,setEnding]=useState(null);
  const [dayLog,setDayLog]=useState([]);
  const [injured,setInjured]=useState(false);
  const [floats,setFloats]=useState([]);
  const [trans,setTrans]=useState(false);
  const logRef=useRef(null);
  const fid=useRef(0);
  const city=cityId?CITIES[cityId]:null;

  const addFloat=useCallback((text,color)=>{const id=++fid.current;setFloats(p=>[...p,{id,text,color}]);setTimeout(()=>setFloats(p=>p.filter(f=>f.id!==id)),1600);},[]);
  const addLog=useCallback(msg=>setDayLog(p=>[...p,msg]),[]);
  useEffect(()=>{if(logRef.current)logRef.current.scrollTop=logRef.current.scrollHeight},[dayLog]);

  const doEnd=useCallback((s,m)=>{
    const st={...s,money:m};
    for(const e of ENDINGS){if(e.test(st,tags)){setEnding(e);setScreen("ending");return;}}
    setEnding(ENDINGS[ENDINGS.length-1]);setScreen("ending");
  },[tags]);

  const startDay=useCallback((cd,cs,cm,cj,ci)=>{
    const nd=cd+1;
    if(nd>30){doEnd(cs,cm);return;}
    setTrans(true);
    setTimeout(()=>{
      const c=CITIES[cityId],w=genW(c),logs=[];
      let s={...cs};
      s.hunger=clamp(s.hunger-15);s.energy=clamp(s.energy-10);s.warmth=clamp(s.warmth+w.wm);
      if(c.winterSeverity===0) s.warmth=clamp(s.warmth+15);
      if(s.warmth<20){s.health=clamp(s.health-5);logs.push("The cold gnaws at your health.");}
      if(s.hunger<15){s.health=clamp(s.health-3);s.morale=clamp(s.morale-3);logs.push("Hunger weakens you.");}
      if(s.health<=0){s.health=0;setStats(s);setDay(nd);setWeather(w);doEnd(s,cm);return;}
      const ev=pickEv(nd,usedIds);
      setUsedIds(p=>new Set([...p,ev.id]));
      setDay(nd);setStats(s);setWeather(w);setAp(4);setEvent(ev);setDayLog(logs);setInjured(false);setTrans(false);
    },700);
  },[cityId,usedIds,doEnd]);

  const doAction=type=>{
    if(ap<=0)return;
    let s={...stats},m=money,na=ap,inv=[...inventory],msg="",job=hasJob,inj=injured;
    const c=city;
    switch(type){
      case "work":{
        if(!job||inj)return;
        const g=sal(day),t=txr(day),net=g*(1-t),st=strs(day);
        s.health=clamp(s.health-st.hp);s.morale=clamp(s.morale-st.mp);s.energy=clamp(s.energy-15);
        if(st.inj>0&&Math.random()<st.inj){s.health=clamp(s.health-15);inj=true;msg=`Earned ${fmt(net)}. Injured!`;addFloat("-15 HP","#c0392b");}
        else msg=`Earned ${fmt(net)}${t>0?` (${t*100}% tax)`:""}`;
        addFloat(`+${fmt(net)}`,"#d4920a");if(st.hp>0)addFloat(`-${st.hp} HP`,"#c0392b");
        m+=net;na-=2;break;
      }
      case "eat_cheap":if(m<c.mealCheap)return;m-=c.mealCheap;s.hunger=clamp(s.hunger+25);s.health=clamp(s.health+2);msg="Cheap meal.";addFloat("+25 🍞","#d4920a");na-=1;break;
      case "eat_good":if(m<c.mealGood)return;m-=c.mealGood;s.hunger=clamp(s.hunger+40);s.morale=clamp(s.morale+5);s.health=clamp(s.health+5);msg="Good meal.";addFloat("+40 🍞","#d4920a");na-=1;break;
      case "sleep_rough":s.energy=clamp(s.energy+30);s.warmth=clamp(s.warmth-10);s.health=clamp(s.health-3);
        if(inv.includes("blanket")){s.warmth=clamp(s.warmth+10);msg="Slept rough. Blanket helped.";}else msg="Slept rough. Cold and exposed.";
        addFloat("+30 ⚡","#3498db");na-=2;break;
      case "sleep_shelter":if(m<c.shelter)return;m-=c.shelter;s.energy=clamp(s.energy+50);s.warmth=clamp(s.warmth+10);s.morale=clamp(s.morale+5);msg="A roof tonight.";addFloat("+50 ⚡","#3498db");na-=2;break;
      case "buy_coat":if(m<c.coat||inv.includes("coat"))return;m-=c.coat;inv.push("coat");msg="Warm coat acquired.";addFloat("🧥 Got it!","var(--ac)");na-=1;break;
      case "buy_blanket":if(m<c.blanket||inv.includes("blanket"))return;m-=c.blanket;inv.push("blanket");msg="Blanket acquired.";addFloat("🛏️ Got it!","var(--ac)");na-=1;break;
      case "buy_medicine":if(m<c.medicine)return;m-=c.medicine;s.health=clamp(s.health+15);msg="Took medicine.";addFloat("+15 ❤️","#1a8a5a");na-=1;break;
      case "beg":if(Math.random()<.35){const g=Math.floor(Math.random()*5)+1;m+=g;s.reputation=clamp(s.reputation-3);msg=`Received ${fmt(g)}.`;addFloat(`+${fmt(g)}`,"#d4920a");}else{s.reputation=clamp(s.reputation-2);s.morale=clamp(s.morale-3);msg="No one stopped.";}na-=1;break;
      case "search":s.energy=clamp(s.energy-10);if(Math.random()<.4){s.hunger=clamp(s.hunger+15);msg="Found food!";addFloat("+15 🍞","#d4920a");}else if(Math.random()<.15){s.health=clamp(s.health-10);msg="Hurt searching.";addFloat("-10 ❤️","#c0392b");}else msg="Nothing useful.";na-=1;break;
      case "help":s.energy=clamp(s.energy-10);s.reputation=clamp(s.reputation+5);if(Math.random()<.25){s.morale=clamp(s.morale+8);s.hunger=clamp(s.hunger+10);msg="Helped someone. They shared food.";}else{s.morale=clamp(s.morale+5);msg="Helped someone.";}addFloat("+5 ⭐","var(--ac)");na-=1;break;
      case "crime":s.energy=clamp(s.energy-10);if(Math.random()<(0.5+(inv.includes("lockpick")?.2:0))){const l=Math.floor(Math.random()*40)+10;m+=l;s.reputation=clamp(s.reputation-8);msg=`Got away with ${fmt(l)}.`;addFloat(`+${fmt(l)}`,"#d4920a");}else{s.health=clamp(s.health-10);s.reputation=clamp(s.reputation-15);msg="Caught. Beaten.";addFloat("-10 ❤️","#c0392b");}na-=2;break;
      case "rest":s.energy=clamp(s.energy+15);msg="Rested.";addFloat("+15 ⚡","#3498db");na-=1;break;
      case "quit":job=false;msg="You quit. No going back.";setQuitDay(day);break;
      default:return;
    }
    if(inv.includes("coat"))s.warmth=clamp(s.warmth+3);
    if(m<0)m=0;
    setStats(s);setMoney(m);setAp(na);setInventory(inv);setHasJob(job);setInjured(inj);addLog(msg);
    if(s.health<=0)doEnd(s,m);
  };

  const chooseEv=ch=>{
    let s={...stats},m=money,inv=[...inventory],job=hasJob,fx:any=ch.fx,msg="";
    if(ch.chance&&Math.random()>ch.chance){fx=ch.failFx||{};msg="It went wrong. ";}
    if(ch.quitJob){job=false;setQuitDay(day);msg+="You left the job. ";}
    if(ch.addItem)inv.push(ch.addItem);
    if(ch.needsItem&&!inv.includes(ch.needsItem)){addLog("You don't have that.");return;}
    (Object.entries(fx) as [string, any][]).forEach(([k,v])=>{if(k==="money")m=Math.max(0,m+v);else if(s[k]!==undefined)s[k]=clamp(s[k]+v);});
    if(ch.tag){const tk=["compassionate","pragmatic","criminal","cautious","aggressive","honest"].find(t=>ch.tag.includes(t));if(tk)setTags(p=>({...p,[tk]:p[tk]+5}));}
    (Object.entries(fx) as [string, any][]).forEach(([k,v])=>{if(v>0)addFloat(`+${k==="money"?fmt(v):v} ${k==="money"?"💰":k==="health"?"❤️":k==="warmth"?"🔥":k==="hunger"?"🍞":k==="morale"?"😊":k==="energy"?"⚡":"⭐"}`,v>0?"var(--ac)":"#c0392b");if(v<0)addFloat(`${k==="money"?fmt(v):v} ${k==="health"?"❤️":k==="warmth"?"🔥":"📉"}`,"#c0392b");});
    addLog(msg+(Object.keys(fx).length===0?"No immediate effect.":""));
    setStats(s);setMoney(m);setInventory(inv);setHasJob(job);setEvent(null);
    if(s.health<=0)doEnd(s,m);
  };

  const endDay=()=>{if(event)return;startDay(day,stats,money,hasJob,injured);};
  const startGame=cid=>{
    setCityId(cid);setDay(0);setStats({health:70,warmth:30,hunger:40,morale:50,energy:60,reputation:50});
    setMoney(0);setHasJob(true);setQuitDay(null);setAp(4);setInventory([]);setUsedIds(new Set());
    setTags({compassionate:0,pragmatic:0,criminal:0,cautious:0,aggressive:0,honest:0});
    setEnding(null);setInjured(false);setDayLog([]);setFloats([]);setScreen("game");
    setTimeout(()=>{const c=CITIES[cid],w=genW(c),ev=pickEv(1,new Set());setDay(1);setWeather(w);setAp(4);setEvent(ev);setDayLog([c.flavor]);},100);
  };

  // ═══════ TITLE ═══════
  if(screen==="title") return (
    <div style={{minHeight:"100vh",background:"var(--bg)",color:"var(--tx)",fontFamily:"var(--sr)"}}>
      <style>{CSS}</style>
      <Particles type="snow"/>
      <div style={{position:"relative",zIndex:20,maxWidth:560,margin:"0 auto",padding:"40px 20px",minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
        <div style={{animation:"fadeUp 1s ease",textAlign:"center"}}>
          <div style={{fontFamily:"var(--mn)",fontSize:10,letterSpacing:8,color:"var(--txd)",marginBottom:20}}>DAY ZERO</div>
          <h1 style={{fontSize:50,fontWeight:700,color:"var(--txb)",lineHeight:1.1}}>Life Survival</h1>
          <div style={{width:60,height:2,background:"var(--ac)",margin:"20px auto",borderRadius:1}}/>
          <p style={{color:"var(--txd)",fontSize:17,lineHeight:1.7,maxWidth:380,margin:"0 auto 40px",fontStyle:"italic"}}>
            You have nothing. No money. No shelter. No one.<br/>30 days. One job. Every choice matters.
          </p>
        </div>
        <div style={{fontFamily:"var(--mn)",fontSize:10,letterSpacing:3,color:"var(--txd)",marginBottom:18,animation:"fadeUp 1s ease .3s both"}}>SELECT YOUR CITY</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12,width:"100%",maxWidth:480}}>
          {Object.entries(CITIES).map(([id,c],i)=>(
            <div key={id} className="city-card" onClick={()=>startGame(id)} style={{animation:`fadeUp .6s ease ${.4+i*.1}s both`}}>
              <div style={{background:c.bg,borderRadius:10,height:52,marginBottom:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,position:"relative",overflow:"hidden"}}>
                {c.skyline}
                <div style={{position:"absolute",bottom:0,left:0,right:0,height:20}}>
                  <svg width="100%" height="20" viewBox="0 0 200 20" preserveAspectRatio="none">
                    <path d="M0,20 L0,12 L15,12 L15,8 L25,8 L25,5 L30,5 L30,8 L45,8 L45,10 L60,10 L60,6 L70,6 L70,3 L78,3 L78,6 L90,6 L90,10 L110,10 L110,7 L120,7 L120,12 L140,12 L140,8 L155,8 L155,12 L175,12 L175,8 L185,8 L185,12 L200,12 L200,20 Z" fill="rgba(0,0,0,.5)"/>
                  </svg>
                </div>
              </div>
              <div style={{fontFamily:"var(--sr)",fontSize:16,fontWeight:600,color:"var(--txb)",marginBottom:4}}>{c.name}</div>
              <div style={{display:"flex",gap:3,marginBottom:6}}>
                {[...Array(5)].map((_,j)=><div key={j} style={{width:18,height:4,borderRadius:2,background:j<Math.ceil(c.difficulty/2)?"var(--ac)":"var(--bd)",transition:"all .3s"}}/>)}
              </div>
              <div style={{fontFamily:"var(--sr)",fontSize:12,color:"var(--txd)",fontStyle:"italic",lineHeight:1.5}}>{c.flavor}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ═══════ ENDING ═══════
  if(screen==="ending"&&ending){
    const ws=Math.min(100,Math.log2(money+1)*3.3),hs=stats.health,rs=stats.reputation,ds=(day/30)*100;
    const total=Math.round((ws+hs+rs+ds)/4);
    return (
      <div style={{minHeight:"100vh",background:"var(--bg)",color:"var(--tx)",fontFamily:"var(--sr)"}}>
        <style>{CSS}</style>
        <div style={{position:"relative",zIndex:20,maxWidth:480,margin:"0 auto",padding:"60px 20px",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh"}}>
          <div style={{animation:"fadeUp .8s ease"}}>
            <div style={{fontFamily:"var(--mn)",fontSize:10,letterSpacing:4,color:"var(--txd)",textAlign:"center"}}>GAME OVER — DAY {day}</div>
            <div style={{width:80,height:3,background:ending.color,margin:"20px auto",borderRadius:2}}/>
            <div style={{textAlign:"center",fontSize:56,marginBottom:8,animation:"fadeUp .6s ease .3s both"}}>{ending.icon}</div>
            <h1 style={{fontSize:36,fontWeight:700,color:"var(--txb)",textAlign:"center",marginBottom:8}}>{ending.name}</h1>
            <p style={{textAlign:"center",color:"var(--txd)",fontSize:16,fontStyle:"italic",lineHeight:1.7,maxWidth:360,margin:"0 auto 32px"}}>{ending.desc}</p>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,width:"100%",maxWidth:420,animation:"fadeUp .8s ease .5s both"}}>
            {[{l:"Wealth",v:fmt(money),c:"#d4920a"},{l:"Health",v:stats.health,c:"#c0392b"},{l:"Rep",v:stats.reputation,c:"var(--ac)"},{l:"Score",v:total,c:"var(--txb)"}].map((x,i)=>(
              <div key={i} style={{background:"var(--sf)",borderRadius:10,padding:14,textAlign:"center"}}>
                <div style={{fontFamily:"var(--mn)",fontSize:9,color:"var(--txd)",letterSpacing:2,marginBottom:6,textTransform:"uppercase"}}>{x.l}</div>
                <div style={{fontFamily:"var(--mn)",fontSize:20,fontWeight:700,color:x.c}}>{x.v}</div>
              </div>
            ))}
          </div>
          <div style={{width:"100%",maxWidth:420,marginTop:16,display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,animation:"fadeUp .8s ease .7s both"}}>
            {[{l:"Compassion",v:tags.compassionate},{l:"Pragmatism",v:tags.pragmatic},{l:"Criminal",v:tags.criminal},{l:"Caution",v:tags.cautious}].map((t,i)=>(
              <div key={i} style={{background:"var(--sf)",borderRadius:8,padding:"8px 12px",display:"flex",justifyContent:"space-between"}}>
                <span style={{fontFamily:"var(--mn)",fontSize:10,color:"var(--txd)"}}>{t.l}</span>
                <span style={{fontFamily:"var(--mn)",fontSize:13,color:"var(--tx)",fontWeight:500}}>{t.v}</span>
              </div>
            ))}
          </div>
          <div style={{fontFamily:"var(--mn)",fontSize:11,color:"var(--txd)",marginTop:16,textAlign:"center",animation:"fadeUp .8s ease .9s both"}}>
            {day}/30 days • Job {hasJob?"never quit":`quit day ${quitDay}`}
          </div>
          <button onClick={()=>setScreen("title")} style={{marginTop:24,padding:"12px 36px",background:"transparent",border:"1px solid var(--bd)",borderRadius:8,color:"var(--txd)",cursor:"pointer",fontFamily:"var(--mn)",fontSize:12,letterSpacing:2,transition:"all .3s",animation:"fadeUp .8s ease 1.1s both"}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--ac)";e.currentTarget.style.color="var(--ac)";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--bd)";e.currentTarget.style.color="var(--txd)";}}
          >PLAY AGAIN</button>
        </div>
      </div>
    );
  }

  // ═══════ GAME ═══════
  const canA=c=>money>=c;
  const sv=hasJob?sal(day):0;
  const tx=txr(day);
  const st=strs(day);

  return (
    <div style={{minHeight:"100vh",background:"var(--bg)",color:"var(--tx)",fontFamily:"var(--sr)",position:"relative"}}>
      <style>{CSS}</style>
      <Particles type={weather?.particles||"none"}/>
      <div style={{position:"fixed",top:80,right:20,zIndex:100,display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end"}}>
        {floats.map(f=><div key={f.id} style={{fontFamily:"var(--mn)",fontSize:14,fontWeight:700,color:f.color,animation:"floatUp 1.5s ease forwards",whiteSpace:"nowrap",textShadow:"0 2px 8px rgba(0,0,0,.5)"}}>{f.text}</div>)}
      </div>
      {trans&&<div style={{position:"fixed",inset:0,background:"black",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",animation:"fadeIn .3s ease"}}>
        <div style={{textAlign:"center"}}>
          <div style={{fontFamily:"var(--mn)",fontSize:11,letterSpacing:6,color:"var(--txd)",marginBottom:8}}>NIGHT PASSES</div>
          <div style={{fontFamily:"var(--mn)",fontSize:36,color:"var(--txb)",fontWeight:700}}>Day {day+1}</div>
        </div>
      </div>}
      <div style={{position:"relative",zIndex:20,maxWidth:520,margin:"0 auto",padding:"12px 16px",minHeight:"100vh",display:"flex",flexDirection:"column"}}>
        {city&&weather&&<CityScene city={city} weather={weather}/>}
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:12}}>
          <div>
            <div style={{fontFamily:"var(--mn)",fontSize:8,letterSpacing:3,color:"var(--txd)"}}>DAY</div>
            <div style={{display:"flex",alignItems:"baseline",gap:4}}>
              <span style={{fontFamily:"var(--mn)",fontSize:32,fontWeight:700,color:"var(--txb)"}}>{day}</span>
              <span style={{fontFamily:"var(--mn)",fontSize:12,color:"var(--txd)"}}>/30</span>
            </div>
          </div>
          <div style={{display:"flex",gap:2,alignItems:"center",paddingBottom:8}}>
            {[...Array(30)].map((_,i)=><div key={i} style={{width:i===day-1?10:4,height:i===day-1?10:4,borderRadius:"50%",background:i<day?"var(--ac)":"var(--bd)",transition:"all .3s"}}/>)}
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontFamily:"var(--mn)",fontSize:8,letterSpacing:3,color:"var(--txd)"}}>WEALTH</div>
            <div style={{fontFamily:"var(--mn)",fontSize:24,fontWeight:700,color:"#d4920a"}}>{fmt(money)}</div>
          </div>
        </div>
        {/* Stats */}
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:12,padding:"0 2px"}}>
          <StatRing value={stats.health} label="Health" icon="❤️" color="#e74c3c" danger={stats.health<25}/>
          <StatRing value={stats.warmth} label="Warmth" icon="🔥" color="#e67e22" danger={stats.warmth<20}/>
          <StatRing value={stats.hunger} label="Hunger" icon="🍞" color="#f1c40f" danger={stats.hunger<15}/>
          <StatRing value={stats.morale} label="Morale" icon="😊" color="#9b59b6"/>
          <StatRing value={stats.energy} label="Energy" icon="⚡" color="#3498db" danger={stats.energy<15}/>
          <StatRing value={stats.reputation} label="Rep" icon="⭐" color="#4a9e8e"/>
        </div>
        {/* AP + Inventory */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"var(--sf)",borderRadius:10,padding:"8px 14px",marginBottom:10}}>
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            <span style={{fontFamily:"var(--mn)",fontSize:9,color:"var(--txd)",letterSpacing:2}}>AP</span>
            {[...Array(4)].map((_,i)=><div key={i} style={{width:12,height:12,borderRadius:"50%",border:`2px solid ${i<ap?"var(--ac)":"var(--bd)"}`,background:i<ap?"rgba(74,158,142,.25)":"transparent",transition:"all .3s"}}/>)}
          </div>
          <div style={{display:"flex",gap:4}}>
            {inventory.length>0?inventory.map((it,i)=><span key={i} style={{background:"var(--sf2)",padding:"2px 8px",borderRadius:6,fontFamily:"var(--mn)",fontSize:10,color:"var(--ac)",border:"1px solid var(--bd)"}}>{it==="coat"?"🧥":it==="blanket"?"🛏️":it==="medicine"?"💊":"📦"} {it}</span>):<span style={{fontFamily:"var(--mn)",fontSize:10,color:"var(--txd)"}}>🎒 empty</span>}
          </div>
          <span style={{fontFamily:"var(--mn)",fontSize:10,color:hasJob?"#d4920a":"#c0392b"}}>{hasJob?`💼 ${fmt(sv*(1-tx))}/d`:"💼 none"}</span>
        </div>
        {/* Log */}
        <div ref={logRef} style={{background:"var(--sf)",borderRadius:10,padding:"8px 14px",marginBottom:12,maxHeight:66,overflowY:"auto",fontSize:13,color:"var(--txd)",fontStyle:"italic",lineHeight:1.7,borderLeft:"2px solid var(--bd)"}}>
          {dayLog.length===0?<span style={{color:"#222"}}>A new day begins...</span>:dayLog.map((m,i)=><div key={i} style={{paddingBottom:2,animation:"slideIn .3s ease"}}>{m}</div>)}
        </div>
        {/* EVENT */}
        {event&&(
          <div style={{background:"var(--sf)",border:`1px solid ${event.cat==="revelation"?"rgba(192,57,43,.35)":"var(--bd)"}`,borderRadius:14,padding:20,marginBottom:12,animation:"fadeUp .4s ease",position:"relative",overflow:"hidden"}}>
            {event.cat==="revelation"&&<div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"linear-gradient(90deg,#c0392b,#e74c3c,#c0392b)",backgroundSize:"200%",animation:"shimmer 2s infinite"}}/>}
            <div style={{fontFamily:"var(--mn)",fontSize:9,letterSpacing:3,color:event.cat==="revelation"?"#c0392b":"var(--ac)",marginBottom:8,textTransform:"uppercase"}}>{event.cat==="revelation"?"⚠ revelation":event.cat}</div>
            <div style={{fontSize:22,fontWeight:700,color:"var(--txb)",marginBottom:8,lineHeight:1.2}}>{event.title}</div>
            <p style={{fontSize:14,color:"var(--txd)",lineHeight:1.7,marginBottom:16,fontStyle:"italic"}}>{event.desc}</p>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {event.choices.map((ch,i)=>(
                <button key={i} className="ch-btn" onClick={()=>chooseEv(ch)} style={{animation:`fadeUp .3s ease ${.1+i*.08}s both`}}>
                  <span style={{fontSize:22,flexShrink:0}}>{ch.icon||"◆"}</span>
                  <div>
                    <div>{ch.text}</div>
                    {ch.chance&&ch.chance<1&&<div style={{fontFamily:"var(--mn)",fontSize:10,color:"#d4920a",marginTop:2}}>{Math.round(ch.chance*100)}% chance</div>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        {/* ACTIONS */}
        {!event&&(
          <div style={{flex:1}}>
            <div style={{fontFamily:"var(--mn)",fontSize:9,letterSpacing:3,color:"var(--txd)",marginBottom:8}}>ACTIONS</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
              {hasJob&&!injured&&(
                <button className="act-card" disabled={ap<2||stats.energy<15} onClick={()=>doAction("work")} style={{gridColumn:"span 3",borderColor:ap>=2&&stats.energy>=15?"rgba(212,146,10,.25)":"var(--bd)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:12}}>
                    <span style={{fontSize:28}}>💼</span>
                    <div>
                      <div style={{fontFamily:"var(--mn)",fontSize:14,color:"var(--txb)",fontWeight:500}}>Work the Job</div>
                      <div style={{fontFamily:"var(--mn)",fontSize:10,color:"var(--txd)",marginTop:2}}>2 AP · 15⚡ · earn {fmt(sv*(1-tx))}{st.hp>0?` · -${st.hp}❤️`:""}</div>
                    </div>
                  </div>
                </button>
              )}
              {[
                {t:"eat_cheap",ic:"🍞",l:"Cheap Meal",c:fmt(city?.mealCheap),d:ap<1||!canA(city?.mealCheap)},
                {t:"eat_good",ic:"🍲",l:"Good Meal",c:fmt(city?.mealGood),d:ap<1||!canA(city?.mealGood)},
                {t:"sleep_rough",ic:"😴",l:"Sleep Rough",c:"Free · risky",d:ap<2},
                {t:"sleep_shelter",ic:"🏠",l:"Shelter",c:fmt(city?.shelter),d:ap<2||!canA(city?.shelter)},
                {t:"search",ic:"🔍",l:"Search",c:"10⚡",d:ap<1||stats.energy<10},
                {t:"help",ic:"🤝",l:"Help Someone",c:"+rep",d:ap<1||stats.energy<10},
                {t:"beg",ic:"🙏",l:"Beg",c:"-rep",d:ap<1},
                {t:"rest",ic:"💤",l:"Rest",c:"+15⚡",d:ap<1},
                ...(!inventory.includes("coat")?[{t:"buy_coat",ic:"🧥",l:"Buy Coat",c:fmt(city?.coat),d:ap<1||!canA(city?.coat)}]:[]),
                ...(!inventory.includes("blanket")?[{t:"buy_blanket",ic:"🛏️",l:"Blanket",c:fmt(city?.blanket),d:ap<1||!canA(city?.blanket)}]:[]),
                {t:"buy_medicine",ic:"💊",l:"Medicine",c:fmt(city?.medicine),d:ap<1||!canA(city?.medicine)},
                {t:"crime",ic:"🔓",l:"Crime",c:"High risk",d:ap<2},
              ].map(a=>(
                <button key={a.t} className="act-card" disabled={a.d} onClick={()=>doAction(a.t)}>
                  <div style={{fontSize:22,marginBottom:4}}>{a.ic}</div>
                  <div style={{fontFamily:"var(--mn)",fontSize:11,color:"var(--txb)",fontWeight:500}}>{a.l}</div>
                  <div style={{fontFamily:"var(--mn)",fontSize:9,color:"var(--txd)",marginTop:2}}>{a.c}</div>
                </button>
              ))}
              {hasJob&&<button className="act-card" onClick={()=>doAction("quit")} style={{borderColor:"rgba(192,57,43,.25)"}}>
                <div style={{fontSize:22,marginBottom:4}}>⚠️</div>
                <div style={{fontFamily:"var(--mn)",fontSize:11,color:"#c0392b",fontWeight:500}}>Quit Job</div>
                <div style={{fontFamily:"var(--mn)",fontSize:9,color:"var(--txd)",marginTop:2}}>Permanent</div>
              </button>}
            </div>
          </div>
        )}
        {!event&&<button className="end-btn" onClick={endDay} style={{marginTop:14,width:"100%",marginBottom:20}}>{ap>0?`END DAY EARLY (${ap} AP left)`:"END DAY →"}</button>}
      </div>
    </div>
  );
}
