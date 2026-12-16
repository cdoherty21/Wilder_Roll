// Browser checks for the Full Biome Run, Watch the Climb and the signature finishes.
// Keyboard input only; state is read through window.wilder.debug (read-only).
// Usage: node test/browser/climb.cjs [baseUrl] [scenario] [shotDir]
//   run-<biome>    old-format saves with 10 clears -> Full Biome Run with one forced
//                  fall and a quick section retry (assisted), then the finale.
//   watch-<biome>  clear level 1 for real (records a replay), then Watch the Climb to the
//                  end; checks the replay is used, labels, finale, and that saves never change.
//   top-<biome>    win level 10 normally and capture the signature finish.
const {chromium}=require('playwright');
const [url='http://localhost:8000/',scenario='run-tree',shotDir='.']=process.argv.slice(2);
const [what,biome]=scenario.split('-');
const IDS={tree:'tree',reef:'reef',peak:'peak'};
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
 // Saves in the format the game has always written, with no replays: an "old save".
 const old={};for(let i=1;i<=10;i++)old[`${IDS[biome]}-${i}`]=i%2?{done:true,stars:2,best:40+i}:{done:true};
 if(what!=='top')await ctx.addInitScript(s=>{if(!localStorage.getItem('smallwonders-campaign-2'))localStorage.setItem('smallwonders-campaign-2',s);},JSON.stringify(old));
 const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await p.goto(url);await p.waitForFunction(()=>window.wilder?.debug);await p.click('#t-explore');
 await p.click('#b-'+biome);await p.waitForTimeout(300);
 const log=[];const t0=Date.now();
 const shot=async name=>{await p.screenshot({path:`${shotDir}/${scenario}-${name}.png`});log.push(`shot ${name} @${((Date.now()-t0)/1000).toFixed(1)}s`);};
 const storage=()=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
 let down=false;
 const key=async want=>{
  if(want==='tap'){if(down)await p.keyboard.up('Space');await p.keyboard.down('Space');await p.keyboard.up('Space');down=false;}
  else if(want==='hold'&&!down){await p.keyboard.down('Space');down=true;}
  else if(want==='up'&&down){await p.keyboard.up('Space');down=false;}
 };
 // One decision for the current machine (same policy as the authored player).
 const decide=async(sabotage=false)=>{
  const st=await p.evaluate(()=>{const r=window.wilder.debug.run;if(!r)return null;const c=r.showActive?r.show:null;
   return {mode:r.mode,approaching:r.approaching,waiting:r.waiting,phase:r.phase,window:r.window,drive:r.gate?.drive,flight:r.flight?{caught:r.flight.caught}:null,
    show:c&&{type:c.type,state:c.state,bend:c.bend,timer:c.timer,wind:c.wind,theta:c.theta,omega:c.omega}};});
  if(!st)return null;
  const c=st.show;let want='up';
  if(c){
   if(c.type==='chain')want=c.state==='aim'?(c.bend<.6?'hold':'up'):c.state==='loaded'&&Math.abs(c.theta)<.05&&Math.abs(c.omega)<.15?'tap':'up';
   else if(c.type==='bubble')want=c.state==='rest'||(c.state==='rising'&&c.timer<2.3)?'hold':'up';
   else want=c.state==='wait'||(c.state==='cross'&&Math.abs(c.wind)>.3)?'hold':'up';
  }else if(st.mode==='ready'||st.mode==='lost')want='tap';
  else if(st.approaching)want='hold';
  else if(st.mode!=='gate'||st.waiting)want='up';
  else if(sabotage&&['balance','pump','lift'].includes(st.drive))want='hold';      // hold too long: overshoot
  else if(sabotage&&['tap','catch'].includes(st.drive))want=st.window?'up':'tap';  // tap while blocked
  else if(st.drive==='wheel')want=st.window?'tap':'up';
  else if(['balance','pump','lift'].includes(st.drive))want=st.phase<.5?'hold':'up';
  else if(st.flight)want=(!st.flight.caught&&st.phase>.7)?'tap':'up';
  else want=st.window?'tap':'up';
  await key(want);return st;
 };
 const res={};
 if(what==='run'){
  res.card=await p.evaluate(()=>({info:document.getElementById('climbinfo').textContent,start:!document.getElementById('climbstart').hidden,watch:!document.getElementById('watchclimb').hidden}));
  const before=await p.evaluate(()=>localStorage.getItem('smallwonders-campaign-2'));
  await p.click('#climbstart');await p.waitForTimeout(500);await shot('start');
  let sabotaged=false,lastIndex=0,lostShot=false,handShots=0;
  while(Date.now()-t0<900000){
   const c=await p.evaluate(()=>window.wilder.debug.climb);
   if(!c||c.mode==='done')break;
   if(c.index!==lastIndex){lastIndex=c.index;log.push(`handoff -> section ${c.index+1} @${((Date.now()-t0)/1000).toFixed(1)}s clock ${c.time.toFixed(1)}`);
    if(handShots<2){await p.waitForTimeout(150);await shot('handoff'+c.index);handShots++;}}
   if(c.lost){
    if(!lostShot){await shot('fell');lostShot=true;}
    await key('tap');log.push('quick retry of section '+(c.index+1));await p.waitForTimeout(100);
    // The view must follow the new section machine, not the one that fell.
    const shown=await p.evaluate(()=>window.wilder.debug.run.mode);
    if(shown==='lost'||shown==='fall'){errs.push('after a retry the view still shows the lost machine');break;}
    continue;
   }
   const sab=c.index===1&&!sabotaged;
   const st=await decide(sab);
   if(sab&&st?.mode==='fall'){sabotaged=true;log.push('forced a fall in section 2');}
   await p.waitForTimeout(10);
  }
  await key('up');
  res.climb=await p.evaluate(()=>window.wilder.debug.climb);
  res.label=await p.textContent('#runlabels');
  await p.waitForTimeout(900);await shot('finale-1');await p.waitForTimeout(2500);await shot('finale-2');await p.waitForTimeout(3200);await shot('finale-3');
  res.records=await p.evaluate(()=>JSON.parse(localStorage.getItem('wilderroll-climb-1')||'{}'));
  res.levelSavesUnchanged=(await p.evaluate(()=>localStorage.getItem('smallwonders-campaign-2')))===before;
  // Restart from the bottom is clean again.
  await p.waitForTimeout(2500);
  await p.keyboard.press('r');await p.waitForTimeout(300);
  res.afterRestart=await p.evaluate(()=>window.wilder.debug.climb);
 }else if(what==='watch'){
  // Clear level 1 for real so a recording of the player's own run exists.
  await p.click('#levels button[data-i="0"]');await p.click('#enter');await p.waitForTimeout(300);
  while(Date.now()-t0<120000){const st=await decide();if(!st||st.mode==='won')break;await p.waitForTimeout(10);}
  await key('up');
  res.replayStored=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('wilderroll-replays-1')||'{}')));
  await p.click('#mapbtn');await p.waitForTimeout(300);
  const snap=await storage();
  await p.click('#watchclimb');await p.waitForTimeout(400);await shot('intro-close');
  await p.waitForTimeout(3000);await shot('intro-pullback');
  res.cine=await p.evaluate(()=>window.wilder.debug.cine);
  let last=-1,shots=0,lastLabel='';
  while(Date.now()-t0<900000){
   const c=await p.evaluate(()=>({c:window.wilder.debug.cine,shot:window.wilder.debug.shot,label:document.getElementById('runlabels').textContent}));
   if(!c.c)break;
   if(c.c.index!==last){last=c.c.index;log.push('section '+(last+1)+': '+c.label+` @${((Date.now()-t0)/1000).toFixed(1)}s`);if(shots<3&&(last===0||last===1||last===5)){await p.waitForTimeout(1500);await shot('section'+(last+1));shots++;}}
   if(c.shot==='finale'){log.push('finale started');await p.waitForTimeout(800);await shot('finale-1');await p.waitForTimeout(2600);await shot('finale-2');await p.waitForTimeout(3000);await shot('finale-3');break;}
   await p.waitForTimeout(250);
  }
  await p.waitForTimeout(3000);
  res.backOnMap=await p.evaluate(()=>!document.getElementById('menu').hidden);
  res.storageUnchanged=(await storage())===snap;
  // Skipping mid-way also changes nothing.
  await p.click('#watchclimb');await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.waitForTimeout(400);
  res.skipToMap=await p.evaluate(()=>!document.getElementById('menu').hidden);
  res.storageUnchangedAfterSkip=(await storage())===snap;
 }else if(what==='top'){
  // Unlock by clearing the first nine levels' saves directly is not possible without the store; the
  // browser build is the full game, so just play level 10.
  await p.click('#levels button[data-i="9"]');await p.click('#enter');await p.waitForTimeout(300);
  while(Date.now()-t0<300000){const st=await decide();if(!st||st.mode==='won')break;await p.waitForTimeout(10);}
  await key('up');
  res.shot=await p.evaluate(()=>window.wilder.debug.shot);
  await p.waitForTimeout(700);await shot('finale-1');await p.waitForTimeout(2300);await shot('finale-2');await p.waitForTimeout(2600);await shot('finale-3');
  await p.waitForTimeout(2500);res.after=await p.evaluate(()=>({shot:window.wilder.debug.shot,mode:window.wilder.debug.run?.mode}));await shot('after');
 }
 console.log(JSON.stringify({scenario,res,secs:((Date.now()-t0)/1000).toFixed(1),log,errs:errs.slice(0,8)},null,1));
 await b.close();
})();
