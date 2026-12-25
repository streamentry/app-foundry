import { workOut } from './core/cutlist.ts';
import { applyTemplate, newPlan, type Plan } from './core/plan.ts';
import { toggleCut } from './core/progress.ts';

/** Sample plans for screenshot builds (EXPO_PUBLIC_DEMO_SEED=1). They are never saved and schedule nothing. */
export function demoPlans(now: number): readonly Plan[] {
  const porch = newPlan('in', 'demo-1', 'Porch quilt', now);
  const cut = workOut(porch)
    .fabrics.flatMap((f) => f.lines)
    .slice(0, 2)
    .reduce((p, l) => toggleCut(p, l.key, now).plan, porch);
  const geese = applyTemplate(newPlan('in', 'demo-2', 'Migration', now), 'geese');
  const star = applyTemplate(newPlan('in', 'demo-3', 'Nursery star', now), 'star');
  return [
    cut,
    {
      ...geese,
      border: { width: 64, fabric: 'a' },
      fabrics: geese.fabrics.map((f) =>
        f.id === 'a' ? { ...f, name: 'Brick', swatch: 'brick' as const } : f,
      ),
    },
    {
      ...star,
      size: { kind: 'target', width: 576, height: 768 },
      fabrics: star.fabrics.map((f) =>
        f.id === 'a' ? { ...f, name: 'Gold', swatch: 'gold' as const } : f,
      ),
    },
  ];
}
