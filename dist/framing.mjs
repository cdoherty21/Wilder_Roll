export function frameDistance(sc,gate,aspect){
 const span=sc?Math.max(sc.D+33,sc.H*1.09):gate?Math.max(54,Math.hypot(...gate.delta)*.5):72;
 return Math.max(106,(span+16)/(.67*Math.min(1,aspect)),span*1.85);
}
