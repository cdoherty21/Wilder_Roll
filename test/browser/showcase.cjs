// Plays the showcase levels in the real browser build with keyboard input only
// (Space for the machine, arrow keys to orbit, H for the route). The bot reads
// state through window.wilder.debug, like a player watching the screen.
// Usage: node test/browser/showcase.cjs [baseUrl] [scenario] [shotDir]
// Scenarios: chain-safe chain-risky chain-miss hollow bubble-low bubble-high brace-ok brace-fail
const {chromium}=require('playwright');
const [url='http://localhost:8000/',scenario='chain-safe',shotDir='.']=process.argv.slice(2);
const LEVEL={chain:['tree',2],hollow:['tree',2],bubble:['reef',2],brace:['peak',0]};
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
 const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await p.goto(url);await p.waitForFunction(()=>window.wilder?.debug);await p.click('#t-explore');
 const [biome,level]=LEVEL[scenario.split('-')[0]];
 await p.click('#b-'+biome);await p.click(`#levels button[data-i="${level}"]`);await p.click('#enter');
 await p.waitForTimeout(400);
 const shot=async name=>{await p.screenshot({path:`${shotDir}/${scenario}-${name}.png`});log.push('shot '+name);};
 const log=[];let down=false,loadedAt=null,missSeen=0,orbitDone=false,shotStates=new Set(),routeSet=false;
 const key=async want=>{
  if(want==='tap'){if(down)await p.keyboard.up('Space');await p.keyboard.down('Space');await p.keyboard.up('Space');down=false;}
  else if(want==='hold'&&!down){await p.keyboard.down('Space');down=true;}
  else if(want==='up'&&down){await p.keyboard.up('Space');down=false;}
 };
 const t0=Date.now();
 while(Date.now()-t0<300000){
  const st=await p.evaluate(()=>{const d=window.wilder.debug,r=d.run;if(!r)return null;const c=r.showActive?r.show:null;
   return {mode:r.mode,approaching:r.approaching,waiting:r.waiting,phase:r.phase,window:r.window,drive:r.gate?.drive,flight:r.flight?{caught:r.flight.caught}:null,
    route:r.route,show:c&&{type:c.type,state:c.state,bend:c.bend,timer:c.timer,y:c.y,wind:c.wind,theta:c.theta,omega:c.omega,retries:c.retries,reason:c.reason,strain:c.strain,cracked:c.cracked,route:c.route},
    seen:d.cosmetics.secretSeen,yaw:d.userYaw,hint:document.getElementById('showhint').textContent,chip:!document.getElementById('routechip').hidden};});
  if(!st)break;
  if(st.mode==='won')break;
  const c=st.show;
  if(c&&!shotStates.has(c.state)){shotStates.add(c.state);log.push(`${c.state} @${((Date.now()-t0)/1000).toFixed(1)}s`);
   if(['aim','loaded','rising','cross','landed','hollow','basket','tip'].includes(c.state)&&!(c.state==='aim'&&scenario==='hollow'))await shot(c.state);}
  if(c&&c.retries>missSeen){missSeen=c.retries;log.push('MISS: '+c.reason);await p.waitForTimeout(250);await shot('miss'+missSeen);}
  let want='up';
  if(c){
   if(c.type==='chain'){
    if(c.state==='aim'){
     if(scenario==='hollow'&&!orbitDone){
      // Look around the back of the bough with the arrow keys until the clue is spotted.
      for(let i=0;i<40&&!(await p.evaluate(()=>window.wilder.debug.cosmetics.secretSeen));i++)await p.keyboard.press(i<20?'ArrowLeft':'ArrowRight');
      await p.waitForTimeout(700);await shot('clue');
      orbitDone=true;log.push('secretSeen='+(await p.evaluate(()=>window.wilder.debug.cosmetics.secretSeen)));
      // Let the view ease back before aiming (route choice is a separate, explicit input).
      const before=await p.evaluate(()=>window.wilder.debug.run.route);
      await p.keyboard.press('h');routeSet=true;await p.waitForTimeout(3600);
      log.push('route '+before+' -> '+(await p.evaluate(()=>window.wilder.debug.run.route)));await shot('route');
      continue;
     }
     const target=scenario==='chain-miss'&&c.retries===0?.3:scenario==='hollow'?.64:.6;
     want=c.bend<target?'hold':'up';
    }else if(c.state==='loaded'){
     loadedAt??=c.timer;
     const go=scenario==='chain-risky'?c.timer-loadedAt>=.8:Math.abs(c.theta)<.05&&Math.abs(c.omega)<.15;
     want=go?'tap':'up';
    }
   }else if(c.type==='bubble'){
    const hold=scenario==='bubble-high'?3.3:2.3;
    want=c.state==='rest'?'hold':c.state==='rising'&&c.timer<hold?'hold':'up';
   }else if(c.type==='brace'){
    if(c.state==='wait')want='tap';
    else if(c.state==='cross')want=scenario==='brace-fail'&&c.retries===0?'up':Math.abs(c.wind)>.3?'hold':'up';
   }
  }else{
   if(st.mode==='ready'||st.mode==='lost')want='tap';
   else if(st.approaching)want='hold';
   else if(st.mode!=='gate'||st.waiting)want='up';
   else if(st.drive==='wheel')want=st.window?'tap':'up';
   else if(['balance','pump','lift'].includes(st.drive))want=st.phase<.5?'hold':'up';
   else if(st.flight)want=(!st.flight.caught&&st.phase>.7)?'tap':'up';
   else want=st.window?'tap':'up';
  }
  await key(want);
  await p.waitForTimeout(12);
 }
 await p.waitForTimeout(600);await shot('won');
 const res=await p.evaluate(()=>({mode:window.wilder.debug.run?.mode,routeTaken:window.wilder.debug.run?.routeTaken,stars:window.wilder.debug.run?.stars,
  elapsed:window.wilder.debug.run?.elapsed,saved:window.wilder.debug.saved,cosmetics:window.wilder.debug.cosmetics,toast:document.getElementById('toast').hidden?'':document.getElementById('toast').textContent}));
 if(scenario==='hollow'){
  // The cosmetic must survive a reload and be equippable from Settings.
  await p.reload();await p.waitForFunction(()=>window.wilder?.debug);
  const after=await p.evaluate(()=>window.wilder.debug.cosmetics);
  // Settings → Marble opens the Marble Collection, where marbles are swapped.
  await p.click('#t-set');await p.waitForTimeout(200);
  const label=await p.textContent('#set-finish');await shot('settings');
  await p.click('#set-finish');await p.waitForTimeout(200);await shot('collection');
  await p.click('#marblegrid button:nth-child(1)');const off=await p.evaluate(()=>window.wilder.debug.cosmetics.equipped);
  await p.click('#marblegrid button:nth-child(2)');const on=await p.evaluate(()=>window.wilder.debug.cosmetics.equipped);
  await p.click('#colclose');await p.click('#t-explore');
  await p.click('#b-tree');await p.click('#levels button[data-i="0"]');await p.click('#enter');await p.waitForTimeout(1200);await shot('heartwood-marble');
  res.afterReload={cosmetics:after,settingsLabel:label.trim(),toggled:[off,on]};
 }
 console.log(JSON.stringify({scenario,res,secs:((Date.now()-t0)/1000).toFixed(1),log,errs},null,1));
 await b.close();
})();
