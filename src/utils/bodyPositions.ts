import * as THREE from 'three';

/**
 * Shared mutable map of live celestial body world positions.
 * Keeps camera tracking at 60fps with zero React state updates per frame.
 */
export const liveBodyPositions: Record<string, THREE.Vector3> = {};

export function setLiveBodyPosition(id: string, target: THREE.Vector3) {
  if (!liveBodyPositions[id]) {
    liveBodyPositions[id] = new THREE.Vector3();
  }
  liveBodyPositions[id].copy(target);
}

export function getLiveBodyPosition(id: string, out: THREE.Vector3): THREE.Vector3 {
  const pos = liveBodyPositions[id];
  if (pos) {
    return out.copy(pos);
  }
  return out.set(0, 0, 0);
}
