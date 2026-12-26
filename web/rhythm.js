"use strict";

// Eighth-note grids follow each recording's kick, snare and bass accents.
// Rows begin at the indicated bar. The first two bars are a count-in.
const Rhythm = (() => {
  const duration=64;
  const tracks=[
    {file:"river",title:"River Rush",bpm:150,offset:-.022,bars:40,sections:[
      [2,["L...L...","L.....H.","L.H.....","L...L.H."]],
      [8,["L.H.L...","L...L.H.","L.H...H.","L.H.L.H."]],
      [16,["L..HL...","L.H.L.H.","L...L..L","..H.L.H."]],
      [24,["L.H.L.H.","L..HL.H.","L.H.L...","L...L.H."]],
      [33,["L.H.L.H.","L.H..LH.","L..HL.H.","L.H.L.H.","L.HL..H.","L.H.L.H.","L..HL.H."]]
    ]},
    {file:"park",title:"Petal Riot",bpm:165,offset:.003,bars:44,sections:[
      [2,["L.H.L.H.","L..HL..H","L.H.L..H","L..HL.H."]],
      [8,["L.HHL..H","L..HL.HH","L.H.L.H.","L..HL..H"]],
      [16,["L..HL..H","L...L..H","L..HL...","L..HL..H"]],
      [24,["L.H.L.H.","L.H.L.HL","L.H.L.H.","LLH.L.H."]],
      [32,["L.HL..HL","L.H.L.H.","L..HL.HL","L.H.L.HL"]],
      [37,["L.HL.LH.","L.H.L.HL","L.HLHLH.","L..HL.HL","L.HHL.H.","LLH.LLHH","L.H.L.H."]]
    ]},
    {file:"night",title:"Neon Overdrive",bpm:180,offset:-.021,bars:48,sections:[
      [2,["L.H..LH.","L.H.LLH.","L.H..LH.","L.HH.LH."]],
      [8,["L.H.LLH.","L.H..LHH","L.H..LH.","LLH..LH."]],
      [16,["L.HH.LH.","L.H.LLH.","LLH..LHH","L.H.LLHH"]],
      [24,["L.H..LH.","L.H.LLH.","L.H..LH.","L.HL.LH."]],
      [32,["LHL.LHL.","L.LHL.LH","LHL.L.LH","LHLHL.H."]],
      [41,["LHL.LHLH","L.LHLHLH","LHLHL.LH","LHL.LHLH","LHLHLHL.","LHLHLHLH","LHLHLHLH"]]
    ]}
  ];
  function create(level,seed=0) {
    const track=tracks[level], beat=60/track.bpm;
    const bossBar=track.bars-8;
    const notes=[];
    for(let bar=2;bar<track.bars;bar++){
      if(bar===bossBar) continue;
      const [first,patterns]=track.sections.filter(([start])=>start<=bar).at(-1);
      const pattern=patterns[(bar-first)%patterns.length];
      for(let i=0;i<8;i++){
        if(pattern[i]===".") continue;
        const lane=Number(pattern[i]==="H");
        const kind=lane?"donut":(bar+i+seed)%3?"burger":"fries";
        notes.push({at:(bar*8+i)*beat/2+track.offset,lane,kind,boss:bar>bossBar});
      }
    }
    // Four fruit cues replace regular notes without adding off-beat inputs.
    ["apple","banana","berry","orange"].forEach((kind,i)=>{
      const target=[10,23,36,48][i]+seed%3*.4;
      const fruit=notes.find(n=>n.at>=target && !n.boss);
      fruit.kind=kind;
      fruit.fruit=true;
    });
    const required = Math.ceil(notes.filter(n=>n.boss).length*[.6,.72,.82][level]);
    return {track,beat,bossStart:bossBar*4*beat+track.offset,notes,required,hp:required,
      shield:false,blocked:0,fruit:0,window:[.155,.126,.094][level],
      perfectWindow:[.075,.057,.043][level],perfect:0,good:0,miss:0,extra:0,combo:0,max:0};
  }
  function breakCombo(r) {
    if(r.shield) { r.shield=false; r.blocked++; }
    else r.combo=0;
  }
  function expire(r,time) {
    let missed=false;
    for(const n of r.notes) {
      if(n.at>=time-r.window) break;
      if(n.grade) continue;
      n.grade="miss";
      r.miss++;
      breakCombo(r);
      missed=true;
    }
    return missed;
  }
  function strike(r,time,lane) {
    expire(r,time);
    let best=null, delta=Infinity;
    for(const n of r.notes) {
      if(n.at>time+r.window) break;
      if(n.grade || n.lane!==lane) continue;
      const d=Math.abs(time-n.at);
      if(d<=r.window && d<delta) { best=n; delta=d; }
    }
    if(!best) {
      r.extra++;
      breakCombo(r);
      return null;
    }
    best.grade=delta<=r.perfectWindow?"perfect":"good";
    r[best.grade]++;
    r.max=Math.max(++r.combo,r.max);
    if(best.fruit) { r.shield=true; r.fruit++; }
    if(best.boss) r.hp=Math.max(0,r.hp-1);
    return best;
  }
  function score(r) {
    const value=(r.perfect+.6*r.good-.4*r.extra)/r.notes.length;
    return Math.round(100000*Math.max(0,value));
  }
  function rank(value) {
    if(value<50000) return "Lose";
    if(value<70000) return "Good";
    if(value<90000) return "Great";
    if(value<100000) return "Excellent";
    return "Perfect";
  }
  return {duration,tracks,create,expire,strike,score,rank};
})();

if(typeof module!=="undefined") module.exports=Rhythm;
