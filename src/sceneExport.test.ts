import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { exportCityGlb } from './sceneExport';

beforeAll(() => {
  vi.stubGlobal('FileReader', class {
    result: ArrayBuffer | null = null;
    onloadend: (() => void) | null = null;
    readAsArrayBuffer(blob: Blob) {
      void blob.arrayBuffer().then((result) => {
        this.result = result;
        this.onloadend?.();
      });
    }
  });
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => vi.unstubAllGlobals());

describe('exportación del escenario estático', () => {
  it('genera un GLB con edificios opacos y rótulos de malla, sin incluir hermanos ni modificar materiales vivos', async () => {
    const parent = new Group();
    const city = new Group();
    const geometry = new BoxGeometry();
    const material = new MeshStandardMaterial({ opacity: 0.18, transparent: true, depthWrite: false });
    const building = new Mesh(geometry, material);
    building.name = 'Edificio';
    const labelMaterial = new SpriteMaterial();
    const label = new Sprite(labelMaterial);
    label.name = 'McCentro';
    label.position.set(-9.5, 3.4, -5.3);
    label.scale.set(6, 1.125, 1);
    city.add(building, label);
    const units = new Group();
    units.name = 'Unidades';
    parent.add(city, units);
    const disposeMaterial = vi.spyOn(material, 'dispose');
    const disposeGeometry = vi.spyOn(geometry, 'dispose');
    try {
      const binary = await exportCityGlb(city);
      const header = new DataView(binary);
      expect(header.getUint32(0, true)).toBe(0x46546c67);
      expect(header.getUint32(4, true)).toBe(2);
      expect(header.getUint32(8, true)).toBe(binary.byteLength);
      expect(header.getUint32(16, true)).toBe(0x4e4f534a);
      const json = JSON.parse(new TextDecoder().decode(new Uint8Array(binary, 20, header.getUint32(12, true)))) as {
        nodes: { name?: string; mesh?: number; matrix?: number[] }[];
        materials: { alphaMode?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
      };
      expect(json.nodes.some((node) => node.name === 'Unidades')).toBe(false);
      const exportedLabel = json.nodes.find((node) => node.name === 'McCentro')!;
      expect(exportedLabel.mesh).toBeTypeOf('number');
      expect(exportedLabel.matrix?.slice(12, 15)).toEqual([-9.5, 3.4, -5.3]);
      expect(json.materials[0]!.alphaMode).toBeUndefined();
      expect(json.materials[0]!.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1).toBe(1);
      expect(material.opacity).toBe(0.18);
      expect(material.transparent).toBe(true);
      expect(material.depthWrite).toBe(false);
      expect(city.children).toEqual([building, label]);
      expect(disposeMaterial).not.toHaveBeenCalled();
      expect(disposeGeometry).not.toHaveBeenCalled();
    } finally {
      geometry.dispose();
      material.dispose();
      labelMaterial.dispose();
    }
  });

  it('propaga el fallo del exportador sin reemplazarlo por una descarga vacía', async () => {
    const city = new Group();
    const geometry = new BoxGeometry();
    const material = new MeshStandardMaterial({ opacity: 0.18, transparent: true });
    city.add(new Mesh(geometry, material));
    vi.spyOn(GLTFExporter.prototype, 'parseAsync').mockRejectedValue(new Error('Falló la serialización'));
    try {
      await expect(exportCityGlb(city)).rejects.toThrow('Falló la serialización');
      expect(material.opacity).toBe(0.18);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });
});
