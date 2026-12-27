function initExamples(root) {
  // Small illustrative inputs, separate from the actual Oroquill app and its data.
  const start = root.querySelector('#start');
  const lanes = root.querySelector('.lanes');
  function layout() {
    const minutes = Number(start.value);
    const time = String(9 + Math.floor(minutes/60)).padStart(2,'0') + ':' + String(minutes%60).padStart(2,'0');
    root.querySelector('#hour').value = time;
    start.setAttribute('aria-valuetext', time);
    lanes.style.setProperty('--start', minutes/180*100+'%');
    lanes.classList.toggle('single',minutes >= 60);
    root.querySelector('#overlap').textContent = minutes < 60
      ? (60-minutes)+' minutes of overlap. Both classes need their own column.'
      : 'No overlap. Each class can use the full width.';
  }
  start.oninput = layout;
  layout();

  const offset = root.querySelector('#offset');
  function compareDates() {
    const utc = new Date(Date.UTC(2026,8,24) - Number(offset.value)*60000);
    root.querySelector('#converted').textContent = utc.getUTCDate()+' Sep · '+utc.toISOString().slice(11,16);
    root.querySelector('#outcome').textContent = utc.getUTCDate() === 24
      ? 'The two dates match at this offset.' : 'The UTC date falls one day earlier.';
  }
  offset.onchange = compareDates;
  compareDates();
}
if (document.body.matches(".case")) initExamples(document.body);
