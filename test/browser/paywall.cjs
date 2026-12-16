// Mobile paywall flow in a desktop browser. The fake native store below is
// injected by this TEST ONLY via addInitScript; nothing like it ships in dist/.
// Usage: node test/browser/paywall.cjs [baseUrl] [screenshotDir]
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 // TEST-ONLY fake native bridge (never shipped in dist/).
 await p.addInitScript(()=>{
  let owned=false;
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{WilderStore:{
   addListener(){},getProduct:async()=>({available:true,productId:'full_game_unlock',price:'£2.99'}),
   getEntitlements:async()=>({productId:'full_game_unlock',owned,verified:owned}),
   restore:async()=>({productId:'full_game_unlock',owned,verified:owned}),
   purchase:async()=>{owned=true;return {state:'purchased',productId:'full_game_unlock',owned:true,verified:true};}}}};
 });
 await p.goto(process.argv[2]||'http://localhost:8000/');await p.waitForFunction(()=>window.wilder?.debug);await p.tap('#t-explore');await p.waitForTimeout(800);
 const lockedCount=await p.$$eval('#levels .locked',e=>e.length);
 await p.tap('#levels button[data-i="5"]');await p.waitForTimeout(400);
 const pw=await p.evaluate(()=>({enterHidden:document.getElementById('enter').hidden,buy:document.getElementById('buy').textContent}));
 await p.screenshot({path:(process.argv[3]||'.')+'/paywall.png'});
 await p.tap('#buy');await p.waitForTimeout(500);
 const after=await p.evaluate(()=>({locked:document.querySelectorAll('#levels .locked').length,enterHidden:document.getElementById('enter').hidden}));
 // pause / settings
 await p.tap('#enter');await p.waitForTimeout(800);
 await p.tap('#pausebtn');await p.waitForTimeout(300);
 const paused=await p.evaluate(()=>window.wilder.debug.paused);
 await p.screenshot({path:(process.argv[3]||'.')+'/pause.png'});
 await p.tap('#pausesettings');await p.waitForTimeout(200);await p.screenshot({path:(process.argv[3]||'.')+'/settings.png'});
 console.log(JSON.stringify({lockedCount,pw,after,paused,errs}));
 await b.close();
})();
