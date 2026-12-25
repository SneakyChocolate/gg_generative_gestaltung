const FLOAT_FIELDS = ['x', 'y', 'heading', 'energy', 'age', 'odometer', 'tSinceSource', 'maxAge', 'gSpeed', 'gSight', 'gDrunk', 'gSize', 'gNeutral', 'load']
const BYTE_FIELDS = ['job', 'carrying', 'inside']
export const GENE_FIELDS = { speed: 'gSpeed', sight: 'gSight', drunk: 'gDrunk', size: 'gSize' }
const SPAWNABLE_FIELDS = [...FLOAT_FIELDS, ...BYTE_FIELDS]
const ALL_FIELDS = [...SPAWNABLE_FIELDS, 'id']

export function createAgents(capacity) {
  const agents = { capacity, count: 0, nextId: 0, id: new Uint32Array(capacity) }
  for (const field of FLOAT_FIELDS) agents[field] = new Float32Array(capacity)
  for (const field of BYTE_FIELDS) agents[field] = new Uint8Array(capacity)

  agents.spawn = (fields) => {
    if (agents.count >= capacity) return -1
    const i = agents.count++
    for (const field of SPAWNABLE_FIELDS) agents[field][i] = fields[field] ?? 0
    agents.id[i] = agents.nextId++
    return i
  }

  agents.remove = (i) => {
    const last = --agents.count
    for (const field of ALL_FIELDS) agents[field][i] = agents[field][last]
  }

  return agents
}
