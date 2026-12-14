const menu = document.querySelector('#menu');
const zoom = document.querySelector('#zoom');
document.querySelector('#open').onclick = () => menu.showModal();
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('a')) dialog.close();
  });
});

// Images can also be opened directly when JavaScript is unavailable.
if (zoom) {
  let gallery = [];
  const viewer = zoom.querySelector('.viewer');
  const photo = viewer.querySelector('img');
  const scale = zoom.querySelector('#scale');
  let current = 0;
  function magnify(active) {
    viewer.classList.toggle('large', active);
    scale.classList.toggle('magnified',active);
    scale.setAttribute('aria-label', active ? 'Уменьшить экран' : 'Увеличить экран');
    viewer.scrollTo(0,0);
  }
  function display(index) {
    current = (index + gallery.length) % gallery.length;
    magnify(false);
    photo.src = gallery[current].href;
    photo.alt = gallery[current].querySelector('img').alt || gallery[current].textContent.trim();
    viewer.classList.toggle('full-layout', gallery[current].parentElement.classList.contains('layouts'));
    zoom.querySelector('output').value = (current + 1) + ' / ' + gallery.length;
    if (!zoom.open) zoom.showModal();
  }
  document.querySelectorAll('.gallery, .layouts').forEach(group => {
    const links = [...group.querySelectorAll('a')];
    links.forEach((a,i) => a.onclick = e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      gallery = links;
      display(i);
    });
  });
  zoom.querySelector('#prev').onclick = () => display(current-1);
  zoom.querySelector('#forward').onclick = () => display(current+1);
  zoom.onkeydown = e => {
    if (e.key === 'ArrowRight') display(current+1);
    if (e.key === 'ArrowLeft') display(current-1);
  };
  scale.onclick = photo.onclick = () => magnify(!viewer.classList.contains('large'));
  viewer.onclick = e => { if (e.target === viewer) zoom.close(); };
  let start;
  viewer.ontouchstart = e => start = e.touches[0];
  viewer.ontouchend = e => {
    if (!start || viewer.classList.contains('large')) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy)*1.5)) display(current - Math.sign(dx));
  };
}

// Four-pointed stars drift across the page and briefly follow the pointer.
const canvas = document.createElement('canvas');
canvas.className = 'stars';
canvas.setAttribute('aria-hidden','true');
document.body.append(canvas);
const ctx = canvas.getContext('2d');
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const color = getComputedStyle(document.documentElement).getPropertyValue('--sky').trim();
const spark = new Path2D('M0 -1 Q.08 -.09 .82 0 Q.08 .09 0 1 Q-.08 .09 -.82 0 Q-.08 -.09 0 -1Z');
let enabled = !reduced.matches;
try { enabled = enabled && localStorage.getItem('sky') !== 'off'; } catch {}
let stars = [], trail = [], frame, last = 0, lastPointer = 0;
function resizeSky() {
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  stars = Array.from({length: Math.min(40,Math.max(14,Math.round(innerWidth/36)))}, (_,i) => ({
    x: Math.random()*innerWidth, y: Math.random()*innerHeight,
    size: i%6 === 0 ? 9+Math.random()*4 : 3+Math.random()*4,
    speed: 12+Math.random()*22, phase: Math.random()*6.28
  }));
}
function draw(x,y,size,angle,opacity) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size,size);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.fill(spark);
  ctx.restore();
}
function animate(now) {
  frame = requestAnimationFrame(animate);
  if (now-last < 1000/45) return;
  const dt = Math.min(.06,(now-last)/1000);
  last = now;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  for (const s of stars) {
    const phase = now*.001 + s.phase;
    s.y += dt*s.speed;
    s.x += dt*(8+Math.sin(phase)*14);
    if (s.y > innerHeight+14) {s.y = -14; s.x = Math.random()*innerWidth;}
    if (s.x > innerWidth+14) s.x = -14;
    const pulse = .65+.35*Math.sin(phase*1.8);
    draw(s.x,s.y,s.size*(.74+.26*pulse),phase*.43,.8*pulse);
  }
  trail = trail.filter(t => now-t.time < 850);
  for (const t of trail) {
    const age = Math.max(0,(now-t.time)/850);
    draw(t.x+t.vx*age,t.y+t.vy*age+35*age*age,t.size*(1-age),age*2,.95*(1-age));
  }
}
function syncSky() {
  cancelAnimationFrame(frame);
  motion.querySelector('span').textContent = enabled ? 'Выключить звёзды' : 'Включить звёзды';
  motion.setAttribute('aria-pressed',String(enabled));
  canvas.hidden = !enabled;
  if (enabled && !document.hidden && !zoom?.open) frame = requestAnimationFrame(animate);
}
function burst(e,n) {
  if (!enabled || menu.open || zoom?.open) return;
  for(let i=0;i<n;i++) trail.push({x:e.clientX,y:e.clientY,time:performance.now(),
    vx:(Math.random()-.5)*72,vy:Math.random()*48-52,size:5+Math.random()*8});
  if (trail.length > 64) trail.splice(0,trail.length-64);
}
addEventListener('pointermove',e=>{
  if (e.pointerType==='mouse' && performance.now()-lastPointer>55) {
    lastPointer = performance.now(); burst(e,1);
  }
},{passive:true});
addEventListener('pointerdown',e=>burst(e,7),{passive:true});
motion.onclick = () => {
  enabled = !enabled;
  try {localStorage.setItem('sky',enabled?'on':'off');} catch {}
  syncSky();
};
reduced.onchange = () => {if(reduced.matches){enabled=false;syncSky();}};
addEventListener('resize',resizeSky);
document.addEventListener('visibilitychange',syncSky);
zoom?.addEventListener('close',syncSky);
if(zoom) new MutationObserver(syncSky).observe(zoom,{attributes:true,attributeFilter:['open']});
resizeSky();
syncSky();
