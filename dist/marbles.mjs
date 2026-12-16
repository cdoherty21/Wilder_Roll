// The marble collection: every finish the player can roll, how each is earned,
// and where the three hidden marbles wait. Pure data and helpers, no DOM.

// css: the swatch drawn in the menu. look: the 3D finish (see campaign.mjs).
export const MARBLES={
 classic:{name:'Ember Glow',how:'Your first marble.',css:'radial-gradient(circle at 34% 30%,#fff4c4,#ffc84e 38%,#ff8a1e 72%,#a04a08)',light:0xffb84d},
 heartwood:{name:'Heartwood',how:'Finish Mushroom Steps through the secret hollow.',css:'repeating-linear-gradient(100deg,#6b3518 0 5px,#a65d2e 5px 9px,#e0a15e 9px 11px)',light:0xffa25a},
 acorn:{name:'Amber Acorn',biome:'tree',hidden:true,how:'Hidden in the Redwood. Something glints where the camera never looks. Look around.',css:'linear-gradient(#4a2a14 0 34%,#7a4a22 34% 40%,#ffb347 40%,#c8641a)',light:0xffb347},
 glacier:{name:'Glacier Glass',biome:'peak',hidden:true,how:'Hidden on the Mountain, high above a lift. Only a bold release reaches it.',css:'radial-gradient(circle at 35% 30%,#ffffff,#bff0ff 35%,#5ab8f0 75%,#1d5e9e)',light:0x9fe4ff},
 moonpearl:{name:'Moon Pearl',biome:'reef',hidden:true,how:'Hidden in the Coral Reef. Look closely for a sleeping clam, then be bold.',css:'radial-gradient(circle at 35% 30%,#ffffff,#ffe9f4 30%,#c9d8ff 60%,#f4c7e6 80%,#b48fc8)',light:0xffd6f0},
 redwood:{name:'Redwood Burl',biome:'tree',how:'Clear all 10 Redwood levels.',css:'radial-gradient(circle at 40% 40%,#c8743e,#7a3418 30%,#b5562a 45%,#5a2410 70%,#8c3a18)',light:0xff9a5a},
 summit:{name:'Summit Granite',biome:'peak',how:'Clear all 10 Mountain levels.',css:'radial-gradient(circle at 35% 25%,#ffffff 0 22%,#c9d2dc 24%,#8794a6 60%,#4a5466)',light:0xd8ecff},
 coral:{name:'Living Coral',biome:'reef',how:'Clear all 10 Coral Reef levels.',css:'radial-gradient(circle at 30% 30%,#ffe0b0,#ff8a6a 35%,#f0507a 65%,#8a2a6a)',light:0xff8aa8}
};
export const MARBLE_ORDER=['classic','heartwood','acorn','glacier','moonpearl','redwood','summit','coral'];
export const BIOME_MARBLE={tree:'redwood',peak:'summit',reef:'coral'};
