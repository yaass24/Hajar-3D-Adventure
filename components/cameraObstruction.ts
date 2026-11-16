import * as THREE from 'three';

/** Snapshot opaque stage meshes once per environment update; moving actors are kept outside this root. */
export function collectCameraOccluders(root: THREE.Object3D | null, ignoredRoots: (THREE.Object3D | null)[] = []) {
  const objects: THREE.Object3D[] = [];
  const ignored = ignoredRoots.filter((object): object is THREE.Object3D => !!object);
  const isIgnored = (object: THREE.Object3D) => {
    for (let parent: THREE.Object3D | null = object; parent; parent = parent.parent) {
      if (ignored.includes(parent)) return true;
    }
    return false;
  };
  root?.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || !mesh.geometry || mesh.userData.cameraIgnore || isIgnored(mesh)) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (!materials.some(material => material && (!material.transparent || material.opacity >= 0.92))) return;
    objects.push(mesh);
  });
  return objects;
}

/**
 * Returns the horizontal distance to the first scene obstruction, or Infinity for a clear ray.
 * The segment runs from the player's upper body to the desired camera position, so the ground
 * and objects underfoot do not pull the camera in.
 */
export function cameraObstructionDistance(
  raycaster: THREE.Raycaster,
  origin: THREE.Vector3,
  desiredPosition: THREE.Vector3,
  horizontalDistance: number,
  objects: THREE.Object3D[],
) {
  if (!objects.length) return Infinity;
  const direction = desiredPosition.clone().sub(origin);
  const segmentLength = direction.length();
  if (segmentLength < 0.01) return Infinity;
  raycaster.set(origin, direction.multiplyScalar(1 / segmentLength));
  raycaster.near = 0.3;
  raycaster.far = segmentLength;
  const hit = raycaster.intersectObjects(objects, false)
    .find(intersection => intersection.distance > 0.3 && intersection.distance < segmentLength - 0.18);
  return hit ? horizontalDistance * hit.distance / segmentLength : Infinity;
}
