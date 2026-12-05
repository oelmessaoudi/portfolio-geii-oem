const { Cam, clamp, facing, fit, prism, proj, rings, unproj, solid, put, mk, pointer, register, spring, stepS, disposer } = HL;

const N = 5, GAP = 30, PW = 18, D0 = -11, D1 = 11, Z = 34, H = 12;
const X0 = -16, X1 = (N - 1) * GAP + PW + 16, Y0 = -46, Y1 = 46, MID = (X0 + X1) / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[X0, Y0, -6], [X1, Y1, -6], [X1, Y0, 0], [X0, Y1, 0], [X0, D0, Z + H], [X1, D0, Z + H]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, z0, z1, cls) => {
    const s = solid(g); const [o, i] = rings(x0, y0, x1, y1, r, 1.4);
    put(s, prism(P, front, o, i, z0, z1));
    if (cls) s.sil.classList.add(cls);
    return { s, o, i };
  };
  block(X0, Y0, X1, Y1, 9, -6, 0);
  const line = solid(g);
  const pods = [];
  for (let k = 0; k < N; k++) {
    const x = k * GAP;
    const s = solid(g), eye = solid(g);
    const [o, i] = rings(x, D0, x + PW, D1, 4, 1.4);
    const [eo, ei] = rings(x + 5, -4, x + PW - 5, 4, 3.5, 0.8);
    pods.push({ s, eye, o, i, eo, ei, cx: x + PW / 2, z: spring(Z, { k: 140, c: 20 }) });
  }
  const lx = spring(MID + 9, { k: 120, c: 20 });
  lx.x = lx.t = MID + 9;

  function draw() {
    const [o, i] = rings(lx.x - 5, Y0 + 4, lx.x + 5, Y1 - 4, 3, 1);
    put(line, prism(P, front, o, i, 0, 2));
    let best = 0;
    pods.forEach((p, k) => { if (Math.abs(p.cx - lx.x) < Math.abs(pods[best].cx - lx.x)) best = k; });
    pods.forEach((p, k) => {
      const z = p.z.x;
      put(p.s, prism(P, front, p.o, p.i, z, z + H));
      put(p.eye, prism(P, front, p.eo, p.ei, z + H, z + H + 3));
      p.s.sil.classList.toggle("hi", k === best);
      p.eye.sil.classList.toggle("hi", k === best);
    });
  }
  function aim() { pods.forEach((p) => { p.z.t = Z - 18 * clamp(1 - Math.abs(p.cx - lx.t) / reach, 0, 1); }); }
  function say(on) {
    if (!on) { read.textContent = "ligne au repos"; return; }
    const e = Math.round(((lx.t - MID) / ((N - 1) * GAP / 2)) * 100);
    read.textContent = "erreur " + (e > 0 ? "+" : "") + clamp(e, -100, 100) + " %";
  }
  aim(); pods.forEach((p) => { p.z.x = p.z.t; });
  const B = register(stage, (dt) => {
    let m = stepS(lx, dt);
    pods.forEach((p) => { if (stepS(p.z, dt)) m = true; });
    draw(); return m;
  });
  bag.add(B.unregister);
  const go = (x, on) => { lx.t = x; aim(); say(on); B.wake(); };
  bag.add(pointer(stage, {
    move: ([sx, sy]) => go(clamp(unproj(C, sx, sy, 0)[0], PW / 2, (N - 1) * GAP + PW / 2), true),
    leave: () => go(MID + 9, false),
  }));
  say(false);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "sensors",
  means: "Five infrared sensors over a track: the ones above the line dip toward it, and the nearest one lights up.",
  rules: [1, 3, 4, 8],
  range: [26, 42, 70],
  tour: [[130, 150], [200, 185], [270, 220], null],
  mount,
});
