// Plays one level to its finish in the real browser build, using only
// keyboard input (Space down/up). The bot reads state via window.wilder.debug.
// Requires Playwright: npm i -D playwright && npx playwright install chromium
// Plays a level in the real browser build using only keyboard input.
const {chromium}=require('playwright');
// Usage: node test/browser/playthrough.cjs [baseUrl] [biome] [levelIndex] [screenshot.png]
const [url='http://localhost:8000/',biome='tree',level='0',out]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:430,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await p.goto(url);await p.waitForFunction(()=>window.wilder?.debug);await p.click('#t-explore');
 await p.click('#b-'+biome);await p.click(`#levels button[data-i="${level}"]`);await p.click('#enter');
 await p.waitForTimeout(500);
 let down=false,shots=0;
 const t0=Date.now();
 while(Date.now()-t0<240000){
  const st=await p.evaluate(()=>{const r=window.wilder.debug.run;if(!r)return null;
   return {mode:r.mode,approaching:r.approaching,waiting:r.waiting,phase:r.phase,window:r.window,drive:r.gate?.drive,flight:r.flight?{caught:r.flight.caught}:null};});
  if(!st)break;
  if(st.mode==='won')break;
  let want=null;
  if(st.mode==='ready'||st.mode==='lost')want='tap';
  else if(st.approaching)want='hold';
  else if(st.mode!=='gate')want='up';
  else if(st.waiting)want='up';
  else if(st.drive==='wheel')want=st.window?'tap':'up';
  else if(['balance','pump','lift'].includes(st.drive))want=st.phase<.5?'hold':'up';
  else if(st.flight)want=(!st.flight.caught&&st.phase>.7)?'tap':'up';
  else want=st.window?'tap':'up';
  if(want==='tap'){if(down){await p.keyboard.up('Space');}await p.keyboard.down('Space');await p.keyboard.up('Space');down=false;}
  else if(want==='hold'&&!down){await p.keyboard.down('Space');down=true;}
  else if(want==='up'&&down){await p.keyboard.up('Space');down=false;}
  if(out&&Date.now()-t0>shots*6000+2500&&shots<3){await p.screenshot({path:out.replace('.png',`-${shots}.png`)});shots++;}
  await p.waitForTimeout(16);
 }
 const res=await p.evaluate(()=>({mode:window.wilder.debug.run?.mode,saved:window.wilder.debug.saved,label:document.getElementById('runlabels').textContent}));
 if(out)await p.screenshot({path:out});
 console.log(JSON.stringify({res,secs:(Date.now()-t0)/1000,errs}));
 await b.close();
})();
