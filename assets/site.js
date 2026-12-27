const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Only carry the title between pages when it is actually in view.
addEventListener('pageswap', event => {
  const transition = event.viewTransition;
  if (!transition) return;
  const target = event.activation?.entry.url;
  const title = document.querySelector('.case header h1, .project-intro h3');
  const rect = title?.getBoundingClientRect();
  if (!rect || rect.bottom <= 0 || rect.top >= innerHeight ||
      (target && new URL(target).hash && new URL(target).hash !== '#work')) {
    transition.skipTransition();
  }
});
const sound = document.querySelector('.sound');
let audio, noise, enabled = false;

// Short noise bursts for the latch, created only after explicit opt-in.
function clickSound() {
  if (!enabled || document.hidden) return;
  const src = audio.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.95 + Math.random() * 0.1;
  src.connect(audio.destination);
  src.start();
}
if (sound && window.AudioContext) {
  sound.hidden = false;
  sound.onclick = () => {
    if (!audio) {
      audio = new AudioContext();
      noise = audio.createBuffer(1, Math.floor(audio.sampleRate * .035), audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / audio.sampleRate;
        samples[i] = (Math.random() - .5) * .27 * (Math.exp(-320*t) + .48*Math.exp(-450*Math.abs(t-.014)));
      }
    }
    audio.resume();
    enabled = !enabled;
    sound.setAttribute('aria-pressed', enabled);
    sound.textContent = enabled ? 'Sound on' : 'Sound off';
    clickSound();
  };
}

function setGlyph(face, glyph) {
  face.firstElementChild.textContent = glyph;
  face.classList.toggle('blank', glyph === ' ');
  face.classList.toggle('accent', glyph === '.');
}

// Stationary lower half covers the next glyph until the incoming flap lands.
const activeFlips = new WeakMap();
async function flip(tile, next, duration) {
  const face = tile.firstElementChild;
  const bottom = face.cloneNode(true);
  bottom.classList.add('lower');
  const out = face.cloneNode(true);
  out.classList.add('upper', 'flap');
  setGlyph(face, next);
  const incoming = face.cloneNode(true);
  incoming.classList.add('lower', 'flap');
  tile.append(bottom, out, incoming);
  const half = duration / 2;
  const lift = out.animate([
    {transform:'rotateX(0deg)'},
    {transform:'rotateX(-90deg)'}
  ], {duration:half, easing:'ease-in', fill:'forwards'});
  const land = incoming.animate([
    {transform:'rotateX(90deg)'},
    {transform:'rotateX(0deg)', offset:.82},
    {transform:'rotateX(6deg)', offset:.91},
    {transform:'rotateX(0deg)'}
  ], {delay:half, duration:half, easing:'ease-out', fill:'both'});
  // Keep direct handles so settling a flip never has to query computed animations.
  const settle = () => {
    lift.finish();
    land.finish();
    bottom.remove();
    out.remove();
    incoming.remove();
  };
  activeFlips.set(tile, settle);
  try {
    await Promise.all([lift.finished,land.finished]);
    if (incoming.isConnected && !reduced.matches) clickSound();
  } finally {
    if (activeFlips.get(tile) === settle) activeFlips.delete(tile);
    bottom.remove();
    out.remove();
    incoming.remove();
  }
}

// The name remains the accessible heading, regardless of the visual state.
const board = document.querySelector('#nameboard');
const cycle = document.querySelector('.cycle');
const states = ['ARUN V P', ' I BUILD', 'WEB APPS'];
let cycling = false;
let changing = false;
let sequence = 0;
const busy = new WeakSet();
async function turn(tile, entrance = false) {
  if (busy.has(tile) || reduced.matches || document.hidden) return;
  const hero = tile.parentElement === board;
  if (hero && (!cycling || changing)) return;
  const run = sequence;
  const letter = tile.firstElementChild.firstElementChild;
  const target = letter.textContent;
  if (target === ' ') return;
  busy.add(tile);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.';
  const index = chars.indexOf(target);
  const at = offset => chars[(index + chars.length + offset) % chars.length];
  try {
    if (entrance) letter.textContent = at(-3);
    for (const glyph of entrance ? [at(-2),at(-1),target] : [at(1),target]) {
      if (reduced.matches || document.hidden || (hero && run !== sequence)) break;
      await flip(tile, glyph, entrance ? 174 : 215);
    }
  } finally {
    if (!hero || run === sequence) setGlyph(tile.firstElementChild, target);
    busy.delete(tile);
  }
}

