// Monotonic timestamps let delayed background callbacks and sub-second clips settle once.
export function createUsageTracker(initialTime=0){
  let last=initialTime,active=false;
  function tick(now){const elapsed=Number.isFinite(now)?Math.max(0,now-last)/1000:0;if(Number.isFinite(now))last=Math.max(last,now);return active?elapsed:0;}
  return {tick,transition(next,now){const elapsed=tick(now);active=Boolean(next);return elapsed;}};
}
