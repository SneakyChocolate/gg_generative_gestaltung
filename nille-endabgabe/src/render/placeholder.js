import * as THREE from 'three'

const SIM_TO_THREE = 30 / 4000

export function create(scene, sim, origin) {
  const positions = new Float32Array(sim.agents.capacity * 3)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, toneMapped: false }))
  points.position.copy(origin).setY(0.01)
  points.scale.setScalar(SIM_TO_THREE)
  points.frustumCulled = false
  scene.add(points)

  return {
    update() {
      const { count, x, y } = sim.agents
      for (let i = 0; i < count; i++) {
        positions[i * 3] = x[i]
        positions[i * 3 + 2] = y[i]
      }
      geometry.setDrawRange(0, count)
      geometry.attributes.position.needsUpdate = true
    },
  }
}
