"use strict";

// Each bar uses eight slots. H and L mark the attack lanes, dots are rests.
// Lane phrases include pairs and three-hit runs over the drum and bass accents.
// Rows begin at the indicated bar. The first two bars are a count-in.
const Rhythm = (() => {
  const duration=64;
  const tracks=[
    {file:"river",title:"River Rush",bpm:150,offset:-.022,bars:40,sections:[
      [2,["L...L...","L.....H.","H.H.....","L...L.H.","H...L...","L.....H."]],
      [8,["L.L.L...","H...H.H.","L.H...H.","L.H.L.L.","H.H.L...","L...H.H.","H.L...L.","H.H.L.L."]],
      [16,["H..LL...","H.H.H.L.","L...H..H","..L.L.H.","H..LH...","L.L.L.H.","H...L..H","..H.L.L."]],
      [24,["H.H.L.L.","H..LH.H.","L.L.L...","H...H.L.","L.H.H.L.","L..LH.H.","L.H.L...","L...H.H."]],
      [33,["L.L.L.H.","H.H..LL.","H..LH.L.","L.H.H.H.","L.LH..H.","H.L.L.L.","H..HL.L."]]
    ]},
    {file:"park",title:"Petal Riot",bpm:165,offset:.003,bars:44,sections:[
      [2,["L.L.H.H.","L..HL..H","H.H.L..L","H..HH.L.","L.L.H.H.","L..HL..L"]],
      [8,["H.HLH..L","L..LH.HH","L.L.H.L.","H..HL..H","L.LLH..H","L..HH.LL","H.L.H.H.","L..LH..L"]],
      [16,["H..LH..L","L...H..H","H..LL...","H..HH..L","L..LH..H","L...H..L","L..HH...","L..LH..L"]],
      [24,["H.H.L.L.","H.L.L.LH","H.L.H.L.","HHL.L.H.","L.L.H.H.","L.H.H.HL","L.H.H.L.","LLH.H.L."]],
      [32,["H.HL..LH","L.L.H.H.","L..HL.HH","L.L.L.HH"]],
      [37,["L.LH.HH.","L.L.H.LH","H.LHLLL.","H..HL.LH","L.HHL.H.","LLH.HHLL","H.L.L.H."]]
    ]},
    {file:"night",title:"Neon Overdrive",bpm:180,offset:-.021,bars:48,sections:[
      [2,["L.H..LH.","L.L.HHL.","H.H..LL.","H.LH.HH.","L.L..HL.","H.L.LHH."]],
      [8,["L.H.HLL.","H.L..HHH","L.L..HL.","HLH..LL.","H.H.HLL.","L.H..HLH","H.L..HL.","LLH..HH."]],
      [16,["L.HH.LH.","L.L.HHL.","HLH..HLL","H.H.LLLH","L.HL.HH.","L.L.LHH.","LHH..LHL","H.L.LHHL"]],
      [24,["H.H..LL.","L.H.HHL.","L.L..HH.","H.LL.HL.","H.L..LH.","H.L.LLH.","L.H..LH.","H.HL.LH."]],
      [32,["LLH.HHL.","H.LLH.HL","HLH.H.LL","LHLLH.H.","LLH.HLL.","H.LHL.LH","HHL.L.HL","LHHLH.L."]],
      [41,["LLH.HHLL","H.HLHLLH","LLLLH.HL","LHH.LHHL","LLHHHLL.","HHLLHLHL","HHHLLLHH"]]
    ]}
  ];
  function create(level,seed=0) {
    const track=tracks[level], beat=60/track.bpm;
    const bossBar=track.bars-8;
    const notes=[];
    // Keep selected accents from the original drum pattern on the free lane.
    const holds=new Map([[4,2],[11,6],[20,2],[29,2],[bossBar+3,6]]);
    let tail=-1, heldLane;
    for(let bar=2;bar<track.bars;bar++){
      if(bar===bossBar) continue;
      const [first,patterns]=track.sections.filter(([start])=>start<=bar).at(-1);
      const pattern=patterns[(bar-first)%patterns.length];
      for(let i=0;i<8;i++){
        const slot=bar*8+i;
        if(pattern[i]===".") continue;
        const cross=slot<=tail;
        const gap=tail-slot;
        if(cross && (gap<2 || gap%[4,2,1][level]!==0)) continue;
        const lane=cross ? 1-heldLane : Number(pattern[i]==="H");
        const kind=lane?"donut":(bar+i+seed)%3?"burger":"fries";
        const at=slot*beat/2+track.offset;
        const note={at,lane,kind,boss:bar>bossBar};
        if(cross) note.cross=true;
        if(i===0 && holds.has(bar)) {
          note.beats=holds.get(bar);
          note.end=at+note.beats*beat;
          tail=slot+note.beats*2;
          heldLane=lane;
        }
        notes.push(note);
      }
    }
    // Four fruit cues replace regular notes without adding off-beat inputs.
    ["apple","banana","berry","orange"].forEach((kind,i)=>{
      const target=[10,23,36,48][i]+seed%3*.4;
      const fruit=notes.find(n=>n.at>=target && !n.boss && !n.end && !n.cross);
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
  function release(r,time,onMiss) {
    const n=r.hold;
    if(!n) return;
    r.hold=null;
    if(time>=n.end-.055) award(r,n);
    else {
      n.grade="miss";
      r.miss++;
      onMiss?.(n,r.shield);
      breakCombo(r);
    }
    return n;
  }
  function expire(r,time,onMiss) {
    if(r.hold && time>=r.hold.end) release(r,time);
    let missed=false;
    for(const n of r.notes) {
      if(n.at>=time-r.window) break;
      if(n.grade) continue;
      n.grade="miss";
      r.miss++;
      onMiss?.(n,r.shield);
      breakCombo(r);
      missed=true;
    }
    return missed;
  }
  function strike(r,time,lane,onMiss) {
    expire(r,time,onMiss);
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
    if(best.end) r.hold=best;
    else award(r,best);
    return best;
  }
  function award(r,best) {
    r[best.grade]++;
    r.max=Math.max(++r.combo,r.max);
    if(best.fruit) { r.shield=true; r.fruit++; }
    if(best.boss) r.hp=Math.max(0,r.hp-1);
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
  return {duration,tracks,create,expire,strike,release,score,rank};
})();

if(typeof module!=="undefined") module.exports=Rhythm;
