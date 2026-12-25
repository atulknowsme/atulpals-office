export const FIELD = 18;
export type Spot = [x: number, y: number];
export interface Cable { body: Spot[]; dir: Spot; food: Spot }

const same = (a: Spot, b: Spot) => a[0] === b[0] && a[1] === b[1];
function place(body: Spot[]): Spot { for (;;) { const f: Spot = [Math.random() * FIELD | 0, Math.random() * FIELD | 0]; if (!body.some(b => same(b, f))) return f; } }
export function newCable(): Cable { const body: Spot[] = [[6, 9], [5, 9], [4, 9]]; return { body, dir: [1, 0], food: place(body) }; }

export function stepCable(c: Cable, dir: Spot): 'moved' | 'ate' | 'crashed' {
  if (dir[0] !== -c.dir[0] || dir[1] !== -c.dir[1]) c.dir = dir;
  const h: Spot = [c.body[0]![0] + c.dir[0], c.body[0]![1] + c.dir[1]], ate = same(h, c.food);
  // The tail moves away in the same step, unless the cable is growing
  if (h.some(n => n < 0 || n >= FIELD) || c.body.slice(0, ate ? undefined : -1).some(b => same(b, h))) return 'crashed';
  c.body.unshift(h);
  if (ate) c.food = place(c.body); else c.body.pop();
  return ate ? 'ate' : 'moved';
}
