// One example bar station, in metres. x runs along the bar, z runs from the guest (0) to the back bar (2.4).
// The 3D model, the stills and the figures quoted on the page all come from this file.
export const A = -1.2;          // centre of station one
export const PITCH = 2.5;       // station one to station two
export const REACH = 0.9;       // (3 ft) everything sits inside this radius once the station is rebuilt
export const STAND = [A, 1.02]; // where the bartender stands

export const FOUND = {
  tins:    [-0.45, 0.777, 0.55],
  juice:   [1.0, 0.92, 2.02],
  syrup:   [0.5, 0.92, 2.02],
  liqueur: [-0.3, 0.92, 2.02],
  gin:     [-1.42, 0.508, 0.865],
  batch:   [-1.42, 0.508, 0.865],
  ice:     [A, 0.76, 0.55],
  glass:   [1.75, 0.92, 2.02],
  garnish: [0.62, 1.1, 0.18],
  serve:   [A, 1.1, 0.18],
};
export const REBUILT = {
  ...FOUND,
  tins:    [-0.79, 0.777, 0.55],
  juice:   [-1.0, 0.508, 0.865],
  batch:   [-1.28, 0.508, 0.865],
  glass:   [-1.63, 0.777, 0.55],
  garnish: [-1.5, 1.1, 0.18],
};
export const NAMES = {
  tins: 'Shaker tins', juice: 'Lemon juice', syrup: 'Syrup', liqueur: 'Liqueur', gin: 'Gin',
  batch: 'Batch bottle', ice: 'Ice', glass: 'Glass', garnish: 'Garnish', serve: 'Serve',
};
const LONG = ['tins', 'juice', 'syrup', 'liqueur', 'gin', 'ice', 'glass', 'garnish', 'serve'];
const SHORT = ['tins', 'juice', 'batch', 'ice', 'glass', 'garnish', 'serve'];
export const ROUTES = {
  found:   { stops: LONG, at: FOUND, stands: [-1.2, -0.42, 0.72, 1.75] },
  batched: { stops: SHORT, at: FOUND, stands: [-1.2, -0.42, 0.78, 1.75] },
  rebuilt: { stops: SHORT, at: REBUILT, stands: [A] },
};
// Hand travel seen in plan, stop to stop.
export function planLength({ stops, at }) {
  let d = 0;
  for (let i = 1; i < stops.length; i++) {
    const a = at[stops[i - 1]], b = at[stops[i]];
    d += Math.hypot(a[0] - b[0], a[2] - b[2]);
  }
  return d;
}
