/** A short silent WebM at 30 fps. Each frame is the VP8 bitstream of a browser WebP.
 * Every frame is independently decodable for stepping through the hinge and threshold. */
function integer(value: number): Buffer {
  let x = value;
  const bytes: number[] = [];
  do { bytes.unshift(x & 255); x = Math.floor(x / 256); } while (x > 0);
  return Buffer.from(bytes);
}

function element(id: string, payload: Buffer | number | string): Buffer {
  const data = typeof payload === 'number' ? integer(payload) : Buffer.from(payload);
  let width = 1;
  while (data.length >= 128 ** width - 1) width++;
  return Buffer.concat([Buffer.from(id, 'hex'), integer(128 ** width + data.length), data]);
}

export function videoFrame(data: string): Buffer {
  const bytes = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
  for (let i = 12; i + 8 < bytes.length;) {
    const size = bytes.readUInt32LE(i + 4);
    if (bytes.toString('ascii', i, i + 4) === 'VP8 ') return bytes.subarray(i + 8, i + 8 + size);
    i += 8 + size + size % 2;
  }
  throw new Error('Chrome did not encode the canvas as lossy WebP');
}

export function webm(frames: readonly Buffer[], width: number, height: number, fps: number): Buffer {
  const header = element('1a45dfa3', Buffer.concat([
    element('4286', 1), element('42f7', 1), element('42f2', 4), element('42f3', 8),
    element('4282', 'webm'), element('4287', 2), element('4285', 2),
  ]));
  const duration = Buffer.alloc(8);
  duration.writeDoubleBE(frames.length * 1000 / fps);
  const info = element('1549a966', Buffer.concat([
    element('2ad7b1', 1_000_000), element('4489', duration), element('4d80', 'met'), element('5741', 'met'),
  ]));
  const image = element('e0', Buffer.concat([element('b0', width), element('ba', height)]));
  const track = element('1654ae6b', element('ae', Buffer.concat([
    element('d7', 1), element('73c5', 1), element('83', 1), element('86', 'V_VP8'),
    element('23e383', Math.round(1e9 / fps)), image,
  ])));
  const segments = [info, track];
  const cues: Buffer[] = [];
  let offset = info.length + track.length;
  for (let i = 0; i < frames.length; i += fps) {
    const ms = Math.round(i * 1000 / fps);
    const blocks = frames.slice(i, i + fps).map((frame, k) => {
      const block = Buffer.from([0x81, 0, 0, 0x80]);
      block.writeInt16BE(Math.round(1000 * k / fps), 1);
      return element('a3', Buffer.concat([block, frame]));
    });
    const cluster = element('1f43b675', Buffer.concat([element('e7', ms), ...blocks]));
    const pos = element('b7', Buffer.concat([element('f7', 1), element('f1', offset)]));
    cues.push(element('bb', Buffer.concat([element('b3', ms), pos])));
    segments.push(cluster);
    offset += cluster.length;
  }
  segments.push(element('1c53bb6b', Buffer.concat(cues)));
  return Buffer.concat([header, element('18538067', Buffer.concat(segments))]);
}

/** Local playback needs no server. The step buttons land inside each video frame rather than
 * on the rounded millisecond boundary between two neighbouring VP8 blocks. */
