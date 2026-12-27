const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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

// Stationary lower half covers the next glyph until the incoming flap lands.
async function flip(tile, next, duration) {
  const face = tile.firstElementChild;
  const bottom = face.cloneNode(true);
  bottom.classList.add('lower');
  const out = face.cloneNode(true);
  out.classList.add('upper', 'flap');
  face.firstElementChild.textContent = next;
  const incoming = face.cloneNode(true);
  incoming.classList.add('lower', 'flap');
  tile.append(bottom, out, incoming);
  const half = duration / 2;
  const lift = out.animate([
    {transform:'rotateX(0deg)', filter:'brightness(1)'},
    {transform:'rotateX(-90deg)', filter:'brightness(.54)'}
  ], {duration:half, easing:'ease-in', fill:'forwards'});
  const land = incoming.animate([
    {transform:'rotateX(90deg)', filter:'brightness(.6)'},
    {transform:'rotateX(0deg)', filter:'brightness(1)', offset:.82},
    {transform:'rotateX(6deg)', offset:.91},
    {transform:'rotateX(0deg)', filter:'brightness(1)'}
  ], {delay:half, duration:half, easing:'ease-out', fill:'both'});
  try {
    await Promise.all([lift.finished,land.finished]);
    clickSound();
  } finally {
    bottom.remove();
    out.remove();
    incoming.remove();
  }
}

const busy = new WeakSet();
async function turn(tile, entrance = false) {
  if (busy.has(tile) || reduced.matches || document.hidden) return;
  busy.add(tile);
  const letter = tile.firstElementChild.firstElementChild;
  const target = letter.textContent;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.';
  const index = chars.indexOf(target);
  const at = offset => chars[(index + chars.length + offset) % chars.length];
  try {
    if (entrance) letter.textContent = at(-3);
    for (const glyph of entrance ? [at(-2),at(-1),target] : [at(1),target]) {
      if (reduced.matches || document.hidden) break;
      await flip(tile, glyph, entrance ? 174 : 215);
    }
  } finally {
    letter.textContent = target;
    busy.delete(tile);
  }
}

if ('IntersectionObserver' in window && Element.prototype.animate) {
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
          {opacity:0,transform:picture?'translateY(26px) scale(.975)':'translateY(16px)'},
          {opacity:1,transform:'none'}
        ],{duration:picture?780:540,easing:'cubic-bezier(.21,.75,.26,1)'});
      }
    }
  },{threshold:.08});
  document.querySelectorAll('.hero h1,.hello,.legend,.info,figure,.row > *, .reach > div:first-child')
    .forEach(el => observer.observe(el));
  document.querySelectorAll('.tile').forEach(tile => {
    tile.addEventListener('pointerenter',e => { if(e.pointerType==='mouse') turn(tile); });
    tile.addEventListener('pointerdown',() => turn(tile));
  });
  reduced.addEventListener('change',() => {
    if (reduced.matches) document.getAnimations().forEach(a => a.finish());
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
  tabs.forEach((tab,i) => tab.onclick = () => show(i));
  gallery.querySelector('button:last-child').onclick = () => gallery.close();
  gallery.onclick = e => {if(e.target===gallery) gallery.close();};
}
const demo = document.querySelector('#demo');
if (demo && demo.canPlayType('video/mp4')) {
  const control = document.querySelector('#play');
  let pausedByUser = reduced.matches || !!navigator.connection?.saveData;
  let visible = !('IntersectionObserver' in window);
  demo.muted = true;
  control.hidden = false;

  function updatePlayback() {
    if (pausedByUser || !visible || document.hidden || gallery.open) {
      demo.pause();
      return;
    }
    if (!demo.src) demo.src = demo.dataset.src;
    demo.play().catch(updateLabel);
  }
  function updateLabel() {
    control.classList.toggle('running', !demo.paused);
    control.textContent = demo.paused ? 'Play demo' : 'Pause demo';
  }
  demo.onplay = demo.onpause = updateLabel;
  demo.onerror = () => {
    control.hidden = true;
    const image = new Image();
    image.src = demo.poster;
    image.alt = 'Oroquill Today with sample data';
    demo.replaceWith(image);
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
      updatePlayback();
    }, {threshold:[0,.35]}).observe(demo);
  } else updatePlayback();
}
const c=document.createElement('canvas')
c.width=c.height=256
const ctx=c.getContext('2d'),grain=ctx.createImageData(256,256)
let seed=137
for(let i=0;i<grain.data.length;i+=4){
 seed=(seed*16807)%2147483647
 const value=seed%256
 grain.data.set([value,value,value,255],i)
}
ctx.putImageData(grain,0,0)
document.body.style.setProperty('--grain','url('+c.toDataURL()+')')
