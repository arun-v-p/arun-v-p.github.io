// One diagram, three explanations. Hover, keyboard and touch select the same layers.
const engine = document.querySelector('.engine');
const steps = [...engine.querySelectorAll('.steps button')];
const panels = engine.querySelectorAll('.mechanism p');
const layers = engine.querySelectorAll('.layer');
function selectStep(index) {
  engine.dataset.step = index;
  steps.forEach((button,i) => {
    button.setAttribute('aria-pressed', i === index);
    panels[i].hidden = i !== index;
  });
  layers.forEach(layer => layer.classList.toggle('active', Number(layer.dataset.layer) === index));
}
steps.forEach((button,i) => {
  button.setAttribute('aria-controls', panels[i].id = 'explanation-' + i);
  button.addEventListener('click', () => selectStep(i));
  button.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && matchMedia('(hover:hover)').matches) selectStep(i);
  });
});
selectStep(0);
if (!reduced.matches && 'IntersectionObserver' in window) {
  const revealLayers = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio < .3) return;
    revealLayers.disconnect();
    if (reduced.matches) return;
    layers.forEach(layer => {
      layer.animate([{transform:'translateY(146px)'}, {transform:getComputedStyle(layer).transform}],
        {duration:950, easing:'cubic-bezier(.2,.7,.3,1)'});
    });
  }, {threshold:.3});
  revealLayers.observe(engine.querySelector('.apparatus'));
}

// Plot a family of closed curves. The active skill changes their frequency and phase.
const plot = document.querySelector('#plot');
const skills = [...document.querySelectorAll('.stack details')];
const paths = Array.from({length:48}, (_,i) => {
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('stroke',i < 8 ? '#ef5f08' : '#201c17');
  path.setAttribute('stroke-width',1.25);
  plot.append(path);
  return path;
});
const params = [[1,2,.9],[2,3,1.7],[3,2,2.2],[1,3,1.2]];
let current = params[0], frame;
function draw(values) {
  const [a,b,phase] = values;
  paths.forEach((path,i) => {
    const u = i / paths.length;
    const points = [];
    for (let j=0; j<=120; j++) {
      const t = j*Math.PI/60;
      const x = 195 + 126*Math.cos(a*t+u*phase) + 106*(u-.5);
      const y = 140 + 94*Math.sin(b*t+.72*u) - 68*(u-.5);
      points.push(x.toFixed(1)+','+y.toFixed(1));
    }
    path.setAttribute('d','M'+points.join('L'));
  });
}
function changeCurve(target) {
  cancelAnimationFrame(frame);
  if (reduced.matches) {
    current = target;
    draw(current);
    return;
  }
  const start = performance.now(), previous = current;
  function tick(now) {
    const p = Math.min(1,Math.max(0,(now-start)/670));
    current = previous.map((v,i) => v+(target[i]-v)*p*p*(3-2*p));
    draw(current);
    if (p < 1) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
draw(current);
skills.forEach((item,i) => item.addEventListener('toggle',() => {
  if (!item.open) return;
  skills.forEach(other => { if (other !== item) other.open = false; });
  changeCurve(params[i]);
}));

const markers = [...document.querySelectorAll('.rail a')];
const sections = markers.map(link => document.querySelector(link.hash));
let scheduled = false;
function updateRail(){
  scheduled = false;
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  let active = 0;
  sections.forEach((section,i) => {
    if (section.getBoundingClientRect().top <= innerHeight*.43) active = i;
  });
  if (bottom) active = markers.length-1;
  markers.forEach((link,i) => {
    if (i === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function queueRail(){
  if (!scheduled) requestAnimationFrame(updateRail);
  scheduled = true;
}
addEventListener('scroll',queueRail,{passive:true});
addEventListener('resize',queueRail);
updateRail();
