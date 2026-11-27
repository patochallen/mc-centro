import {
  DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Sprite,
} from 'three';
import type { BufferGeometry, Group, Material } from 'three';

export async function exportCityGlb(source: Group): Promise<ArrayBuffer> {
  if (source.children.length === 0) throw new Error('El escenario todavía no está listo para exportar.');
  const scene = source.clone(true);
  const materials: Material[] = [];
  const geometries: BufferGeometry[] = [];
  const cloneMaterial = (material: Material) => {
    const copy = material.clone();
    materials.push(copy);
    if (copy instanceof MeshStandardMaterial) {
      copy.opacity = 1;
      copy.transparent = false;
      copy.depthWrite = true;
    }
    return copy;
  };

  try {
    const sprites: Sprite[] = [];
    scene.traverse((node) => {
      if (node instanceof Sprite) sprites.push(node);
      else if (node instanceof Mesh) {
        node.material = Array.isArray(node.material)
          ? node.material.map(cloneMaterial) : cloneMaterial(node.material);
      }
    });
    for (const sprite of sprites) {
      const geometry = new PlaneGeometry(1, 1);
      geometry.translate(0.5 - sprite.center.x, 0.5 - sprite.center.y, 0);
      geometries.push(geometry);
      const material = new MeshBasicMaterial({
        map: sprite.material.map, color: sprite.material.color, side: DoubleSide,
        opacity: sprite.material.opacity, transparent: sprite.material.transparent,
      });
      materials.push(material);
      const label = new Mesh(geometry, material);
      label.name = sprite.name || 'Rótulo';
      label.position.copy(sprite.position);
      label.quaternion.copy(sprite.quaternion);
      label.rotateZ(sprite.material.rotation);
      label.scale.copy(sprite.scale);
      label.visible = sprite.visible;
      label.userData = sprite.userData;
      label.add(...sprite.children);
      sprite.parent!.add(label);
      sprite.removeFromParent();
    }
    scene.updateMatrixWorld(true);
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const result = await new GLTFExporter().parseAsync(scene, { binary: true });
    if (!(result instanceof ArrayBuffer)) throw new Error('La exportación no generó un archivo GLB binario.');
    return result;
  } finally {
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
  }
}