export function player(fps: number, hasBaseline: boolean, film: 'visit' | 'sculpture' | 'fountains'): string {
  const seconds = film === 'visit' ? 14 : 12;
  const pool = film === 'fountains';
  const sculpture = film === 'sculpture';
  const title = pool ? 'The two fountains in Engelhard Court' : sculpture ? 'Ruth and the Wounded Amazon' : 'Fifth Avenue to the Great Hall';
  const markers = pool
    ? '<button data-at="0">Frog Fountain</button><button data-at="2.5">Water</button><button data-at="6.5">Boy and Duck</button><button data-at="11.6">The pair</button>'
    : sculpture
    ? '<button data-at="1.4">Approach</button><button data-at="3.1">The sheaf</button><button data-at="6">Gallery 153</button><button data-at="9.6">The raised hand</button>'
    : '<button data-at="4.7">At the doors</button><button data-at="5.45">Mid-swing</button><button data-at="6.6">Just inside</button><button data-at="9">Eyes settled</button><button data-at="13.5">Under the dome</button>';
  const description = pool
    ? 'Follow the water from the three frogs into the pool. Step to the right to see the duck and the three smaller birds, then back away to see the pair.'
    : sculpture
    ? 'Walk toward Ruth in the Charles Engelhard Court. Follow the wheat up to her face and step around the pedestal. The gallery picker takes you to the Wounded Amazon at six seconds. Follow the folds up to the hand resting on her hair.'
    : 'Walk up the last of the front steps and stop at the doors. Press E at 5.10 s and walk in: the hall is dim until the eye settles to it, two seconds later. Stop under the central dome and look round to the north end.';
  const links = pool
    ? '<a href="frogs.png">Pool</a><a href="duck.png">Duck</a><a href="splash.png">Splash</a><a href="side.png">Side study</a><a href="run.json">Inputs and timings</a><a href="walk-60.json">Camera and water</a>'
    : sculpture
    ? '<a href="ruth.png">Ruth</a><a href="amazon.png">Amazon</a><a href="detail.png">Drapery</a><a href="side.png">Side study</a><a href="run.json">Inputs and timings</a><a href="walk-60.json">Camera and detail</a>'
    : '<a href="still-front.png">Front</a><a href="still-landing.png">Landing</a><a href="still-hall-north.png">Hall, north</a><a href="still-doors-shut.png">Doors shut</a><a href="still-doors-open.png">Doors open</a><a href="still-kept-balcony.png">From the balcony</a><a href="visit.json">Checks, inputs and timings</a><a href="run-film.json">Camera, exposure and doors</a>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box} body{margin:0;background:#171818;color:#faf5e9;font:15px/1.5 system-ui,sans-serif}
main{width:min(1600px,95vw);margin:0 auto 5vh}header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:.6rem 1rem}
header{justify-content:space-between;margin:1.2rem 0}h1{margin:0;font:clamp(1.6rem,3vw,2.6rem)/1.1 Georgia,serif}small{letter-spacing:.13em;text-transform:uppercase;color:#d7c2a0}
video{display:block;width:100%;max-height:76vh;aspect-ratio:16/9;object-fit:contain;background:#111}video[hidden]{display:none}
nav{margin:1rem 0 .8rem;gap:.5rem}a{color:#f3d1a3;text-decoration-thickness:1px;text-underline-offset:.25em}
button{font:inherit;border:1px solid #5d5b55;border-radius:.3rem;color:inherit;background:#282928;padding:.4em .82em;cursor:pointer}
button[aria-pressed=true]{background:#b32639;border-color:#df6471}button:hover{border-color:#fff}button:focus-visible{outline:3px solid #efc38c}
output{font-variant-numeric:tabular-nums;margin-left:auto}p{color:#c6c2b9;margin:.8rem 0}footer{margin-top:1.3rem}
</style></head><body><main>
<header><h1>${title}</h1><small>${String(seconds)} seconds · 1600 × 900 · ${String(fps)} fps</small></header>
<video src="${film}.webm" poster="${film === 'visit' ? 'walk-00.0s.png' : 'frame-000.png'}" controls muted playsinline preload="auto" aria-label="Revised ${film}"></video>
${hasBaseline ? '<video src="before/${film}.webm" poster="before/frame-000.png" controls muted playsinline hidden preload="auto" aria-label="Earlier ${film}"></video>' : ''}
<nav aria-label="Review the walk">
${hasBaseline ? '<button data-take="0" aria-pressed="true">Current</button><button data-take="1" aria-pressed="false">Before</button>' : ''}
<button id="reset">Restart</button><button id="prev">−1 frame</button><button id="next">+1 frame</button>
${markers}
<output>0.00 s</output></nav>
<p>${description}</p>
<footer>${links}</footer>
</main><script>
const films=[...document.querySelectorAll('video')],fps=${String(fps)};
let film=films[0];
const number=()=>Math.min(${String(seconds)}*fps-1,Math.floor((film.currentTime+.0005)*fps));
function update(){document.querySelector('output').textContent=film.currentTime.toFixed(2)+' s   ·   '+(number()+1)+' / '+(${String(seconds)}*fps)}
function seek(t){film.pause();film.currentTime=Math.max(0,Math.min(${String(seconds)}-.5/fps,t));update()}
function step(n){seek((number()+n+.5)/fps)}
for(const v of films){v.addEventListener('timeupdate',update);v.addEventListener('seeked',update)}
for(const b of document.querySelectorAll('[data-at]'))b.onclick=()=>seek(+b.dataset.at);
for(const b of document.querySelectorAll('[data-take]'))b.onclick=()=>{
  const t=film.currentTime,playing=!film.paused;
  film.pause();film.hidden=true;film=films[+b.dataset.take];film.hidden=false;seek(t);
  for(const el of document.querySelectorAll('[data-take]'))el.setAttribute('aria-pressed',String(el===b));
  if(playing)film.play()
};
document.querySelector('#reset').onclick=()=>seek(0);
document.querySelector('#prev').onclick=()=>step(-1);
document.querySelector('#next').onclick=()=>step(1);
document.addEventListener('keydown',e=>{if(e.key===','||e.key==='.'){e.preventDefault();step(e.key==='.'?1:-1)}});
</script></body></html>`;
}
