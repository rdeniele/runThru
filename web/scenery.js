"use strict";

// Each strip is painted once per map. Fixed sky coordinates never depend on distance.
const scenery = (() => {
  let active = -1, layers = [], c;
  const line = "#c08279";
  function path(d,fill,stroke=line,width=3) {
    const p = new Path2D(d);
    if(fill) { c.fillStyle=fill; c.fill(p); }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
  }
  function at(x,y,scale,paint) {
    c.save(); c.translate(x,y); c.scale(scale,scale); paint(); c.restore();
  }
  function dot(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function face() {
    path("M-30 0q6-13 13 0M17 0q6-13 13 0M-7 8q8 3 15 0q-8 19-15 0Z","#f79985","#bc6766",3.5);
    for(const x of [-37,37]) {
      dot(x,8,6,"#ffac99");
      path(`M${x-3} 6l2 4m2-4l2 4`,null,"#db796e",1.6);
    }
  }
  function sky(map) {
    const wash=c.createLinearGradient(0,0,0,518);
    wash.addColorStop(0,["#ffecd6","#dff1e5","#cec1e5"][map]);
    wash.addColorStop(1,["#ffdfc7","#fff5d5","#ffd5da"][map]);
    c.fillStyle=wash; c.fillRect(0,0,1280,518);
    if(map===2) {
      at(934,150,1.1,()=>{
        path("M11-64C-29-17 4 40 60 21C34 89-64 69-64-1Q-60-59 11-64Z","#ffeba6");
        path("M-48 4q4 7 9 1m18 0q5 7 10 0m-25 7q4 6 10 0",null,"#b47772");
      });
    } else {
      at(map===0?765:985,map===0?181:162,map===0?.93:.82,()=>{
        for(let i=0;i<16;i++) {
          c.rotate(Math.PI/8);
          path(i%2?"M0-92l1-16":"M0-92l-1-27",null,"#f6ad7e",4);
        }
        dot(0,0,77,"#ffcf93");
        path("M-77 0A77 77 0 1 0 77 0A77 77 0 1 0-77 0",null,"#ee9679");
        face();
      });
    }
    for(const [x,y,s] of [[390,143,1],[575,213,.6],[1112,201,.8],[824,55,.7],[94,225,.68]]) {
      at(x,y,s,()=>path("M0-17L5-6L18-6L8 3L12 15L0 9L-12 15L-9 3L-18-6L-5-6Z","#ffe28d","#c87668"));
    }
    if(map===2) for(let i=0;i<53;i++) dot(i*347%1280,12+i*83%260,1.5+i%2,"#fffbe0");
  }
  function clouds() {
    for(const [x,y,s] of [[140,160,.95],[460,84,.64],[620,242,.54],[1060,126,.82],[1370,194,1.15],[1670,112,.7]]) {
      at(x,y,s,()=>path("M-93 10Q-103-17-55-20C-48-50 3-59 21-27Q62-40 68-9C112-6 105 30 64 27Q-6 34-68 27Q-90 27-93 10Z","#fff9ed","#d39986",3.4));
    }
  }
  function skyline(map) {
    for(let i=0;i<20;i++) {
      const h = (map===2?104:34)+(i*73%113);
      at(40+i*80,422-h,1,()=>{
        path(`M-34 ${h}V4Q-32 0-28 0H30L34 4V${h}`,map===2?["#d2b3cc","#bfafcc","#e4baca"][i%3]:"#efd2cc","#c28e91");
        if(i%4===0) path("M-19 0v-13h20v13M-12-13v-25",null,"#c28e91");
        for(let j=0;j<3;j++) for(let k=0;k<h-32;k+=24) {
          c.fillStyle = map===2 && (i+j+k)%3 ? "#fff1ad" : "#cc9a9c";
          c.fillRect(-23+19*j,14+k,9,12);
        }
      });
    }
  }
  function hills(map) {
    const grass=map===1?"#bcd6ae":"#d0d99f";
    for(let x=0;x<1600;x+=800) at(x,0,1,()=>{
      path("M-2 371Q92 371 194 313T420 313Q590 371 802 371V520H-2",grass,"#a7b791");
      path("M-2 423Q183 423 374 378T674 401Q740 423 802 423V520H-2","#e0e4af","#b7b98d");
    });
  }
  function landmark(map) {
    if(map===1) at(790,412,1,()=>{
      path("M-114 0L-88-52H88L114 0","#c8b5ad");
      for(let i=0;i<3;i++) at(0,-52-47*i,1-i*.18,()=>{
        path("M-71 0V-58H71V0","#fff3d7");
        for(let x=-48;x<60;x+=24) path(`M${x} -12v-21`,null,"#b67d72",6);
        path("M-102-58Q-64-55-27-83H27Q64-55 102-58Q88-36 63-38H-63Q-90-37-102-58Z","#92b1ae");
      });
      path("M-43-192L0-228L43-192Z","#97b6ad");
      path("M0-228v-21l29 7-29 9","#ffa597");
    });
    if(map===2) at(720,437,1,()=>{
      const red="#ce726e";
      path("M-74 0Q-16-90-9-243H9Q16-90 74 0M-52 0Q0-74 52 0",null,red,6);
      path("M0-241v-56M-18-165l44 53h-52l42-53M-41-69l82 0-64-43H24L-41-69",null,red,4);
      path("M-27-233H27V-212H-27ZM-42-156H42V-137H-42Z","#ffe5bf",red);
      dot(0,-298,6,"#ff866d");
    });
  }
  function river() {
    c.fillStyle="#b9ded8";c.fillRect(0,408,1600,112);
    for(let i=0;i<24;i++) at(19+i*167%1520,423+i*37%91,1,()=>path("M0 0q12 5 23 0t26 0",null,"#fff7de",3));
    at(642,430,1,()=>{
      path("M-196-8Q0-111 196-8M-196 15Q0-88 196 15",null,"#b77569",6);
      for(let x=-180;x<=180;x+=30) path(`M${x} ${-59+x*x/750}v24`,null,"#b77569",4);
      path("M-118-15v37M116-15v37",null,"#b77569",10);
    });
  }
  function tree() {
    path("M-12 0Q-7-54-43-100L-8-91L3-133L13-79L47-93Q8-50 14 0Z","#daa187");
    path("M-86-101C-131-107-115-157-89-162Q-90-205-46-203Q-14-249 29-216Q85-225 80-179C135-156 116-109 91-107Q83-61 31-78Q4-56-32-76Q-73-65-86-101Z","#ffc4c7","#c78083",4);
    for(const [x,y] of [[-40,-173],[8,-114],[67,-147]]) at(x,y,1,()=>flower("#ffefdb"));
  }
  function flower(color) {
    for(let n=0;n<5;n++) {
      c.rotate(Math.PI*2/5); dot(0,7,5,color);
    }
    dot(0,0,4,"#f5b04f");
  }
  function shrubs(map) {
    for(let x=0;x<1600;x+=200) at(x,518,1,()=>{
      path("M-2 0Q-6-32 32-29Q47-75 85-48Q125-95 151-40Q186-44 202 0Z",
        ["#aac990","#c0d780","#9989af"][map],"#ab7876");
      if(x%600!==200) at(90,-23,.8,()=>flower(map===2?"#ffe9a9":"#fff3e6"));
      if(x%400===200) at(43,-12,.52,()=>flower("#ffd29d"));
    });
  }
  function strip(width,top,rate,paint) {
    const tile=document.createElement("canvas");
    tile.width=width; tile.height=518-top;
    c=tile.getContext("2d");
    c.translate(0,-top);
    c.lineCap=c.lineJoin="round";
    paint();
    layers.push({tile,top,rate});
  }
  function build(map) {
    layers=[];
    strip(1280,0,0,()=>sky(map));
    strip(1840,40,.055,clouds);
    if(map!==1) strip(1600,150,.135,()=>skyline(map));
    else strip(1600,260,.135,()=>hills(map));
    if(map!==0) strip(1600,120,.21,()=>landmark(map));
    if(map===0) strip(1600,275,.23,()=>hills(map));
    if(map===0) strip(1600,340,.38,river);
    if(map===1) strip(1600,245,.42,()=>{
      for(const [x,s] of [[168,1],[480,.65],[1180,.85],[1420,1.04]]) at(x,493,s,tree);
    });
    if(map===2) strip(1600,397,.4,()=>{
      c.fillStyle="#cdb6d5";c.fillRect(0,418,1600,100);
      for(let x=0;x<1600;x+=80) {
        path(`M${x+20} 407v70`,null,"#aa798e",6);
        dot(x+20,409,7,"#ffedab");
      }
      c.fillStyle="#b48295";c.fillRect(0,426,1600,5);
    });
    strip(1600,443,.7,()=>shrubs(map));
    c=null;
    active=map;
  }
  return {draw(ctx,map,distance) {
    if(map!==active) build(map);
    for(const {tile,top,rate} of layers) {
      const x=-Math.round(distance*rate)%tile.width;
      ctx.drawImage(tile,x,top);
      if(x+tile.width<1280) ctx.drawImage(tile,x+tile.width,top);
    }
    ctx.fillStyle="#fff7e93d";
    ctx.fillRect(0,0,1280,518);
  }};
})();
