"use strict";
const $ = selector => document.querySelector(selector);
const canvas = $("canvas"), ctx = canvas.getContext("2d");
const art = {}, sounds = {};
for (const name of ["classic","slide","snacks","menu"]) {
  art[name] = new Image();
  art[name].src = "art/"+name+".png";
}
for (const name of ["jump","Collect","Death"]) {
  sounds[name] = new Audio("art/"+name+".wav");
  sounds[name].volume = name==="Death" ? .18 : .32;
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
let state = "home", g, page, last = 0, remainder = 0;
const music = new Audio("art/Sunrise-Skip.mp3");
music.loop = true;
let musicEnabled = false;
function syncMusic() {
  if(!musicEnabled || profile.muted || document.hidden || state==="pause") {
    music.pause();
    return;
  }
  music.volume = state==="play" ? .23 : .13;
  if(music.paused) music.play().catch(()=>{}); // Retry on the next user gesture.
}
function enableMusic() {
  musicEnabled = true;
  syncMusic();
}
const chapter = () => journal.filter(([m])=>profile.meters>=m).length-1;
const points = () => Math.floor(g.distance/40)+g.bonus;
const dailyDate = () => new Date().toISOString().slice(0,10);
function randomSequence(seed) {
  let n = seed;
  return () => {
    n = (Math.imul(n,1664525)+1013904223)>>>0;
    return n / 4294967296;
  };
}
function show(next) {
  state = next;
  syncMusic();
  $("article").classList.toggle("setup",next==="setup");
  $("#home").inert = next!=="home";
  $("#home").hidden = !["home","book","setup"].includes(next);
  $("#overlay").hidden = next==="home" || next==="play";
  canvas.hidden = !$("#home").hidden;
  $('[data-do=pause]').hidden = next!=="play";
  $("#best").textContent = profile.best.toLocaleString();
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
const maps = [
  ["Riverfront","Brisk","river",540,900],
  ["Blossom Park","Hard","park",615,960],
  ["Neon Heights","Expert","night",700,1020]
];
const team = [["Airi","Wider fruit reach"],["Mina","Starts shielded"],["Jun","Longer 2× bonus"]];
const frames = [
  [[30,18,213,295],[289,18,208,308],[544,20,212,297],[799,19,209,307],[1054,15,204,250],[1300,24,208,289]],
  [[44,371,203,268],[306,370,184,281],[560,374,194,267],[817,370,186,281],[1072,365,183,225],[1325,379,185,259]],
  [[50,699,194,279],[316,699,165,291],[570,700,181,281],[830,701,165,291],[1082,691,166,233],[1333,706,172,273]]
];
const sprites = {
  burger:[59,102,326,306], fries:[474,57,303,352], donut:[832,119,389,289],
  apple:[77,461,288,334], banana:[451,473,325,315], berry:[861,503,329,301],
  orange:[80,876,290,326], bag:[460,859,318,350], bin:[882,864,283,340]
};
const fruit = {apple:"3 heal ½ heart",banana:"Fruit magnet",berry:"2× points",orange:"Slow time"};
let route = 0, hero = 0;
function guide() {
  return '<div class="guide">'+Object.entries(fruit).map(([key,benefit],i)=>
    `<span><i style="background-position:${[0,50,100,0][i]}% ${i===3?100:50}%"></i>${benefit}</span>`).join("")+'</div>';
}
function setup() {
  show("setup");
  $("article").innerHTML = `<small>Sunrise relay</small><h2>Choose your run</h2>
    <div class="choices">${maps.map(([name,level,img],i)=>
    `<button data-route="${i}" aria-pressed="${route===i}" style="background-position:0 ${[0,51,100][i]}%">${name}<span>${level}</span></button>`).join("")}</div>
    <div class="choices team">${team.map(([name,perk],i)=>
    `<button data-hero="${i}" aria-pressed="${hero===i}"><b style="background-position:0 ${[0,49,96][i]}%"></b>${name}<span>${perk}</span></button>`).join("")}</div>
    ${guide()}<footer><button data-do="home">Back</button><button data-do="go" class="primary">Run as ${team[hero][0]}</button></footer>`;
}
function pause() {
  if(state!=="play") return;
  show("pause");
  panel(g.daily?"Daily run · "+g.date:"Sunrise relay","Time out",
    "Hold Space, Up or click for a higher jump. Slide under donuts with Down, S or right-click. On touch, slide on the left and jump on the right.<br>Eight fruits in a row earn a shield."+guide(),
    Math.floor(g.distance/40)+" m &nbsp; / &nbsp; "+points()+" points",[["end","End run"],["resume","Resume"]]);
}
function finish() {
  const before = chapter(), meters = Math.floor(g.distance/40);
  profile.meters += meters;
  if(g.daily) {
    profile.day = g.date;
    profile.dailyBest = Math.max(points(),g.best);
  } else profile.best = Math.max(points(),g.best);
  save();
  show("over");
  panel(g.daily?"Daily run · "+g.date:"Sunrise relay",points()>g.best?"New best!":"Run complete",
    `${points()} points &nbsp; / &nbsp; ${meters} m &nbsp; / &nbsp; ${g.count} fruits<br>Best score &nbsp; ${Math.max(points(),g.best)}`,
    before<chapter()?"New journal entry · "+journal[chapter()][1]:chapter()<4?
    (journal[chapter()+1][0]-profile.meters)+" m to the next journal entry":"Relay reunited · "+profile.meters+" m together",
    [["home","Home"],["book","Journal"],["retry","Run again"]]);
}
const loader = $("#loading");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function transition(duration,ready,done) {
  state = "loading";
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
  $("#load-title").textContent = maps[map][0];
  $("#load-tip").textContent = daily ? "Daily run · Go, Airi!" : "Ready, "+team[hero][0]+"? Let’s go!";
  transition(retry?600:1100,()=>1,()=>{
    start(daily,date);
    if(document.hidden) pause();
  });
}
function start(daily=false,date=dailyDate()) {
  const map = daily ? Math.floor(Date.parse(date)/86400000)%3 : route;
  g = {daily,date,map,hero:daily?0:hero,magnet:0,slow:0,double:0,best:daily?(profile.day===date?profile.dailyBest:0):profile.best,
    random:randomSequence(daily?Number(date.replaceAll("-","")):Math.random()*4294967296),
    distance:0, time:0, y:0, vy:0, air:false, held:null, slide:0, grace:0, hp:6, shield:!daily && hero===1,
    count:0, apples:0, chain:0, bonus:0, items:[], particles:[], next:1310, feedback:"", timer:0};
  for(let i=0;i<3;i++) item("apple",650+115*i,64);
  show("play");
  last = performance.now();
  remainder = 0;
  draw();
}
const X = 235, Y = 558;
const heights = {burger:86,fries:118,donut:122,bag:68,bin:96,water:15};
function item(kind,x,y=0) { g.items.push({kind,x,y}); }
function speed(distance=g.distance) {
  const [,,,base,cap] = maps[g.map];
  return Math.min(cap,base+distance*.023);
}
function spawn() {
  const rand = g.random, x = g.next-g.distance;
  const stage = g.map + Math.min(2,Math.floor((g.next)/4600));
  const first = g.next<1500;
  const fly = !first && (g.next<2450 || rand()<.23+stage*.05);
  const pair = !fly && stage>0 && !first && rand()<.21+stage*.095;
  const kind = first?"burger":fly?"donut":["fries","burger","water","bag","bin"][Math.floor(rand()*5)];
  const span = pair ? Math.round(speed(g.next)*.30) : 0;
  item(kind,x,fly?119:0);
  if(pair) item(rand()<.5?"burger":"fries",x+span);
  const prize = rand()<.43 ? ["banana","berry","orange"][Math.floor(rand()*3)] : "apple";
  const y = fly ? 65 : pair ? 295 : kind==="fries" ? 260 : 194;
  for(let i=-1;i<=1;i++) item(i===0?prize:"apple",x+span/2+i*(pair?span/2:110),y-(fly?0:Math.abs(i)*47));
  // Leave time to land a full jump. Slides recover faster than jumps.
  const interval = Math.max(.89,1.19-stage*.082)+rand()*.14-(fly?.12:0);
  g.next += span+Math.max(510,speed(g.next)*interval);
}
function slide() {
  if(state!=="play" || g.air || g.slide>0) return;
  g.slide = .53;
  burst(X-45,Y-5,"#fff6de");
}
function release(source) {
  if(g && g.held===source) g.held = null;
}
function jump(source="Space") {
  if(state!=="play" || g.air || g.slide>0) return;
  g.air = true;
  g.held = source;
  g.vy = 1160;
  burst(X,Y-g.y,"#fff6de");
  play("jump");
}
function burst(x,y,color) {
  for(let i=0;i<10;i++) g.particles.push({x,y,color,life:.44,vx:Math.random()*380-255,vy:-Math.random()*250});
}
function feedback(msg,color) {
  g.feedback = msg;
  g.color = color;
  g.timer = .7;
}
const multiplier = () => Math.min(5,1+Math.floor(g.chain/5))*(g.double>0?2:1);
function pickup(o) {
  g.count++;
  g.chain++;
  let msg = "";
  if(o.kind==="apple" && ++g.apples%3===0 && g.hp<6) {
    g.hp++;
    msg = "Half heart!";
  }
  if(o.kind==="banana") { g.magnet=4; msg="Magnet!"; }
  if(o.kind==="berry") { g.double=g.hero===2?8:5; msg="Double!"; }
  if(o.kind==="orange") { g.slow=3; msg="Slow time!"; }
  const value = 10*multiplier();
  g.bonus += value;
  if(g.chain%8===0) { g.shield=true; msg="Shield!"; }
  if(msg || g.timer<=0) feedback(msg || "+"+value,"#83ffda");
  burst(o.x,Y-o.y,"#ffda56");
  play("Collect");
}
function hit() {
  g.grace = .85;
  if(g.shield) {
    g.shield = false;
    feedback("Blocked!","#83ffda");
    burst(X,Y-80,"#83ffda");
    return;
  }
  g.hp -= 2;
  g.chain = 0;
  play("Death");
  burst(X,Y-72,"#ff5667");
  feedback("Ouch!","#ff8397");
  if(g.hp<=0) finish();
}
// Fixed simulation steps keep jumps and daily layouts stable across refresh rates.
function step(dt) {
  for(const key of ["slow","double","magnet"]) g[key] = Math.max(0,g[key]-dt);
  if(g.slow>0) dt *= .7;
  g.time += dt;
  const move = speed()*dt;
  g.distance += move;

  if(g.next-g.distance<1450) spawn();
  g.slide = Math.max(0,g.slide-dt);
  // Releasing early adds gravity only on ascent, so the entire hold matters.
  g.vy -= (g.vy>0 && !g.held ? 6200 : 2900)*dt;
  g.y = Math.max(0,g.y+g.vy*dt);
  if(!g.y) { g.vy=0; g.air=false; g.held=null; }
  g.grace -= dt;
  g.timer -= dt;
  for(const o of g.items) {
    if(o.collected) continue;
    o.x -= move;
    const dx = Math.abs(o.x-X);
    if(o.kind in fruit) {
      const reach = g.magnet ? 170 : g.hero===0 ? 22 : 0;
      if(dx<48+reach && Math.abs(o.y-g.y-74)<78+reach) {
        pickup(o);
        o.collected = true;
      } else if(o.x<X-48-reach && !o.missed) {
        o.missed = true;
        g.chain = 0;
      }
    } else if(g.grace<=0 && dx<(o.kind==="water"?70:52) && g.y<o.y+heights[o.kind]-8 && g.y+(g.slide?89:139)>o.y+5) {
      hit();
      if(state==="over") return;
    }
  }
  while(g.items.length && (g.items[0].collected || g.items[0].x<-100)) g.items.shift();
  for(const s of g.particles) {
    s.life -= dt;
    s.x += s.vx*dt;
    s.y += s.vy*dt;
    s.vy += 620*dt;
  }
  while(g.particles.length && g.particles[0].life<=0) g.particles.shift();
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
function object(o) {
  let y = Y-o.y;
  const x = o.x;
  if(o.kind in fruit) {
    y += Math.sin(g.time*5+x/145)*4;
    ctx.shadowColor = "#ffcc4e"; ctx.shadowBlur = 6;
    oval(x,y,28,28,"#54232b");
    ctx.shadowBlur = 0;
    oval(x,y,25,25,"#ffed90");
    sprite(o.kind,x,y+20,40);
    return;
  }
  if(o.kind==="water") {
    oval(x,y-3,69,13,"#8deafa");
    oval(x,y-4,61,9,"#3588e4");
    oval(x-21,y-8,22,2,"#e4fcff");
    oval(x+34,y-4,11,2,"#e4fcff");
    text("!",x,y-25,33,"#6de3ff");
    return;
  }
  const h = heights[o.kind];
  const wave = Math.sin(g.time*9+x*.005);
  oval(x,Y,44,7,"#863f4644");
  if(o.kind==="burger") y -= 12*Math.abs(wave);
  if(o.kind==="donut") y -= 9*wave;
  ctx.save();
  ctx.translate(x,y);
  if(o.kind==="fries" || o.kind==="donut") ctx.rotate(wave*.12);
  ctx.shadowColor = "#4f192b99"; ctx.shadowBlur = 5;
  sprite(o.kind,0,0,h);
  ctx.restore();
  if(o.kind==="donut") text("Slide!",x,y-h-10,32,mint);
  else text("!",x,y-h-7,32,"#ffde58");
}
function runner() {
  const y = Y-g.y;
  oval(X,Y+1,49-g.y*.066,8,"#863f4644");
  if(g.shield) {
    oval(X,y-82,88,88,"#5bffe833");
    ctx.strokeStyle = "#329d8c"; ctx.lineWidth = 3; ctx.stroke();
  }
  const phase = g.distance/65;
  const f = g.air ? (g.vy>-160?4:5) : Math.floor(phase)%4;
  const [sx,sy,w,h] = frames[g.hero][f];
  const scale = [0.51,0.56,0.54][g.hero];
  const bob = g.air?0:Math.cos((phase-.5)*Math.PI)*3+3;
  if(g.grace>0 && Math.floor(g.grace*12)%2) ctx.globalAlpha = .46;
  ctx.shadowColor = "#531c3399";ctx.shadowBlur = 4;
  if(g.slide) {
    const [x0,y0,sw,sh] = [[11,130,671,468],[746,170,625,425],[1490,140,626,456]][g.hero];
    const width = 98*sw/sh;
    ctx.drawImage(art.slide,x0,y0,sw,sh,X-width/2,Y-97,width,98);
    for(let i=0;i<3;i++) box(X-85-(g.distance+i*23)%63,Y-9-i*9,25,3,"#fff7de",2);
  } else {
    ctx.drawImage(art.classic,sx-3,sy-3,w+6,h+6,X-w*scale/2-(g.hero===0?12:0),y-h*scale-bob,w*scale,h*scale);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  for(const s of g.particles) oval(s.x,s.y,s.life*12,s.life*10,s.color);
  if(g.timer>0) text(g.feedback,X+20,Math.max(137,y-211+g.timer*36),33,g.color);
}
const heart = new Path2D("M0 19 C-6 13 -23 3 -21 -9 C-19 -21 -6 -20 0 -12 C6 -20 19 -21 21 -9 C23 3 6 13 0 19Z");
function hud() {
  box(38,32,293,72,"#74293a",20);
  for(let i=0;i<3;i++) {
    ctx.save();
    ctx.translate(79+i*54,69);
    ctx.fillStyle = "#391627";ctx.fill(heart);
    ctx.clip(heart);
    box(-22,-22,Math.max(0,Math.min(2,g.hp-i*2))*22,44,"#ff5269");
    oval(-11,-10,5,2,"#ffa8ad");
    ctx.restore();
  }
  text("x"+multiplier(),273,82,41,mint);
  text(String(points()).padStart(6,"0"),640,78,58);
  text(Math.floor(g.distance/40)+" m",640,116,30,gold);
  sprite("apple",55,694,36);
  text(g.count+"   /   "+g.chain+" streak",87,690,30,mint,"left");
  const effects = [["magnet","Magnet"],["double","2×"],["slow","Slow"]]
    .filter(([key])=>g[key]>0).map(([key,label])=>label+" "+Math.ceil(g[key])+"s");
  text(effects.join("    ") || (g.distance<1800?"Hold for height • Slide under donuts":team[g.hero][0]+"   /   "+maps[g.map][0]),640,690,29);
  text(g.daily?"Daily   "+g.date:(speed()/40*(g.slow>0?.7:1)).toFixed(1)+" m/s",1235,690,27,gold,"right");
  if(g.shield) text("Shield",125,140,29,mint);
}
function draw() {
  world();
  for(const o of g.items) if(!o.collected && o.x>-80 && o.x<1360) object(o);
  runner();
  hud();
}
function frame(now) {
  if(state==="play") {
    remainder += Math.max(0,Math.min(.1,(now-last)/1000));
    while(remainder>=1/120 && state==="play") {
      step(1/120);
      remainder -= 1/120;
    }
    draw();
  }
  last = now;
  requestAnimationFrame(frame);
}
function updateSound() {
  const btn = $('[data-do=mute]');
  btn.setAttribute("aria-label",profile.muted?"Unmute":"Mute");
  btn.querySelector("use").setAttribute("href",profile.muted?"#silent":"#sound");
}
function resume() {
  last = performance.now();
  show("play");
}
const commands = {
  run:setup,go:()=>prepareRun(),daily:()=>prepareRun(true),retry:()=>prepareRun(g.daily,true),
  home:()=>show("home"),book:()=>book(),prev:()=>book(page-1),next:()=>book(page+1),
  pause,resume,end:finish,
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
canvas.addEventListener("contextmenu",e=>e.preventDefault());
canvas.addEventListener("pointerdown",e=>{
  if(state!=="play") return;
  enableMusic();
  const rect = canvas.getBoundingClientRect();
  if(e.button===2 || (e.pointerType==="touch" && e.clientX<rect.left+rect.width/2)) {
    slide();
  } else if(e.button===0) {
    canvas.setPointerCapture(e.pointerId);
    jump(e.pointerId);
  }
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])
  canvas.addEventListener(event,e=>release(e.pointerId));
document.addEventListener("keyup",e=>release(e.code));
document.addEventListener("keydown",event=>{
  if(state==="loading") return;
  if(event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if(["Space","ArrowUp","Enter"].includes(event.code) && !event.target.closest("button")) enableMusic();
  if(state==="play" && ["ArrowDown","KeyS"].includes(event.code)) {
    event.preventDefault();
    slide();
    return;
  }
  if(event.code==="Escape" || event.code==="KeyP") {
    if(state==="play") pause();
    else if(state==="pause") resume();
    else if(event.code==="Escape") show("home");
  } else if(["Space","ArrowUp","Enter"].includes(event.code)) {
    if(event.target.closest("button") && event.code!=="ArrowUp") return;
    event.preventDefault();
    if(state==="play") jump(event.code);
    else if(state==="pause") resume();
    else if(state==="over") prepareRun(g.daily,true);
    else if(state==="setup") prepareRun();
    else setup();
  }
});
window.addEventListener("blur",()=>{ if(g) g.held=null; pause(); });
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) pause();
  syncMusic();
});
if(matchMedia("(pointer: coarse)").matches) $(".hint").textContent = "Left: slide · Right: jump · Hold for height";
if(!document.fullscreenEnabled) $('[data-do=screen]').hidden = true;
updateSound();
boot();
requestAnimationFrame(frame);
