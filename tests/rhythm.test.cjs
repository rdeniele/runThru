const test = require("node:test");
const assert = require("node:assert/strict");
const rhythm = require("../web/rhythm.js");

for (const level of [0,1,2]) {
  test("Chart "+level+" · every note is playable and required for 100,000",()=>{
    const r = rhythm.create(level);
    let last = 0;
    for (const n of r.notes) {
      assert.ok(n.at-last>=r.beat/2-.001 && n.at<rhythm.duration-r.window);
      assert.equal(n.boss,n.at>=r.bossStart);
      assert.equal(rhythm.strike(r,n.at,n.lane).grade,"perfect");
      last=n.at;
    }
    assert.equal(r.hp,0);
    assert.equal(r.max,r.notes.length);
    assert.equal(rhythm.score(r),100000);
    rhythm.strike(r,last+.1,0);
    assert.ok(rhythm.score(r)<100000);
    assert.equal(r.extra,1);
    assert.equal(r.combo,r.max);
    assert.equal(r.blocked,1);
    rhythm.strike(r,63.999,0);
    assert.equal(r.combo,0);
  });
  test("Chart "+level+" · late timing, wrong lane and boss failure",()=>{
    const r=rhythm.create(level);
    const [first,second]=r.notes;
    assert.equal(rhythm.strike(r,first.at+r.perfectWindow+.01,first.lane).grade,"good");
    assert.equal(rhythm.strike(r,second.at,1-second.lane),null);
    rhythm.expire(r,rhythm.duration);
    assert.equal(r.miss,r.notes.length-1);
    assert.equal(r.hp,r.required);
    assert.equal(r.combo,0);
  });
  test("Chart "+level+" · can beat boss without a perfect score",()=>{
    const r=rhythm.create(level);
    for(const n of r.notes) if(n.boss && r.hp) rhythm.strike(r,n.at,n.lane);
    rhythm.expire(r,rhythm.duration);
    assert.equal(r.hp,0);
    assert.ok(rhythm.score(r)<100000);
  });
}
test("Ranks use the score, including exact boundaries",()=>{
  for(const [score,rank] of [[0,"Lose"],[49999,"Lose"],[50000,"Good"],[69999,"Good"],
      [70000,"Great"],[89999,"Great"],[90000,"Excellent"],[99999,"Excellent"],[100000,"Perfect"]])
    assert.equal(rhythm.rank(score),rank);
});
test("Four fruit cues preserve one combo break without hiding misses",()=>{
  for(const level of [0,1,2]){
    const r=rhythm.create(level,20261226);
    assert.equal(r.notes.filter(n=>n.fruit).length,4);
    const first=r.notes.findIndex(n=>n.fruit);
    for(const n of r.notes.slice(0,first+1)) rhythm.strike(r,n.at,n.lane);
    assert.ok(r.shield);
    rhythm.expire(r,r.notes[first+1].at+r.window+.001);
    assert.equal(r.miss,1);
    assert.equal(r.combo,first+1);
    assert.equal(r.shield,false);
    rhythm.expire(r,r.notes[first+2].at+r.window+.001);
    assert.equal(r.combo,0);
  }
});

test("Lane phrases include triples in both directions without long repetitive runs",()=>{
  for(const level of [0,1,2]) {
    const {notes}=rhythm.create(level);
    const lanes=notes.map(n=>n.lane?"H":"L").join("");
    assert.match(lanes,/HHH/);
    assert.match(lanes,/LLL/);
    assert.doesNotMatch(lanes,/H{4}|L{4}|(?:HL){4}|(?:LH){4}/);
    assert.equal(notes.length,[121,180,244][level]);
    assert.equal(notes.filter(n=>n.boss).length,[28,37,51][level]);
  }
});
