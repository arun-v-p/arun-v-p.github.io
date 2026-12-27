// One diagram, three explanations. Hover, keyboard and touch select the same layers.
const engine = document.querySelector('.engine');
const steps = [...engine.querySelectorAll('.steps button')];
const panels = engine.querySelectorAll('.mechanism p');
const layers = engine.querySelectorAll('.layer');
function selectStep(index) {
  if (engine.dataset.step === String(index)) return;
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
  button.addEventListener('keydown', e => {
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? steps.length-1 :
      (i+steps.length+(e.key === 'ArrowRight'?1:-1))%steps.length;
    steps[next].focus();
    selectStep(next);
  });
  button.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && matchMedia('(hover:hover)').matches) selectStep(i);
  });
});
selectStep(0);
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
function diagram(i, animate) {
  const boxes = nodes[i].map(([x,y,label,accent])=>`<g transform="translate(${x} ${y})">
    <rect x="-55" y="-20" width="110" height="45" rx="6" fill="#090908"/>
    <rect x="-55" y="-22" width="110" height="42" rx="6" fill="url(#${accent?'copper':'key'})" stroke="#eee5d966"/>
    <text y="5" fill="${accent?'#181511':'#fffaf1'}">${label}</text></g>`).join('');
  plot.innerHTML = `<defs>
    <linearGradient id="key" x2=".2" y2="1"><stop stop-color="#59554c"/><stop offset="1" stop-color="#272624"/></linearGradient>
    <linearGradient id="copper" x2=".2" y2="1"><stop stop-color="#ffac56"/><stop offset="1" stop-color="#ff690b"/></linearGradient>
    <pattern id="boardGrid" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#eee6d232"/></pattern>
    <g id="screw"><circle r="5" fill="#0d0d0c" stroke="#878276"/><path d="M-2 2L2 -2" stroke="#878276"/></g></defs>
    <rect width="400" height="280" fill="url(#boardGrid)"/>
    <use href="#screw" x="13" y="13"/><use href="#screw" x="387" y="13"/>
    <use href="#screw" x="13" y="267"/><use href="#screw" x="387" y="267"/>
    <g class="traces" stroke="#ff913e" stroke-width="3" stroke-linejoin="round">${diagrams[i]}</g>
    <g text-anchor="middle">${boxes}<text class="legend-text" x="200" y="266" fill="#eee7da">${legends[i]}</text></g>`;
  if (animate && !reduced.matches) {
    const trace = plot.querySelector('.traces path');
    trace.setAttribute('pathLength','1');
    trace.animate([{strokeDashoffset:'1',strokeDasharray:'1 1'},
      {strokeDashoffset:'0',strokeDasharray:'1 1'}], {duration:320,easing:'ease-out'});
    plot.querySelectorAll('g[text-anchor] > g, .traces circle').forEach((part, order) => {
      part.animate([{translate:'0 -7px',opacity:0},{translate:'0 1px',opacity:1,offset:.76},
        {translate:'0 0',opacity:1}], {duration:215,delay:order*35,fill:'backwards',easing:'ease-out'});
    });
  }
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
let plotted = -1;
function renderSelection() {
  const selected = skills.findIndex(item=>item.open);
  if (selected >= 0 && plotted !== selected) {
    diagram(selected, plotted >= 0);
    plotted = selected;
  }
}
const prepareDiagram = new IntersectionObserver(([entry])=>{
  if (!entry.isIntersecting) return;
  prepareDiagram.disconnect();
  renderSelection();
},{rootMargin:'480px'});
prepareDiagram.observe(document.querySelector('#skills'));
skills.forEach(item=>item.addEventListener('toggle',()=>{
  if (!item.open || (plotted < 0 && item === skills[0])) return;
  skills.forEach(other=>{if (other!==item) other.open=false;});
  positionPlot();
  renderSelection();
  if (narrow.matches && item.getBoundingClientRect().top < 0) {
    item.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }
}));

// Only refresh geometry after layout changes. Scroll updates just select a section.
const markers = [...document.querySelectorAll('.rail a')];
const sections = markers.map(link => document.querySelector(link.hash));
let offsets = [], bottom = 0, scheduled = false, active = -1;
function measure() {
  offsets = sections.map(el => scrollY + el.getBoundingClientRect().top - innerHeight*.43);
  bottom = document.documentElement.scrollHeight - innerHeight - 2;
  queueRail();
}
function updateRail(){
  scheduled = false;
  const y = scrollY;
  let next = 0;
  offsets.forEach((offset,i) => { if (y >= offset) next = i; });
  if (y >= bottom) next = markers.length-1;
  if (next === active) return;
  markers[active]?.removeAttribute('aria-current');
  markers[next].setAttribute('aria-current','location');
  active = next;
}
function queueRail(){
  if (!scheduled) requestAnimationFrame(updateRail);
  scheduled = true;
}
const resizeSections = new ResizeObserver(measure);
const showRail = matchMedia('(min-width:1050px)');
function syncRail() {
  if (showRail.matches) {
    sections.forEach(el=>resizeSections.observe(el));
    addEventListener('scroll',queueRail,{passive:true});
    addEventListener('resize',measure);
  } else {
    resizeSections.disconnect();
    removeEventListener('scroll',queueRail);
    removeEventListener('resize',measure);
  }
}
showRail.addEventListener('change',syncRail);
syncRail();

// Prepare only the local case study. Ordinary links still work on a cold click,
// in a new tab, on slow connections and when the browser lacks view transitions.
function prepareCaseStudy(link) {
  const connection = navigator.connection;
  if (reduced.matches || !document.startViewTransition || !CSS.supports('selector(:active-view-transition)') ||
      !location.protocol.startsWith('http') || connection?.saveData ||
      /2g/.test(connection?.effectiveType)) return;

  const url = new URL(link.href);
  let timer, pending = false;
  async function prepare() {
    if (pending || document.hidden || reduced.matches) return;
    pending = true;
    try {
      // Fetch both small files in parallel. The linked document stays the source of truth.
      const examples = document.createElement('script');
      examples.src = 'assets/examples.js?v=13';
      examples.fetchPriority = 'low';
      const [response] = await Promise.all([
        fetch(url, {priority:'low',mode:'same-origin'}),
        new Promise((resolve,reject) => {
          examples.onload = resolve;
          examples.onerror = reject;
          document.head.append(examples);
        })
      ]);
      if (!response.ok || response.redirected) return;
      const page = new DOMParser().parseFromString(await response.text(),'text/html');
      if (!page.body.matches('.case') || !page.querySelector('#lanes') ||
          !page.querySelector('script[src="assets/examples.js?v=13"]')) return;
      page.querySelectorAll('script').forEach(node => node.remove());
      initExamples(page.body);
      connectCaseStudy(link, url, page);
      observer.disconnect();
    } catch {
      // A failed warm-up must never prevent ordinary navigation.
      pending = false;
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    clearTimeout(timer);
    if (entry.intersectionRatio >= .25) timer = setTimeout(prepare, 250);
  }, {threshold:.25});
  observer.observe(link);
  link.addEventListener('pointerenter', prepare);
  link.addEventListener('focus', prepare);
}

function connectCaseStudy(link, url, page) {
  const home = document.body;
  const study = page.body;
  const metadata = 'title,link[rel="canonical"],meta[name="description"],meta[property^="og:"]';
  const homeMeta = [...document.head.querySelectorAll(metadata)];
  const studyMeta = [...page.head.querySelectorAll(metadata)];
  let transition;
  let firstVisit = true;

  function showCase(entering) {
    document.body = entering ? study : home;
    if (entering && firstVisit) {
      observeSections?.(study);
      firstVisit = false;
    }
    (entering ? homeMeta : studyMeta).forEach(node => node.remove());
    document.head.append(...(entering ? studyMeta : homeMeta));
  }
  function navigate(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reduced.matches) return;
    const entering = event.currentTarget === link;
    const destination = event.currentTarget.href;
    if (transition) {
      transition.skipTransition();
      return;
    }
    event.preventDefault();
    transition = document.startViewTransition(() => {
      history.pushState(null, '', destination);
      showCase(entering);
      if (entering) {
        scrollTo({top:0,behavior:'instant'});
        const title = study.querySelector('h1');
        title.tabIndex = -1;
        title.focus({preventScroll:true});
      } else {
        home.querySelector('#work').scrollIntoView({behavior:'instant'});
        link.focus({preventScroll:true});
      }
    });
    transition.updateCallbackDone.catch(() => location.assign(destination));
    transition.finished.then(clear,clear);
    function clear() { transition = null; }
  }
  link.addEventListener('click',navigate);
  study.querySelector('header a[href="index.html#work"]').addEventListener('click',navigate);
  addEventListener('popstate', () => {
    transition?.skipTransition();
    const entering = location.pathname === url.pathname;
    if (entering !== (document.body === study)) showCase(entering);
  });
}
prepareCaseStudy(document.querySelector('.project-intro .action'));
