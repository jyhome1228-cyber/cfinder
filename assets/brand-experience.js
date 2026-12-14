// Decorative pointer companion; preserve the native cursor and every normal click.
const capable = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#214ff2','#00a8e8','#7952e8','#0b9e95','#f18a36','#e64a89'];
let follower, frame = 0, timer = 0, x = 0, y = 0, tx = 0, ty = 0, colorIndex = 0, visible = false;
function hide() {
  visible = false;
  if (follower) follower.hidden = true;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
}
function sync() {
  if (!capable.matches || reduced.matches) { hide(); return; }
  if (follower) return;
  follower = document.createElement('div');
  follower.className = 'cf-brand-cursor';
  follower.setAttribute('aria-hidden','true');
  follower.dataset.colorIndex = '0';
  follower.hidden = true;
  const icon = document.createElement('span');
  icon.className = 'cf-brand-cursor-icon';
  follower.append(icon);
  document.body.append(follower);
}
function draw() {
  frame = 0;
  if (!visible || !follower) return;
  x += (tx-x)*.28; y += (ty-y)*.28;
  if (Math.abs(tx-x)+Math.abs(ty-y)<.6) { x=tx; y=ty; }
  follower.style.transform = `translate3d(${x}px,${y}px,0)`;
  if (x!==tx || y!==ty) frame = requestAnimationFrame(draw);
}
function move(event) {
  if (event.pointerType !== 'mouse' || !capable.matches || reduced.matches) return;
  if (document.querySelector('dialog[open], #brand-loader:not([hidden])') || event.target.closest?.('input,textarea,select,[contenteditable="true"]')) { hide(); return; }
  sync();
  tx = Math.max(2, Math.min(innerWidth-26, event.clientX+17));
  ty = Math.max(2, Math.min(innerHeight-26, event.clientY+19));
  if (!visible) { x=tx; y=ty; visible=true; follower.hidden=false; }
  if (!frame) frame=requestAnimationFrame(draw);
}
function click(event) {
  if (event.pointerType!=='mouse' || event.button!==0 || !visible || !follower) return;
  colorIndex=(colorIndex+1)%colors.length;
  follower.dataset.colorIndex=String(colorIndex);
  follower.style.setProperty('--cf-cursor-color', colors[colorIndex]);
  follower.classList.add('is-clicked');
  clearTimeout(timer);
  timer=setTimeout(()=>follower?.classList.remove('is-clicked'),160);
}
sync();
capable.addEventListener('change',sync);
reduced.addEventListener('change',sync);
document.addEventListener('pointermove',move,{passive:true});
document.addEventListener('pointerdown',click,{passive:true});
document.documentElement.addEventListener('pointerleave',hide);
window.addEventListener('blur',hide);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
