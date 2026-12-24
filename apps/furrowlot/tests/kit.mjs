import {
  EMPTY_FARM,
  addDispatch,
  addPick,
  saveBed,
  saveContainer,
  saveCrop,
  saveOutlet,
} from '../src/domain/farm.ts';

export const bed = (id, lengthCm = 3000, extra = {}) => ({
  id,
  name: `Bed ${id}`,
  lengthCm,
  retired: false,
  createdAt: 1,
  ...extra,
});
export const crop = (id, code, extra = {}) => ({
  id,
  name: id,
  code,
  retired: false,
  createdAt: 1,
  ...extra,
});
export const crate = {
  id: 'crate',
  name: 'Green crate',
  tareG: 1800,
  retired: false,
  createdAt: 1,
};
export const outlet = (id, kind, extra = {}) => ({
  id,
  name: id,
  kind,
  retired: false,
  createdAt: 1,
  ...extra,
});

/** Two beds, two crops, one crate and one outlet of each kind. */
export function farmOf() {
  let f = EMPTY_FARM;
  f = saveBed(f, bed('b1', 3000));
  f = saveBed(f, bed('b2', 1500));
  f = saveCrop(f, crop('carrot', 'CAR'));
  f = saveCrop(f, crop('kale', 'KAL'));
  f = saveContainer(f, crate);
  for (const kind of ['market', 'box', 'restaurant', 'donated', 'culled']) {
    f = saveOutlet(f, outlet(kind, kind));
  }
  return f;
}

let n = 0;
/** One crate weighed: `gross` grams on the scale, in `count` crates. */
export function pick(f, day, cropId, bedId, grossG, count = 1, extra = {}) {
  n += 1;
  return addPick(f, {
    id: `p${n}`,
    cropId,
    bedId,
    day,
    at: Date.parse(`${day}T09:00:00`) + n,
    grossG,
    containerId: 'crate',
    count,
    tareG: 1800,
    ...extra,
  });
}

export function send(f, day, cropId, outletId, grams, extra = {}) {
  n += 1;
  return addDispatch(f, {
    id: `d${n}`,
    cropId,
    day,
    outletId,
    grams,
    at: Date.parse(`${day}T12:00:00`) + n,
    ...extra,
  });
}

export const at = (day, hour = 9, minute = 0) => new Date(`${day}T00:00:00`).setHours(hour, minute);
