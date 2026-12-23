process.chdir(__dirname+'/..');require('../rules.js');const fs=require('fs'),J=JAM;const out=[],t0=Date.now();
for(let n=1;n<=60;n++){const g=J.plan(n).goal;let b=null,bd=9,ok=0,t=0;
 for(let s=1;s<4000&&ok<45;s++){t++;const L=J.make(n,s);if(!L)continue;ok++;let d=Math.abs(J.rate(L,40)-g);if(d<bd+.06){d=Math.abs(J.rate(L,150)-g);if(d<bd){bd=d;b={s,L,w:J.rate(L,300)}}}}
 if(!b){console.log(n,'NONE');out.push(0);continue}
 out.push(b.s);const h=J.hint(b.L,J.start(b.L),3000);console.log(`L${n} ${b.L.w}x${b.L.h} cars ${b.L.cars.length} ppl ${b.L.q.length} myst ${b.L.cars.filter(c=>c.myst).length} cows ${b.L.cows.length} flip ${b.L.cars.filter(c=>c.flip).length} win ${b.w.toFixed(2)} goal ${g.toFixed(2)} hint ${h>=0} valid ${ok}/${t}`)}
let r=fs.readFileSync('rules.js','utf8').replace(/const SEEDS = \[.*?\];/,'const SEEDS = ['+out.join(', ')+'];');fs.writeFileSync('rules.js',r);console.log((Date.now()-t0)/1000);
