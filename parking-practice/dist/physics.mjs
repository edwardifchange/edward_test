export const VEHICLE = Object.freeze({ wheelbase: 2.908, front: 3.815, rear: 1.043, width: 1.847, track: 1.566, maxSteer: 35 * Math.PI / 180, wheelLimit: 540 });
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const normalizeAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
export function travel(state, distance, steer = state.steer) {
  const k = Math.tan(steer) / VEHICLE.wheelbase;
  const angle = state.theta + distance * k;
  if (Math.abs(k) < 1e-9) return { ...state, x: state.x + distance * Math.cos(state.theta), y: state.y + distance * Math.sin(state.theta) };
  return { ...state, x: state.x + (Math.sin(angle) - Math.sin(state.theta)) / k, y: state.y + (Math.cos(state.theta) - Math.cos(angle)) / k, theta: normalizeAngle(angle) };
}
export function point(state, longitudinal, lateral) {
  return { x: state.x + longitudinal * Math.cos(state.theta) - lateral * Math.sin(state.theta), y: state.y + longitudinal * Math.sin(state.theta) + lateral * Math.cos(state.theta) };
}
export function corners(state) {
  return [[-VEHICLE.rear, -VEHICLE.width/2], [VEHICLE.front, -VEHICLE.width/2], [VEHICLE.front, VEHICLE.width/2], [-VEHICLE.rear, VEHICLE.width/2]].map(([a,b]) => point(state,a,b));
}
export function integrate(state, dt, { throttle = false, brake = false } = {}) {
  const direction = state.gear === 'D' ? 1 : state.gear === 'R' ? -1 : 0;
  const target = direction * (throttle ? 1.9 : .42);
  let v = state.v;
  if (brake || !direction) { const decel = brake ? 3.8 : 5; v = Math.sign(v) * Math.max(0, Math.abs(v) - decel * dt); }
  else { const rate = throttle ? .9 : 1.1; v += clamp(target - v, -rate*dt, rate*dt); }
  const distance = (state.v + v) * .5 * dt;
  return { ...travel(state, distance), v };
}
export function segmentCrosses(a,b,c,d) {
  const cross = (p,q,r) => (q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const on = (p,q,r) => Math.abs(cross(p,q,r)) < 1e-8 && r.x >= Math.min(p.x,q.x)-1e-8 && r.x <= Math.max(p.x,q.x)+1e-8 && r.y >= Math.min(p.y,q.y)-1e-8 && r.y <= Math.max(p.y,q.y)+1e-8;
  return (cross(a,b,c)*cross(a,b,d) < 0 && cross(c,d,a)*cross(c,d,b) < 0) || on(a,b,c) || on(a,b,d) || on(c,d,a) || on(c,d,b);
}
export function insidePolygon(p, poly) {
  let inside = false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) { const a=poly[i],b=poly[j]; if ((a.y>p.y)!==(b.y>p.y) && p.x < (b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside; }
  return inside;
}
export function touchesLine(state, a, b) {
  const poly = corners(state);
  return insidePolygon(a,poly) || insidePolygon(b,poly) || poly.some((p,i) => segmentCrosses(p,poly[(i+1)%4],a,b));
}
export function overlapsRect(state, rect) {
  const poly=corners(state), box=[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}];
  const axes=[{x:1,y:0},{x:0,y:1},{x:Math.cos(state.theta),y:Math.sin(state.theta)},{x:-Math.sin(state.theta),y:Math.cos(state.theta)}];
  return axes.every(axis=>{const a=poly.map(p=>p.x*axis.x+p.y*axis.y),b=box.map(p=>p.x*axis.x+p.y*axis.y);return Math.max(...a)>Math.min(...b)&&Math.max(...b)>Math.min(...a);});
}
export function parked(state, bay, heading) {
  return Math.abs(state.v) < .035 && Math.abs(normalizeAngle(state.theta-heading)) < 4*Math.PI/180 && corners(state).every(p => p.x > bay.x+.055 && p.x < bay.x+bay.w-.055 && p.y > bay.y+.055 && p.y < bay.y+bay.h-.055);
}
export const SCENES = Object.freeze({
  reverse: { title: '倒车入库', sub: '倒进车库，摆正后停车', width: 22, height: 15.8, bay: {x:9.7,y:8.2,w:2.8,h:5.7}, start: {x:14.9,y:4.3,theta:0}, heading: -Math.PI/2, lines: [[9.7,8.2,9.7,13.9],[12.5,8.2,12.5,13.9],[9.7,13.9,12.5,13.9]], hint: '先挂 R，向右打方向倒入车库；车身接近摆正时回轮，再轻踩刹车。' },
  parallel: { title: '侧方停车', sub: '倒入右侧车位，与边线平行', width: 22, height: 14, bay: {x:7.2,y:8.4,w:7,h:2.5}, start: {x:15,y:6.4,theta:0}, heading:0, lines:[[7.2,8.4,7.2,10.9],[7.2,10.9,14.2,10.9],[14.2,8.4,14.2,10.9]], hint: '先挂 R，右打方向让车尾进入车位，再左打方向摆正；看车头外摆，及时回轮。' }
});
export const LEVELS = Object.freeze({
 reverse: [
  {name:'基础入库', difficulty:'标准', obstacles:[]},
  {name:'立柱车库', difficulty:'进阶', obstacles:[{x:8.35,y:9.2,w:.75,h:.75,kind:'pillar'},{x:13.15,y:9.2,w:.75,h:.75,kind:'pillar'},{x:17.4,y:8.1,w:2.4,h:3.7,kind:'block'}]},
  {name:'狭窄庭院', difficulty:'挑战', obstacles:[{x:8.35,y:9.2,w:.75,h:.75,kind:'pillar'},{x:13.15,y:9.2,w:.75,h:.75,kind:'pillar'},{x:14.2,y:8.6,w:4.8,h:2,kind:'block'},{x:4.7,y:4,w:1.1,h:7.8,kind:'block'},{x:6.9,y:1,w:11.7,h:.55,kind:'block'}]}
 ],
 parallel: [
  {name:'路边停车', difficulty:'标准', obstacles:[{x:2.25,y:8.6,w:4.45,h:1.78,kind:'car'},{x:14.7,y:8.6,w:4.45,h:1.78,kind:'car'}]},
  {name:'护栏车位', difficulty:'进阶', obstacles:[{x:2.25,y:8.6,w:4.45,h:1.78,kind:'car'},{x:14.7,y:8.6,w:4.45,h:1.78,kind:'car'},{x:7.2,y:11.15,w:7,h:.55,kind:'block'},{x:5.85,y:6.1,w:.65,h:1.7,kind:'pillar'}]},
  {name:'窄路穿行', difficulty:'挑战', obstacles:[{x:2.25,y:8.6,w:4.45,h:1.78,kind:'car'},{x:14.7,y:8.6,w:4.45,h:1.78,kind:'car'},{x:7.2,y:11.15,w:7,h:.55,kind:'block'},{x:5.85,y:6.1,w:.65,h:1.7,kind:'pillar'},{x:6.9,y:2.9,w:13,h:.45,kind:'block'},{x:19.55,y:3.8,w:.65,h:7.3,kind:'block'}]}
 ]
});
