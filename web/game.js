"use strict";
const $ = selector => document.querySelector(selector);
const canvas = $("canvas"), ctx = canvas.getContext("2d");
const art = {}, sounds = {};
const sheets={classic:"runners-v2",attacks:"strikes-v2",defeat:"defeat-v2"};
for (const name of [...Object.keys(sheets),"snacks","menu","victory","reactions","shadow"]) {
  art[name] = new Image();
  art[name].src = "art/"+(sheets[name]||name)+".png";
}
for (const name of ["Collect"]) {
  sounds[name] = new Audio("art/"+name+".wav");
  sounds[name].volume = .35;
}
const journal = [
  [0,"The empty sheet","The campus Sunrise Relay needs four runners by Friday. I’m the only name on the sheet. I nearly crossed it out.<br><br>Instead I wrote a meeting time underneath. 5:30. River gate. I want to feel stronger. One lap before class, then breakfast. Tomorrow I’ll do it again."],
  [100,"A second pair","There’s a red ribbon tied to the gate. Mina from the bakery is waiting in her apron. She can only run to the bridge before her shift.<br><br>Perfect. That’s exactly where the first handoff is."],
  [300,"The mapmaker","I found the artist behind the burger monsters on our route map. Jun draws one every time he skips breakfast and tries to sprint to class.<br><br>We split an apple on the steps. He signed up for leg three."],
  [650,"The invitation","Three names. One empty line. I taped our map to the gate and wrote the words I wish I’d heard on my first morning.<br><br>“Walk if you want. We’ll wait for you at the turn.”"],
  [1000,"First light","Friday, 5:30. The sheet is gone. So is the ribbon. Then a first-year rounds the bend with it braided into her hair. Behind her, a dozen more runners.<br><br>Mina hands me the baton. “Same time next week, captain?”"]
];
let profile = {best:0, meters:0, muted:false};
try { Object.assign(profile,JSON.parse(localStorage.getItem("runThru.v1"))); } catch {}
function save() {
  try { localStorage.setItem("runThru.v1",JSON.stringify(profile)); } catch {}
}
function play(name) {
  if(profile.muted) return;
  const a = sounds[name];
  a.currentTime = 0;
  a.play().catch(()=>{});
}
let state = "home", g, page;
const menuSong="art/Sunrise-Skip.mp3";
const music = new Audio(menuSong);
const stageVolume=.42, duckVolume=.16;
let audio, effectsBus, noiseBuffer, lastMistake=-Infinity;
function unlockEffects() {
  if(!window.AudioContext) return;
  if(!audio) {
    audio=new AudioContext({latencyHint:"interactive"});
    effectsBus=audio.createGain();
    effectsBus.connect(audio.destination);
    noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.08),audio.sampleRate);
    const data=noiseBuffer.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  }
  effectsBus.gain.value=profile.muted?0:1;
  if(audio.state==="suspended") audio.resume().catch(()=>{});
}
// Each sound has a separate envelope so rapid eighth notes can overlap.
function transient(from,to,level,length,type="sine",delay=0) {
  const start=audio.currentTime+delay, end=start+length;
  const gain=audio.createGain();
  const noise=type==="noise";
  const source=noise?audio.createBufferSource():audio.createOscillator();
  const voice=noise?audio.createBiquadFilter():source;
  if(noise) {
    source.buffer=noiseBuffer;
    voice.type="bandpass";
    source.connect(voice);
  } else source.type=type;
  voice.frequency.setValueAtTime(from,start);
  voice.frequency.exponentialRampToValueAtTime(to,end);
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(level,start+.002);
  gain.gain.exponentialRampToValueAtTime(.0001,end);
  voice.connect(gain).connect(effectsBus);
  source.start(start);
  source.stop(end);
}
function hitSound(note) {
  if(profile.muted || !audio) return;
  const [pitch,tail,click]=[[265,68,1600],[640,240,3100],[330,54,2200]][g.hero];
  const strength=note.grade==="perfect"?1:.78;
  transient(pitch*(note.lane?1.28:1),tail,.55*strength,.145);
  transient(click,650,.58*strength,.068,"noise");
  if(note.grade==="perfect") transient(1450,1080,.14,.085,"sine",.012);
}
function shieldCue(active) {
  g.shieldPulse={active,time:g.time};
  if(profile.muted || !audio) return;
  if(active) {
    transient(360,1560,.26,.32,"sine");
    transient(1250,2380,.17,.32,"sine",.08);
    transient(2500,4200,.32,.08,"noise",.04);
  } else {
    transient(620,92,.34,.19,"triangle");
    transient(3600,520,.62,.08,"noise");
    transient(1040,205,.18,.13,"sine",.045);
  }
}
function setRecovery(recovering,saved=false) {
  if(g.recovering!==recovering) {
    g.recovering=recovering;
    g.fadeStart=music.currentTime;
    g.fadeFrom=music.volume;
  }
  if(saved) { shieldCue(false); return; }
  if(!recovering || profile.muted || !audio || audio.currentTime-lastMistake<.12) return;
  lastMistake=audio.currentTime;
  transient(330,95,.24,.16,"triangle");
  transient(225,72,.16,.13,"triangle",.035);
}
function stageLevel() {
  const target=g.recovering?duckVolume:stageVolume;
  const fraction=Math.max(0,Math.min(1,(music.currentTime-g.fadeStart)/(g.recovering ? .065 : .24)));
  return g.fadeFrom+(target-g.fadeFrom)*fraction;
}
function selectSong(path) {
  if(music.getAttribute("src")===path) return;
  music.pause();
  music.src=path;
  music.load();
}
music.loop = true;
let musicEnabled = false;
function syncMusic() {
  music.muted=profile.muted;
  music.loop=state!=="play" && state!=="pause";
  if(!musicEnabled || document.hidden || ["pause","over","loading"].includes(state) || (state==="play" && g.regrab)) {
    music.pause();
    return;
  }
  music.volume = state==="play" ? stageLevel() : .13;
  if(music.loop && music.currentTime>=Rhythm.duration-.01) music.currentTime=0;
  if(music.paused && !music.ended) music.play().catch(()=>{
    if(state==="play" && music.paused) pause();
  });
}
function enableMusic() {
  unlockEffects();
  musicEnabled = true;
  syncMusic();
}
const chapter = () => journal.filter(([m])=>profile.meters>=m).length-1;
const points = () => Rhythm.score(g.chart);
const dailyDate = () => new Date().toISOString().slice(0,10);
function show(next) {
  if(["home","setup","book"].includes(next)) selectSong(menuSong);
  state = next;
  syncMusic();
  $("article").classList.toggle("setup",next==="setup");
  $("#home").inert = next!=="home";
  $("#home").hidden = !["home","book","setup"].includes(next);
  $("#overlay").hidden = next==="home" || next==="play";
  canvas.hidden = !$("#home").hidden;
  $('[data-do=pause]').hidden = next!=="play";
  $("#best").textContent = Math.max(0,...Object.values(profile.stageRecords||{})).toLocaleString();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
function panel(eyebrow,title,body,note,buttons) {
  $("article").innerHTML = `<small>${eyebrow}</small><h2>${title}</h2><p>${body}</p>
  <small>${note}</small><footer>${buttons.map(([id,text],i)=>
  `<button data-do="${id}" class="${i===buttons.length-1?'primary':''}">${text}</button>`).join("")}</footer>`;
}
function book(index=chapter()) {
  show("book");
  page = index;
  const actions = [["home","Home"]];
  if(page>0) actions.push(["prev","Previous"]);
  actions.push(page<chapter()?["next","Next"]:["run","Start run"]);
  panel("Airi’s journal &nbsp; / &nbsp; 0"+(page+1)+" of 05",journal[page][1],journal[page][2],
    chapter()===4?"Relay reunited!":(journal[chapter()+1][0]-profile.meters)+" m to the next entry",actions);
}
const maps = [["Riverfront","Easy"],["Blossom Park","Hard"],["Neon Heights","Expert"]];
const team = [["Airi","Boxing"],["Mina","Pickleball"],["Jun","Taekwondo"]];
const frames = [
  [[30,18,213,295],[289,18,208,308],[544,20,212,297],[799,19,209,307],[1054,15,204,250],[1300,24,208,289]],
  [[44,371,203,268],[306,370,184,281],[560,374,194,267],[817,370,186,281],[1072,365,183,225],[1325,379,185,259]],
  [[42,680,292,388],[422,680,233,408],[802,680,296,388],[1182,680,237,409]]
];
const sprites = {
  burger:[59,102,326,306], fries:[474,57,303,352], donut:[832,119,389,289],
  apple:[77,461,288,334], banana:[451,473,325,315], berry:[861,503,329,301],
  orange:[80,876,290,326], bag:[460,859,318,350], bin:[882,864,283,340]
};
let route=0, hero=0;
const touch = matchMedia("(pointer: coarse)").matches;
function guide() {
  return (touch ? "Tap the top or bottom half." : "D / ↑ High · J / ↓ Low")+
    " · Hold the trail and tap the other lane.";
}
function setup() {
  show("setup");
  $("article").innerHTML = `<small>${Rhythm.tracks[route].title} · ${Rhythm.tracks[route].bpm} BPM · 1:06</small><h2>Choose your run</h2>
    <div class="choices">${maps.map(([name,level],i)=>
    `<button data-route="${i}" aria-pressed="${route===i}" style="background-position:0 ${[0,51,100][i]}%">${name}<span>${level} · ${Rhythm.tracks[i].bpm} BPM</span></button>`).join("")}</div>
    <div class="choices team">${team.map(([name,perk],i)=>
    `<button data-hero="${i}" aria-pressed="${hero===i}"><b></b>${name}<span>${perk}</span></button>`).join("")}</div>
    <div class="instructions">${guide()}</div><footer><button data-do="home">Back</button><button data-do="go" class="primary">Run as ${team[hero][0]}</button></footer>`;
}
function pause() {
  if(state!=="play") return;
  g.regrab=!!g.chart.hold;
  show("pause");
  panel(maps[g.map][0]+" · "+maps[g.map][1],"Time out",
    guide()+"<br>Fruit saves one combo break. Score 50,000 to win.<br>Perfect ±"+Math.round(g.chart.perfectWindow*1000)+" ms · Good ±"+Math.round(g.chart.window*1000)+" ms",
    points().toLocaleString()+" points · "+g.chart.combo+" combo",[["end","Quit run"],["resume","Resume"]]);
}
function finish() {
  if(state!=="play") return;
  const r=g.chart;
  Rhythm.expire(r,Rhythm.duration+1);
  const before=chapter(), score=points();
  const key=g.daily?"daily":g.map;
  profile.stageRecords ||= {};
  if(g.daily && profile.rhythmDate!==g.date) {
    profile.rhythmDate=g.date;
    profile.stageRecords.daily=0;
  }
  const best=profile.stageRecords[key]=Math.max(score,profile.stageRecords[key]||0);
  const meters=Math.round(250*score/100000);
  profile.meters+=meters;
  save();
  show("over");
  const title=Rhythm.rank(score);
  const progress=before<chapter()?"New journal entry · "+journal[chapter()][1]:"+"+meters+" m · "+(chapter()===4?"Relay reunited":(journal[chapter()+1][0]-profile.meters)+" m to next entry");
  panel((g.daily?"Daily · ":"")+maps[g.map][0]+" · "+team[g.hero][0],title,
    `<strong>${score.toLocaleString()} / 100,000</strong> · Best ${best.toLocaleString()}<br>
    ${r.perfect} Perfect · ${r.good} Good · ${r.miss} Miss · ${r.extra} Extra<br>
    Max combo ${r.max} · ${r.fruit}/4 fruit · ${r.hp===0?"Boss beaten":"Boss escaped"}`,progress,
    [["home","Home"],["book","Journal"],["retry","Replay"]]);
  resultPortrait(g.hero,title==="Lose");
}
function resultPortrait(id,lost) {
  const sheet=lost ? art.defeat : art.victory;
  const third=sheet.width/3;
  const [x,y,w,h]=[id*third,0,third,sheet.height];
  const portrait=document.createElement("canvas");
  portrait.width=w;
  portrait.height=h;
  portrait.setAttribute("role","img");
  portrait.setAttribute("aria-label",team[id][0]+(lost?" catching their breath":" celebrating"));
  portrait.getContext("2d").drawImage(sheet,x,y,w,h,0,0,w,h);
  const article=$("article"), row=document.createElement("div"), stats=document.createElement("div");
  row.className="result";
  while(article.firstElementChild!==article.lastElementChild) stats.append(article.firstElementChild);
  row.append(portrait,stats);
  article.prepend(row);
}
const loader = $("#loading");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function transition(duration,ready,done) {
  state = "loading";
  syncMusic();
  $("main").inert = true;
  loader.hidden = false;
  const bar = $(".track div");
  const began = performance.now();
  function advance(now) {
    const progress = reducedMotion.matches ? 1 : Math.min(1,(now-began)/duration);
    const limit = ready();
    bar.style.width = Math.min(progress,limit)*100+"%";
    if(progress<1 || limit<1) {
      if(limit>=0) requestAnimationFrame(advance);
      return;
    }
    loader.hidden = true;
    $("main").inert = false;
    done();
  }
  requestAnimationFrame(advance);
}
function boot() {
  let progress = 0, loaded = 0;
  const assets = Object.values(art).map(image=>image.decode());
  assets.push(document.fonts.load("36px Bangers").catch(()=>[]));
  Promise.all(assets.map(task=>task.then(()=>{progress=++loaded/assets.length;})))
    .catch(()=>{
      progress = -1;
      $("#load-title").textContent = "Oops!";
      $("#load-tip").textContent = "The artwork didn’t load. Let’s try again.";
      $(".warmup button").hidden = false;
    });
  transition(1600,()=>progress,()=>show("home"));
}
function prepareRun(daily=false,retry=false) {
  const date = dailyDate();
  const map = daily ? Math.floor(Date.parse(date)/86400000)%3 : route;
  selectSong("art/"+Rhythm.tracks[map].file+".mp3");
  $("#load-title").textContent = maps[map][0];
  $("#load-tip").textContent = Rhythm.tracks[map].title+" · "+Rhythm.tracks[map].bpm+" BPM";
  transition(retry?600:1100,()=>1,()=>{
    start(daily,date);
    if(document.hidden) pause();
  });
}
function start(daily=false,date=dailyDate()) {
  const map = daily ? Math.floor(Date.parse(date)/86400000)%3 : route;
  const seed=daily ? Number(date.replaceAll("-","")) : 0;
  g={daily,date,map,hero:daily?0:hero,chart:Rhythm.create(map,seed),
     time:0,distance:0,fx:[],attack:null,moves:[0,0],feedback:null,
     recovering:false,fadeFrom:stageVolume,fadeStart:0};
  music.currentTime=0;
  show("play");
  draw();
}
const X=330, lanes=[478,250], colors=["#ff7858","#35a9bf"];
function effect(msg,color) {
  g.feedback={msg,color,time:g.time};
}
function missedFood(note,shielded) {
  if(!shielded && !note.fruit) g.bite={note,time:g.time};
}
function nextAttack(lane,time) {
  return {lane,time,move:g.moves[lane]++%3};
}
function finishHold(t) {
  const r=g.chart, blocked=r.blocked;
  const n=Rhythm.release(r,t,missedFood);
  if(n.grade==="miss") {
    setRecovery(true,r.blocked>blocked);
    effect(r.blocked>blocked?"Shield save!":"Too short!","#ff8b87");
  } else {
    hitSound(n);
    effect(n.grade==="perfect"?"Perfect!":"Good!",gold);
    g.fx.push({...n,time:t});
    g.attack=nextAttack(n.lane,t);
  }
}
function releaseInput(input) {
  if(state!=="play" || g.regrab || !g.chart.hold || input!==g.input) return;
  finishHold(g.time=music.currentTime);
}
function strike(lane,input) {
  if(state!=="play" || music.seeking || music.ended) return;
  const t=g.time=music.currentTime;
  if(g.regrab) {
    if(lane===g.chart.hold.lane) {
      g.input=input;
      g.regrab=false;
      syncMusic();
    }
    return;
  }
  if(g.chart.hold && t>=g.chart.hold.end) finishHold(t);
  if(t<.9 || t>=Rhythm.duration) return;
  const {blocked,miss}=g.chart;
  const n=Rhythm.strike(g.chart,t,lane,missedFood);
  if(!n || g.chart.miss>miss) setRecovery(true,g.chart.blocked>blocked);
  g.attack=n?.fruit || n?.end ? null : nextAttack(lane,t);
  if(!n) { effect(g.chart.blocked>blocked?"Shield save!":"Extra!","#ff968a"); return; }
  const perfect=n.grade==="perfect";
  setRecovery(false);
  hitSound(n);
  if(n.end) {
    g.input=input;
    g.tick=0;
    g.feedback=null;
    return;
  }
  effect(perfect?"Perfect!":t<n.at?"Early · Good":"Late · Good",perfect?"#ffeb7b":"#adfbea");
  if(n.fruit) {
    g.bite={note:n,time:t};
    effect("Shield!",mint);
    shieldCue(true);
  }
  g.fx.push({lane,time:t,kind:n.kind,boss:n.boss,fruit:n.fruit});
}
const ink = "#6f2534", gold = "#ffdf81", mint = "#bbf0d0";
function box(x,y,w,h,color,r=0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fill();
}
function oval(x,y,a,b,color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x,y,a,b,0,0,Math.PI*2);
  ctx.fill();
}
function text(msg,x,y,size,color="#fff8e5",align="center") {
  ctx.font = size+"px Bangers, sans-serif";
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = size*.21;
  ctx.strokeStyle = ink;
  ctx.strokeText(msg,x,y);
  ctx.fillStyle = color;
  ctx.fillText(msg,x,y);
}
function world() {
  scenery.draw(ctx,g.map,g.distance);
  box(0,518,1280,202,["#daaa88","#d69e93","#aa90ac"][g.map]);
  box(0,518,1280,4,"#773442");
  box(0,602,1280,4,"#773442");
  box(0,606,1280,114,["#ffebd6","#fff0de","#f6e1ee"][g.map]);
  for(let x=-g.distance%205;x<1400;x+=205) {
    box(x,632,103,5,"#d09a9177",3);
    box(x+50,577,58,3,"#c9857b77",2);
    box(x+112,570,22,3,"#c9857b77",2);
  }
  for(let i=0;i<21;i++) {
    const x = 1320-(i*319+g.distance*(.14+i%4*.06))%1390;
    const y = 120+i*79%371+Math.cos(i+g.time*2)*24;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(i+g.time*2);
    oval(0,0,6,2.5,g.map===1?"#ffe1ec":g.map===2?"#68ecff":i%2?"#ffb744c9":"#ff7e46bc");
    ctx.restore();
  }
}
function sprite(kind,x,y,h) {
  const [sx,sy,w,sh] = sprites[kind];
  const width = w*h/sh;
  ctx.drawImage(art.snacks,sx-2,sy-2,w+4,sh+4,x-width/2,y-h,width,h);
}
const attacks=[
  [[72,22,266,381],[464,22,300,381],[875,17,304,379]],
  [[78,448,268,350],[471,448,330,351],[883,442,315,368]],
  [[65,840,240,407],[475,840,308,397],[885,840,292,352]]
];
function shieldAura(x,y) {
  const pulse=g.shieldPulse;
  const age=pulse?(g.time-pulse.time)/.36:1;
  if(!g.chart.shield && age>=1) return;
  ctx.save();
  ctx.translate(x,y);
  if(g.chart.shield) {
    const r=111+(reducedMotion.matches?0:3*Math.cos(g.time*2*Math.PI/g.chart.beat));
    const glow=ctx.createRadialGradient(0,0,50,0,0,r);
    glow.addColorStop(0,"#baffef11");
    glow.addColorStop(1,"#44ecc699");
    oval(0,0,r,r,glow);
    ctx.strokeStyle="#168b81";ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle="#f1fffb";ctx.lineWidth=5;ctx.lineCap="round";
    ctx.beginPath();ctx.arc(0,0,r-8,3.7,4.4);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r-8,.42,.84);ctx.stroke();
  }
  if(age<1 && !reducedMotion.matches) {
    ctx.globalAlpha=1-age;
    for(let i=0;i<12;i++){
      ctx.rotate(Math.PI/6);
      const radius=pulse.active?145-38*age:104+65*age;
      oval(radius,0,9,4,i%2?"#139c8b":"#ffffff");
    }
  }
  ctx.restore();
}
function taste(bite,age) {
  const {fruit,kind,lane}=bite.note;
  const t=age/.32, still=reducedMotion.matches;
  const bounce=still?0:Math.sin(Math.PI*t);
  const x=178+(fruit?7:-14)*bounce;
  const y=558-(fruit?18:4)*bounce;
  const size=196+(fruit?8:-8)*bounce;
  const glow=ctx.createRadialGradient(x,y-100,32,x,y-100,116);
  glow.addColorStop(0,fruit?"#39ffb8bb":"#ff4038aa");
  glow.addColorStop(1,"transparent");
  oval(x,y-100,116,116,glow);
  ctx.drawImage(art.reactions,g.hero*512,fruit?512:0,512,512,x-size/2,y-size,size,size);
  if(!still && age<.13) {
    const p=age/.13, h=48*(1-p);
    sprite(kind,X-108*p,lanes[lane]*(1-p)+(y-116)*p+h/2,h);
  }
}
// Each row pairs a preparation with its strike, then a second preparation and strike.
// Keep feet on one baseline while the glove, paddle or foot reaches the ring.
const shadowRows=[[10,350,.56],[375,328,.59],[713,365,.54]];
const shadowOrigins=[[94,132,96,132],[89,113,94,125],[100,148,90,146]];
function shadowPose(pose,feet,dx=0,lane) {
  const [top,height,scale]=shadowRows[g.hero];
  if(pose===3 && lane!==undefined && g.hero!==0 && !reducedMotion.matches) {
    const tipX=dx+(g.hero===1?293:299), tipY=feet-(g.hero===1?163:124);
    ctx.save();
    ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(X-8,lanes[lane]+9);
    ctx.quadraticCurveTo(X+12,tipY+24,tipX,tipY);
    ctx.strokeStyle=g.hero===1?"#477af0bb":"#11b99ebb";
    ctx.lineWidth=12;
    ctx.stroke();
    ctx.strokeStyle="#fff8df";
    ctx.lineWidth=4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.drawImage(art.shadow,pose*362,top,362,height,
    shadowOrigins[g.hero][pose]+dx,feet-height*scale,362*scale,height*scale);
}
function drawAttack(a,age,feet) {
  if(a.move) {
    const extended=age<.14;
    const pull=reducedMotion.matches?0:Math.min(1,age/.14)**3*16;
    shadowPose((a.move-1)*2+Number(extended),feet,extended?-pull:0,a.lane);
    return;
  }
  const [sx,sy,w,h]=attacks[g.hero][age<.155?1+a.lane:0];
  const height=g.hero===2 && age<.155 && a.lane ? 174 : 195;
  const size=height*w/h;
  ctx.drawImage(art.attacks,sx,sy,w,h,age<.155?X-size-12:201-size/2,feet-height,size,height);
}
function barrage(n) {
  const phase=Math.max(0,g.time-n.at)*2/g.chart.beat;
  const pulse=reducedMotion.matches?0:phase%1;
  const y=lanes[n.lane], superHold=n.beats>2;
  const tint=["#ff575e","#549aff","#16cdb8"][g.hero];
  const feet=y+(n.lane?100:80);
  ctx.save();
  shieldAura(219,y);
  for(let i=reducedMotion.matches?0:superHold?3:2;i>=0;i--) {
    const sample=phase-i*.18;
    if(sample<0 && i) continue;
    const step=sample%1;
    const pose=(2*Math.floor(sample)+1+Number(step>.53))%4;
    const recoil=reducedMotion.matches?0:Math.sin(step*Math.PI)*10;
    ctx.globalAlpha=i ? .32-i*.065 : 1;
    shadowPose(pose,feet,-i*24-recoil,i ? undefined : n.lane);
  }
  // A second strike leaves the sustained attack visible on its original lane.
  if(g.attack && g.attack.lane!==n.lane && g.time-g.attack.time<.15) {
    const lane=g.attack.lane;
    ctx.globalAlpha=.8;
    drawAttack(g.attack,g.time-g.attack.time,lanes[lane]+(lane?100:80));
    ctx.globalAlpha=1;
  }
  ctx.translate(X,y);
  ctx.strokeStyle=superHold?gold:tint;
  ctx.lineCap="round";
  for(let i=0;i<3;i++) {
    ctx.lineWidth=7-i;
    ctx.beginPath();
    ctx.arc(-35,0,50+i*11+pulse*16,-1.25+i*.28,1.25-i*.28);
    ctx.stroke();
  }
  ctx.rotate(pulse*.55);
  for(let i=0;i<8;i++) {
    ctx.rotate(Math.PI/4);
    oval(48+pulse*27,0,13,4,i%2?tint:gold);
  }
  ctx.restore();
}
function fighter() {
  const a=g.attack, age=a?g.time-a.time:10;
  const lift=a?.lane ? Math.max(0,1-Math.max(0,age-.13)/.16) : 0;
  const y=558-lift*208;
  oval(194,560,66,9,"#70203144");
  if(g.chart.hold) return barrage(g.chart.hold);
  const bite=g.bite;
  if(bite && g.time-bite.time<.32 && (!a || a.time<bite.time)) {
    shieldAura(182,462);
    taste(bite,g.time-bite.time);
    return;
  }
  shieldAura(age<.155?237:182,y-96);
  if(age<.24) {
    drawAttack(a,age,y);
    if(age<.155){
      ctx.save();
      ctx.translate(X,lanes[a.lane]);
      ctx.strokeStyle=["#ef4047","#2979d1","#159e96"][g.hero];
      ctx.lineWidth=8;
      ctx.beginPath();ctx.arc(-38,0,50+age*240,-1.1,1.1);ctx.stroke();
      ctx.restore();
    }
  } else {
    const phase=g.time/g.chart.beat*4;
    const [x,sy,w,h]=frames[g.hero][Math.floor(phase)%4];
    const scale=[.62,.68,.47][g.hero];
    ctx.drawImage(art.classic,x-3,sy-3,w+6,h+6,178-w*scale/2,y-h*scale-4*Math.sin(phase*Math.PI),w*scale,h*scale);
  }
}
function boss() {
  const r=g.chart;
  const elapsed=g.time-g.chart.bossStart;
  if(elapsed<-.8) return;
  const pulse=Math.cos(elapsed/g.chart.beat*Math.PI*2);
  const recoil=g.fx.some(f=>f.boss && g.time-f.time>.19 && g.time-f.time<.31);
  const x=1142+Math.max(0,-elapsed)*350+(recoil?24:0);
  const y=357+pulse*13;
  if(r.hp || g.time<63.7) {
    ctx.save();
    ctx.translate(x,y+(!r.hp?18:0));
    ctx.rotate(.06*pulse);
    sprite("burger",0,104,196);
    ctx.fillStyle=gold;ctx.strokeStyle=ink;ctx.lineWidth=6;
    const crown=new Path2D("M-52 -79L-72 -137L-26 -109L0 -151L28 -110L70 -138L53 -79Z");
    ctx.fill(crown);ctx.stroke(crown);
    oval(0,-101,9,10,"#fe745f");
    ctx.restore();
  }
  box(800,113,425,52,ink,26);
  text(r.hp?"Boss · King Bun":"Boss beaten!",900,148,26,gold);
  box(1006,131,198,15,"#420c25",7);
  box(1006,131,198*r.hp/r.required,15,"#ff7668",7);
}
function targets() {
  const phase=(g.time-g.chart.track.offset+g.chart.beat)%g.chart.beat;
  const pulse=(1-phase/g.chart.beat)**3;
  for(const lane of [0,1]) {
    const y=lanes[lane];
    const radius=40+3*pulse;
    oval(X,y,radius,radius,ink);
    oval(X,y,radius-3,radius-3,colors[lane]);
    oval(X,y,32,32,"#fff9e7");
    text(lane?"High":"Low",X,y+8,22);
  }
}
function notes() {
  const travel=g.chart.beat*[4,3,2.5][g.map];
  for(const n of g.chart.notes) {
    const remaining=n.at-g.time;
    if(remaining>travel*1.3) break;
    const active=g.chart.hold===n;
    if((n.grade && !active) || (n.boss && remaining>travel)) continue;
    const x=active?X:X+remaining*760/travel;
    const y=lanes[n.lane];
    if(n.end) {
      const length=Math.max(0,(n.end-g.time)*760/travel+X-x);
      const color=n.beats>2?gold:colors[n.lane];
      box(x,y-16,length+14,32,ink,16);
      box(x,y-12,length+10,24,color,12);
      for(let dx=length;dx>25;dx-=760*g.chart.beat/travel)
        oval(x+dx,y,6,6,"#fff8df");
      if(!active) text(n.beats>2?"Super hold":"Hold",x,y-46,24,color);
    }
    if(n.fruit) {
      oval(x,y,41,41,"#16765d");
      text("Shield",x,y-48,22,mint);
    }
    oval(x,y,35,35,n.fruit?mint:colors[n.lane]);
    oval(x,y,32,32,"#fff7dc");
    sprite(n.kind,x,y+27,54);
  }
}
function impacts() {
  g.fx=g.fx.filter(f=>g.time-f.time<.34);
  for(const f of g.fx) {
    const t=(g.time-f.time)/.34;
    const y=lanes[f.lane];
    ctx.save();
    ctx.globalAlpha=1-t;
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      oval(X+Math.cos(a)*(40+t*72),y+Math.sin(a)*(40+t*72),8,8,i%2?gold:"#fffdf0");
    }
    if(f.boss) {
      const flight=Math.min(t*1.5,1);
      ctx.translate(X+800*flight,y+(350-y)*flight-120*Math.sin(Math.PI*flight));
      ctx.globalAlpha=Math.min(1,(1-t)*3);
    } else ctx.translate(X+170*t,y-165*t+94*t*t);
    ctx.rotate(t*5);
    if(f.fruit) { ctx.restore(); continue; }
    if(g.hero===1) {
      oval(0,0,17,17,"#edff88");
      ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke();
      for(const x of [-7,7]) for(const y0 of [-6,6]) oval(x,y0,3,3,"#729858");
    } else sprite(f.kind,0,30,60);
    ctx.restore();
  }
}
function hud() {
  const r=g.chart;
  box(34,33,270,70,ink,26);
  text(points().toLocaleString(),169,83,46,gold);
  if(r.shield) {
    box(53,112,232,41,"#16594e",19);
    text("Combo shield",169,142,27,mint);
  }
  text(r.combo+" combo",640,73,46);
  text(maps[g.map][0]+" · "+maps[g.map][1],640,113,25,gold);
  if(r.hold) {
    const n=r.hold;
    const label=["Shadow boxing","Shadow swing","Shadow kick"][g.hero];
    const left=Math.ceil((n.end-g.time)/r.beat);
    text(g.regrab?"Hold "+(n.lane?"high":"low")+" to resume":label+" · "+left,465,374,41,gold);
    if(!g.regrab && g.feedback && g.time-g.feedback.time<.32)
      text(g.feedback.msg,121,370,32,g.feedback.color);
  } else if(g.feedback && g.time-g.feedback.time<.42)
    text(g.feedback.msg,327,370-36*(g.time-g.feedback.time),43,g.feedback.color);
  if(g.time<1.7) text("Get ready!",657,372,65,gold);
  if(g.time>r.bossStart-1.2 && g.time<r.bossStart+.35) text("Boss incoming!",654,370,55,gold);
  box(54,617,1172,13,"#76314242",7);
  box(54,617,1172*Math.min(1,g.time/Rhythm.duration),13,ink,7);
  box(54+1172*r.bossStart/Rhythm.duration,612,6,24,"#ff6f56",3);
  text(touch?"Top · High":"D / UP · High",176,688,34,"#aeefff");
  text(r.track.title+"   /   "+r.track.bpm+" BPM",640,688,30);
  text(touch?"Bottom · Low":"J / Down · Low",1102,688,34,"#ffbfab");
}
function draw() {
  world();
  const outro=g.time>=Rhythm.duration;
  if(!outro) { targets(); boss(); notes(); }
  fighter(); impacts(); hud();
  if(outro) text("Finish!",640,348,90,gold);
}
// The song is the clock, even when muted. A slow frame never shifts future notes.
function frame() {
  if(state==="play" && !music.seeking && !g.regrab) {
    g.time=music.currentTime;
    g.distance=g.time*[360,440,520][g.map];
    const hold=g.chart.hold;
    if(hold && g.time>=hold.end) finishHold(g.time);
    else if(hold) {
      const tick=Math.floor((g.time-hold.at)*2/g.chart.beat);
      if(tick>g.tick) {
        g.tick=tick;
        if(audio && !profile.muted) transient([260,580,340][g.hero],80,.22,.09);
      }
    }
    const blocked=g.chart.blocked;
    if(Rhythm.expire(g.chart,g.time,missedFood)) {
      setRecovery(true,g.chart.blocked>blocked);
      effect(g.chart.blocked>blocked?"Shield save!":"Miss!","#ff8b87");
    }
    const volume=stageLevel();
    if(Math.abs(music.volume-volume)>.00001) music.volume=volume;
    draw();
    if(music.ended) finish();
  }
  requestAnimationFrame(frame);
}
function updateSound() {
  const btn = $('[data-do=mute]');
  btn.setAttribute("aria-label",profile.muted?"Unmute":"Mute");
  btn.querySelector("use").setAttribute("href",profile.muted?"#silent":"#sound");
}
function resume() {
  show("play");
}
const commands = {
  run:setup,go:()=>prepareRun(),daily:()=>prepareRun(true),retry:()=>prepareRun(g.daily,true),
  home:()=>show("home"),book:()=>book(),prev:()=>book(page-1),next:()=>book(page+1),
  pause,resume,end:()=>show("home"),
  mute:()=>{
    profile.muted=!profile.muted;
    for(const sound of Object.values(sounds)) sound.muted=profile.muted;
    save();
    updateSound();
    play("Collect");
  },
  screen:()=> (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})
};
document.addEventListener("click",event=>{
  const button = event.target.closest("button");
  if(!button) return;
  if(button.dataset.route!==undefined) { route=Number(button.dataset.route); setup(); }
  else if(button.dataset.hero!==undefined) { hero=Number(button.dataset.hero); setup(); }
  else commands[button.dataset.do]();
  enableMusic();
  button.blur();
});
canvas.addEventListener("pointerdown",e=>{
  if(state!=="play" || e.button!==0) return;
  const rect=canvas.getBoundingClientRect();
  canvas.setPointerCapture(e.pointerId);
  strike(Number(e.clientY<rect.top+rect.height/2),e.pointerId);
});
canvas.addEventListener("lostpointercapture",e=>releaseInput(e.pointerId));
document.addEventListener("keyup",e=>releaseInput(e.code));
document.addEventListener("keydown",e=>{
  if(state==="loading" || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if(e.code==="Escape" || e.code==="KeyP") {
    if(state==="play") pause();
    else if(state==="pause") resume();
    else if(e.code==="Escape") show("home");
    return;
  }
  if(state==="play"){
    if(["KeyD","ArrowUp","KeyJ","ArrowDown"].includes(e.code)) {
      e.preventDefault();
      strike(Number(["KeyD","ArrowUp"].includes(e.code)),e.code);
    }
    return;
  }
  if(["Space","Enter"].includes(e.code) && !e.target.closest("button")) {
    e.preventDefault();
    if(state==="pause") resume();
    else if(state==="over") prepareRun(g.daily,true);
    else if(state==="setup") prepareRun();
    else setup();
    enableMusic();
  }
});
window.addEventListener("blur",pause);
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) pause();
  syncMusic();
});
if(touch) $(".hint").textContent = "Tap high or low when food reaches the ring";
if(!document.fullscreenEnabled) $('[data-do=screen]').hidden = true;
updateSound();
boot();
requestAnimationFrame(frame);