let observeSections;
if ('IntersectionObserver' in window && Element.prototype.animate) {
  if (board) {
    const tiles = [...board.children];
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    let visible = false;
    let paused = false;
    let timer;
    const compact = matchMedia('(max-width:760px)');
    let opening = !location.hash;
    let arrival;
    function seatBoard() {
      // Move the already composited board as one piece on small screens.
      // Individual translate leaves the scroll timeline's transform intact.
      arrival = board.parentElement.animate([
        {translate:'0 -12px'}, {translate:'0 1px',offset:.72}, {translate:'0 0'}
      ],{duration:355,easing:'cubic-bezier(.2,.68,.28,1)'});
      arrival.onfinish = finishOpening;
      holdName();
    }
    function showName() {
      changing = false;
      tiles.forEach((tile,i) => {
        activeFlips.get(tile)?.();
        const face = tile.firstElementChild;
        if (face.textContent !== states[0][i]) setGlyph(face, states[0][i]);
      });
    }
    function holdName() {
      const run = sequence;
      timer = setTimeout(() => display(1, run), 10200);
    }
    function finishOpening() {
      if (!opening) return;
      opening = false;
      removeEventListener('scroll', finishOpening);
      if (arrival) {
        arrival.cancel();
        arrival = null;
        return;
      }
      if (!cycling || !changing) return;
      sequence++; // Invalidate the staggered callbacks before removing the active flaps.
      showName();
      holdName();
    }
    if (opening) addEventListener('scroll', finishOpening, {passive:true});

    async function display(index, run, entrance = false) {
      if (run !== sequence) return;
      changing = true;
      await Promise.all(tiles.map(async (tile, i) => {
        await wait(i * 78);
        while (run === sequence && busy.has(tile)) await wait(25);
        if (run !== sequence) return;
        const face = tile.firstElementChild;
        const next = states[index][i];
        if (entrance && next !== ' ') {
          const code = next.charCodeAt(0) - 65;
          setGlyph(face, String.fromCharCode(65 + (code + 24) % 26));
          await flip(tile, String.fromCharCode(65 + (code + 25) % 26), 160);
        }
        if (run === sequence && face.textContent !== next) {
          await flip(tile, next, entrance ? 185 : 255);
        }
      }));
      if (run !== sequence) return;
      changing = false;
      if (entrance) finishOpening();
      timer = setTimeout(() => display((index + 1) % states.length, run), index === 0 ? 10200 : 2150);
    }

    function syncBoard() {
      cycle.hidden = reduced.matches;
      const active = visible && !paused && !document.hidden && !reduced.matches;
      if (active === cycling) return;
      cycling = active;
      sequence++;
      clearTimeout(timer);
      if (active) {
        if (opening && compact.matches) seatBoard();
        else if (opening) display(0, sequence, true);
        else holdName();
      } else {
        finishOpening();
        showName();
      }
    }
    cycle.onclick = () => {
      paused = !paused;
      cycle.classList.toggle('stopped', paused);
      cycle.textContent = paused ? 'Play' : 'Pause';
      cycle.setAttribute('aria-label', paused ? 'Play display' : 'Pause display');
      syncBoard();
    };
    new IntersectionObserver(([entry]) => {
      // Check restored scroll position after the browser has laid out the page.
      if (opening && scrollY) finishOpening();
      visible = entry.intersectionRatio >= .4;
      syncBoard();
    }, {threshold:[0,.4]}).observe(board);
    document.addEventListener('visibilitychange', syncBoard);
    reduced.addEventListener('change', syncBoard);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      if (reduced.matches) continue;
      if (el.matches('.hello,h1')) {
        el.querySelectorAll('.tile').forEach((tile,i) => setTimeout(() => turn(tile,true),i*92));
      } else {
        const picture = el.matches('figure');
        el.animate([
          {opacity:.65,transform:'translateY(9px)'},
          {opacity:1,transform:'none'}
        ],{duration:picture?500:390,easing:'cubic-bezier(.21,.75,.26,1)'});
      }
    }
  },{threshold:.08});
  observeSections = root => {
    root.querySelectorAll('.hello,.case figure,.bio,.stack,.row > *, .reach h2')
      .forEach(el => observer.observe(el));
  };
  observeSections(document);
  document.querySelectorAll('.tile').forEach(tile => {
    tile.addEventListener('pointerenter',e => { if(e.pointerType==='mouse') turn(tile); });
    tile.addEventListener('pointerdown',() => turn(tile));
  });
  reduced.addEventListener('change',() => {
    if (reduced.matches) document.getAnimations().forEach(a => { if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish(); });
  });
}

