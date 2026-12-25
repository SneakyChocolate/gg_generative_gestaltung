const entrance = (degrees, distance, r) => ({
  x: distance * Math.cos((degrees * Math.PI) / 180),
  y: distance * Math.sin((degrees * Math.PI) / 180),
  r,
})

export const ENTRANCES = [
  entrance(125, 200, 104 / 3),
  entrance(70, 140, 56 / 3),
  entrance(5, 560 / 3, 52 / 3),
  entrance(185, 160, 56 / 3),
  entrance(275, 520 / 3, 52 / 3),
]

const shared = {
  capacity: 5000,
  worldSize: 4000,
  fieldN: 256,
  tau: [4, 4, 8],
  diffuse: 0.3,
  SA: 0.5,
  SO: 60,
  TURN: 3,
  SEEK_TURN: 4,
  DRUNK_K: 0.35,
  speedScoutBoost: 1.4,
  visionScoutBoost: 1.5,
  A0: 3,
  tauSrc: 20,
  foodFar: 90,
  palletAmount: 100,
  RESPAWN_MIN: 20,
  RESPAWN_MAX: 60,
  scoutsCarry: false,
  obstacles: [],
  entrances: [],
  keepsApart: false,
  LOAD_EXPONENT: 0,
  LOAD_COST: 0,
  E_MAX: 100,
  E_START: 60,
  FOOD_ENERGY: 35,
  C0: 0.05,
  C1: 0.3,
  C2: 0.05,
  MAX_AGE_DAYS: 10,
  DAY_SECONDS: 6,
  NIGHT_FRACTION: 0.35,
  E_REPRO: 65,
  E_CHILD: 25,
  MUT_SIGMA: 0.06,
  P_JOB: 0.5,
  weights: [
    [0, 1, 2],
    [1, 0, 0],
  ],
  genes: {
    speed: [60, 120],
    sight: [300, 500],
    drunk: [1.0, 3.5],
    size: [0.8, 1.2],
  },
}

const station = (overrides) => ({ ...structuredClone(shared), ...overrides })

export const PARAMS = {
  s1: station({
    startCount: 50,
    foodFar: 30,
    palletAmount: 20,
    E_CHILD: 35,
    C0: 1.2,
    C1: 1.5,
    C2: 0.8,
    MAX_AGE_DAYS: 6,
    fieldN: 16,
    weights: [
      [0, 0, 0],
      [0, 0, 0],
    ],
  }),
  s2: station({ startCount: 500, entrances: ENTRANCES, keepsApart: true, LOAD_EXPONENT: 1, LOAD_COST: 0.3 }),
}
