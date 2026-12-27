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

// The pitch radii are proportional to the tooth counts.
const gears = document.querySelector('#gears');
function gear(x,y,count,fill) {
  const r = count * 3;
  const points = [];
  for (let i=0;i<count;i++) {
    for (const [fraction,offset] of [[0,-5],[.14,-5],[.24,5],[.54,5],[.64,-5]]) {
      const angle = (i+fraction)*2*Math.PI/count;
      points.push([(r+offset)*Math.cos(angle),(r+offset)*Math.sin(angle)].join(','));
    }
  }
  const holes = Array.from({length:6},(_,j)=>`<circle transform="rotate(${j*60})" cx="${.6*r}" r="${r*.16}" fill="#171511" stroke="#fff5" stroke-width="2"/>`).join('');
  return `<g transform="translate(${x} ${y})"><g class="rotor">
    <polygon points="${points.join(' ')}" fill="${fill}" stroke="#211e19" stroke-width="2"/>
    <circle r="${r-10}" stroke="#fff8" fill="none"/>${holes}
    <circle r="${.31*r}" fill="url(#brushed)" stroke="#141312" stroke-width="3"/>
    <circle r="${.14*r}" fill="#211f19"/><path d="M-5 0H5" stroke="#e5dccf" stroke-width="2"/>
    <path d="M0 ${11-r}v8" stroke="#fff" stroke-width="3"/></g></g>`;
}
gears.innerHTML = `<defs><linearGradient id="brushed" x2="1" y2=".4"><stop stop-color="#8f877a"/><stop offset=".45" stop-color="#fffdf4"/><stop offset="1" stop-color="#716c65"/></linearGradient>
<pattern id="ticks" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#41372d88"/></pattern></defs>
<rect width="320" height="224" fill="url(#ticks)"/>
<path d="M5 137H315 M99 0V224 M233 0V224 M0 68H320" stroke="#36291c66" stroke-dasharray="6 4"/>
${gear(99,137,26,'#393733')}${gear(233,68,24,'#ff711b')}`;
const wheels = gears.querySelectorAll('.rotor');
const plot = document.querySelector('#plot');
const skills = [...document.querySelectorAll('.stack details')];
const diagrams = [
  // Inputs, local calendar allocation and outputs.
  '<path d="M62 78H197V124M338 78H197M197 162V198"/>',
  '<path d="M200 77V111H64V135M200 111H336V135M200 111V135M64 174V208H336V174M200 174V208"/>',
  '<path d="M200 77V112H98V144M200 112H302V144M98 181V212H302V181"/>',
  '<path d="M40 152H360M94 152C147 152 115 75 170 75H239C289 75 259 152 315 152"/>' +
  [40,94,170,239,315,360].map((x,i)=>`<circle cx="${x}" cy="${[2,3].includes(i)?75:152}" r="10" fill="${i===4?'#ff7626':'#201f1b'}"/>`).join('')
];
const nodes = [
 [[62,59,'Subjects'],[338,59,'Days'],[197,143,'Schedule',1],[197,217,'Sessions']],
 [[200,58,'TodayPage',1],[64,154,'Tasks'],[200,154,'Timeline'],[336,154,'Events']],
 [[200,58,'Profile',1],[98,163,'Records'],[302,163,'Files']],
 []
];
const legends = ['Revision planner','React view','Browser storage','Git branches · example'];
function diagram(i) {
  const boxes = nodes[i].map(([x,y,label,accent])=>`<g transform="translate(${x} ${y})">
    <rect x="-51" y="-19" width="102" height="38" rx="4" fill="${accent?'#ff7626':'#393732'}" stroke="#ffffff40"/>
    <text y="5" fill="${accent?'#171512':'#fff'}">${label}</text></g>`).join('');
  plot.innerHTML = `<g stroke="#ff8239" stroke-width="3">${diagrams[i]}</g>
   <g text-anchor="middle">${boxes}<text x="200" y="263" fill="#eee7da">${legends[i]}</text></g>`;
  if (!reduced.matches) plot.firstChild.animate([{strokeDasharray:'0 800'},{strokeDasharray:'800 0'}],{duration:740,easing:'ease-out'});
}
const plotHome = plot.parentElement;
const narrow = matchMedia('(max-width:760px)');
function positionPlot() {
  const active = skills.find(item=>item.open) || skills[0];
  if (narrow.matches) active.querySelector('summary').after(plot);
  else plotHome.append(plot);
}
narrow.addEventListener('change',positionPlot);
positionPlot();
diagram(0);
skills.forEach((item,i)=>item.addEventListener('toggle',()=>{
  if (!item.open) return;
  skills.forEach(other=>{if (other!==item) other.open=false;});
  positionPlot();
  diagram(i);
  if (narrow.matches && item.getBoundingClientRect().top < 0) {
    item.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }
}));

const hero = document.querySelector('.hero');
const center = document.querySelector('.center');
const story = document.querySelector('.story');
const product = story.querySelector('figure');
const gauges = document.querySelectorAll('.scale i');
const clamp = x=>Math.min(1,Math.max(0,x));
function motion() {
  const h = hero.offsetHeight;
  const p = reduced.matches ? 0 : clamp(scrollY/(h*.76));
  const progress = reduced.matches ? 1 : clamp((innerHeight-story.getBoundingClientRect().top)/(innerHeight*.58));
  const angle = reduced.matches ? 0 : 95*clamp((innerHeight-gears.getBoundingClientRect().top)/(innerHeight+gears.clientHeight));
  const ending = reduced.matches ? 1 : clamp((innerHeight-sections.at(-1).getBoundingClientRect().top)/innerHeight);
  hero.style.setProperty('--shade',.86*p*p);
  center.style.transform = p ? `perspective(1100px) rotateX(${-13*p}deg) scale(${1-.085*p})` : '';
  gauges[0].style.left = (5+90*p)+'%';
  gauges[1].style.left = (5+90*ending)+'%';
  product.style.transform = progress===1 ? '' : `scale(${.89+.11*progress})`;
  wheels[0].style.transform = `rotate(${angle}deg)`;
  wheels[1].style.transform = `rotate(${-angle*26/24-1}deg)`;
}
reduced.addEventListener('change',queueRail);


const markers = [...document.querySelectorAll('.rail a')];
const sections = markers.map(link => document.querySelector(link.hash));
let scheduled = false;
function updateRail(){
  scheduled = false;
  motion();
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
