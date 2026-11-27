import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AnimationClip, Bone, Box3, BoxGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, NumberKeyframeTrack, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three';
import { createGuardAnimator, prepareGuardModel } from './guardModel';
import { createGame, FIXED_STEP, getGuards } from './game';
import type { GameState } from './game';
import { pointOnRoute, routes } from './prototype';

describe('modelo de seguridad GLB', () => {
  it('carga el GLB real y lo ajusta a la altura de seguridad con los pies en el suelo', async () => {
    const bytes = readFileSync(new URL('../public/police.glb', import.meta.url));
    const data = new Uint8Array(bytes).buffer;
    const gltf = await new GLTFLoader().parseAsync(data, '');
    const model = prepareGuardModel(gltf.scene);
    try {
      const bounds = new Box3().setFromObject(model);
      expect(bounds.min.y).toBeCloseTo(0);
      expect(bounds.getSize(new Vector3()).y).toBeCloseTo(1.46);
    } finally {
      model.traverse((node) => {
        if (node instanceof SkinnedMesh) node.skeleton.dispose();
      });

      gltf.scene.traverse((node) => {
        if (node instanceof Mesh) {
          node.geometry.dispose();
          for (const material of Array.isArray(node.material) ? node.material : [node.material]) material.dispose();
          if (node instanceof SkinnedMesh) node.skeleton.dispose();
        }
      });
    }
  });

  it('centra el modelo, apoya sus pies y conserva la altura anterior sin modificar el original', () => {
    const geometry = new BoxGeometry(4, 10, 3);
    const material = new MeshStandardMaterial();
    const source = new Group();
    const mesh = new Mesh(geometry, material);
    mesh.position.set(7, 15, -8);
    source.add(mesh);
    source.scale.setScalar(100);
    try {
      const model = prepareGuardModel(source);
      const bounds = new Box3().setFromObject(model);
      expect(bounds.min.y).toBeCloseTo(0);
      expect(bounds.getSize(new Vector3()).y).toBeCloseTo(1.46);
      const center = bounds.getCenter(new Vector3());
      expect(center.x).toBeCloseTo(0);
      expect(center.z).toBeCloseTo(0);
      expect(mesh.position.toArray()).toEqual([7, 15, -8]);
      expect(source.scale.toArray()).toEqual([100, 100, 100]);
      expect(mesh.castShadow).toBe(false);
      expect(source.children).toEqual([mesh]);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  });

  it('crea esqueletos independientes para los puestos y mantiene compartidos los recursos del modelo', () => {
    const geometry = new BoxGeometry(1, 2, 1);
    const count = geometry.getAttribute('position').count;
    geometry.setAttribute('skinIndex', new Uint16BufferAttribute(new Uint16Array(count * 4), 4));
    const weights = new Float32Array(count * 4);
    for (let index = 0; index < count; index++) weights[index * 4] = 1;
    geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
    const material = new MeshStandardMaterial();
    const source = new Group();
    const mesh = new SkinnedMesh(geometry, material);
    const bone = new Bone();
    mesh.add(bone);
    source.add(mesh);
    const skeleton = new Skeleton([bone]);
    mesh.bind(skeleton);
    const first = prepareGuardModel(source);
    const second = prepareGuardModel(source);
    const skinnedMeshes: SkinnedMesh[] = [];
    for (const model of [first, second]) model.traverse((node) => {
      if (node instanceof SkinnedMesh) skinnedMeshes.push(node);
    });
    try {
      expect(skinnedMeshes).toHaveLength(2);
      expect(skinnedMeshes[0]!.skeleton).not.toBe(skinnedMeshes[1]!.skeleton);
      expect(skinnedMeshes[0]!.skeleton.bones[0]).not.toBe(bone);
      expect(skinnedMeshes[0]!.skeleton.bones[0]).not.toBe(skinnedMeshes[1]!.skeleton.bones[0]);
      expect(skinnedMeshes[0]!.geometry).toBe(geometry);
      expect(skinnedMeshes[0]!.material).toBe(material);
    } finally {
      for (const node of skinnedMeshes) node.skeleton.dispose();
      skeleton.dispose();
      geometry.dispose();
      material.dispose();
    }
  });

  it('rechaza un modelo vacío en lugar de producir una escala inválida', () => {
    expect(() => prepareGuardModel(new Group())).toThrow('dimensiones válidas');
  });
});

describe('animaciones de seguridad', () => {
  const clips = [
    new AnimationClip('CharacterArmature|Idle', 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [0, 1])]),
    new AnimationClip('CharacterArmature|Idle_Shoot', 0.4, [new NumberKeyframeTrack('.position[x]', [0, 0.4], [10, 20])]),
  ];
  const running = (ticks: number): GameState => {
    const shotTick = ticks >= 25 ? 25 : ticks >= 1 ? 1 : null;
    return {
      ...createGame(), phase: 'running', ticks,
      guardTargets: [[], [], [], shotTick === null ? [] : [1]],
      guardCooldowns: [0, 0, 0, shotTick === null ? 0 : Math.max(0, 0.8 - (ticks - shotTick) * FIXED_STEP)],
    };
  };

  it('alterna espera y disparos, termina cada clip, respeta pausa y limpia la animación entre oleadas', () => {
    const model = new Group();
    const animator = createGuardAnimator(model, clips);
    try {
      animator.update(createGame(), 'S4', 0.25, true);
      expect(model.position.x).toBeCloseTo(0.25);
      animator.update(running(1), 'S4', FIXED_STEP, true);
      expect(model.position.x).toBeCloseTo(10);
      animator.update(running(7), 'S4', 0.2, true);
      expect(model.position.x).toBeCloseTo(15);
      animator.update(running(7), 'S4', 0.5, false);
      expect(model.position.x).toBeCloseTo(15);
      animator.update(running(13), 'S4', 0.2, true);
      expect(model.position.x).toBeCloseTo(13 * FIXED_STEP);
      animator.update(running(25), 'S4', 0.4, true);
      expect(model.position.x).toBeCloseTo(10);
      animator.update({ ...createGame(), wave: 2 }, 'S4', 0, true);
      expect(model.position.x).toBeCloseTo(0);
    } finally {
      animator.dispose();
    }
  });

  it('muestra la misma pose a 30, 60 y 144 FPS sin repetir disparos en cada render', () => {
    const run = (fps: number) => {
      const model = new Group();
      const animator = createGuardAnimator(model, clips);
      try {
        for (let frame = 1; frame <= fps * 1.5; frame++) {
          const ticks = Math.floor(frame / fps / FIXED_STEP + 1e-9);
          animator.update(running(ticks), 'S4', 1 / fps, true);
        }
        return model.position.x;
      } finally {
        animator.dispose();
      }
    };
    expect(run(30)).toBeCloseTo(0.5);
    expect(run(60)).toBeCloseTo(run(30));
    expect(run(144)).toBeCloseTo(run(30));
  });

  it('informa la ausencia de los clips requeridos en lugar de mantener una pose estática silenciosamente', () => {
    expect(() => createGuardAnimator(new Group(), clips.slice(0, 1))).toThrow('CharacterArmature|Idle_Shoot');
  });

  it('orienta hacia el objetivo móvil y recupera la orientación inicial cuando desaparece o se detiene la oleada', () => {
    const model = new Group();
    model.rotation.y = 0.6;
    const initial = model.quaternion.clone();
    const animator = createGuardAnimator(model, clips);
    const state: GameState = { ...running(1), units: [
      { id: 1, kind: 'basic', route: 0, progress: 0.2, hp: 14 },
    ] };
    const checkDirection = (game: GameState) => {
      const guard = getGuards(game).find((entry) => entry.id === 'S4')!;
      const unit = game.units[0]!;
      const [x, z] = pointOnRoute(routes[unit.route]!, unit.progress);
      const expected = new Vector3(x - guard.position[0], 0, z - guard.position[1]).normalize();
      const actual = model.getWorldDirection(new Vector3());
      expect(actual.x).toBeCloseTo(expected.x);
      expect(actual.y).toBeCloseTo(0);
      expect(actual.z).toBeCloseTo(expected.z);
    };
    try {
      animator.update(state, 'S4', FIXED_STEP, true);
      checkDirection(state);
      const moved = { ...running(2), units: [{ ...state.units[0]!, progress: 0.95 }] };
      animator.update(moved, 'S4', FIXED_STEP, true);
      checkDirection(moved);
      const aimed = model.quaternion.clone();
      animator.update({ ...moved, units: [] }, 'S4', FIXED_STEP, false);
      expect(model.quaternion.toArray()).toEqual(aimed.toArray());
      animator.update({ ...moved, units: [] }, 'S4', FIXED_STEP, true);
      expect(model.quaternion.toArray()).toEqual(initial.toArray());
      animator.update(state, 'S4', FIXED_STEP, true);
      animator.update({ ...state, phase: 'between-waves' }, 'S4', FIXED_STEP, true);
      expect(model.quaternion.toArray()).toEqual(initial.toArray());
    } finally {
      animator.dispose();
    }
  });

  it('apunta al primer objetivo vivo de Control de grupos según la prioridad del pulso', () => {
    const model = new Group();
    const animator = createGuardAnimator(model, clips);
    const state: GameState = {
      ...running(1), eventId: 'football', guardTargets: [[], [], [], [1, 2, 3]],
      units: [
        { id: 3, kind: 'basic', route: 2, progress: 0.7, hp: 14 },
        { id: 2, kind: 'basic', route: 0, progress: 0.9, hp: 14 },
      ],
    };
    try {
      animator.update(state, 'S4', FIXED_STEP, true);
      const guard = getGuards(state)[3]!;
      const target = state.units[1]!;
      const [x, z] = pointOnRoute(routes[target.route]!, target.progress);
      expect(model.rotation.y).toBeCloseTo(Math.atan2(x - guard.position[0], z - guard.position[1]));
    } finally {
      animator.dispose();
    }
  });
});