const gallery = document.querySelector('dialog');
if (gallery?.showModal) {
  const tabs = gallery.querySelectorAll('button[aria-pressed]');
  function show(index) {
    const img = gallery.querySelector('img');
    const view = tabs[index].textContent;
    img.src = 'assets/oroquill-' + view.toLowerCase() + '.png';
    img.alt = 'Oroquill ' + view + ' with sample data';
    tabs.forEach((tab,i) => tab.setAttribute('aria-pressed',i===index));
  }
  document.querySelectorAll('.feature figure a').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.onclick = e => {
      if(e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      show(0);
      gallery.showModal();
    };
  });
  tabs.forEach((tab,i) => {
    tab.onclick = () => show(i);
    tab.onkeydown = event => {
      const next = {ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length,
                    Home:0, End:tabs.length-1}[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      tabs[next].focus();
      show(next);
    };
  });
  gallery.querySelector('button:last-child').onclick = () => gallery.close();
  gallery.onclick = e => {if(e.target===gallery) gallery.close();};
}
const demo = document.querySelector('#demo');
if (demo && demo.canPlayType('video/mp4')) {
  const control = document.querySelector('#play');
  let pausedByUser = reduced.matches || !!navigator.connection?.saveData;
  let visible = !('IntersectionObserver' in window);
  let pending;
  const portrait = matchMedia('(max-width:540px)');
  // Avoid starting a network request and decoder in the middle of a scroll.
  function schedulePlayback() {
    clearTimeout(pending);
    if (!visible || document.hidden || gallery.open || pausedByUser || demo.src) updatePlayback();
    else pending = setTimeout(updatePlayback, 150);
  }
  addEventListener('scroll', () => {
    if (visible && !demo.src && !pausedByUser) schedulePlayback();
  }, {passive:true});
  portrait.addEventListener('change', () => {
    demo.pause();
    demo.classList.remove('ready');
    demo.removeAttribute('src');
    demo.load();
    schedulePlayback();
  });
  demo.muted = true;
  control.hidden = false;

  function updatePlayback() {
    if (pausedByUser || !visible || document.hidden || gallery.open) {
      demo.pause();
      return;
    }
    if (!demo.src) demo.src = portrait.matches ? demo.dataset.phone : demo.dataset.src;
    demo.play().catch(updateLabel);
  }
  function updateLabel() {
    control.classList.toggle('running', !demo.paused);
    control.textContent = demo.paused ? 'Play demo' : 'Pause demo';
  }
  demo.onplay = demo.onpause = updateLabel;
  demo.onplaying = () => demo.classList.add('ready');
  demo.onerror = () => {
    control.hidden = true;
    demo.classList.remove('ready');
  };
  control.onclick = () => {
    pausedByUser = !demo.paused;
    updatePlayback();
  };
  reduced.addEventListener('change', () => {
    if (reduced.matches) pausedByUser = true;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  new MutationObserver(updatePlayback).observe(gallery, {attributeFilter:['open']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35;
      schedulePlayback();
    }, {threshold:[0,.35]}).observe(demo);
  } else updatePlayback();
}
