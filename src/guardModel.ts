import { AnimationMixer, Box3, Group, LoopOnce, Mesh, Vector3 } from 'three';
import type { AnimationClip } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { FIXED_STEP, getGuards } from './game';
import type { GameState, Unit } from './game';
import { pointOnRoute, routes } from './prototype';

export function prepareGuardModel(source: Group): Group {
  const model = clone(source);
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  if (!Number.isFinite(size.x) || !Number.isFinite(size.y) || !Number.isFinite(size.z) || size.y <= 0) {
    throw new Error('police.glb no contiene un modelo con dimensiones válidas.');
  }
  const center = bounds.getCenter(new Vector3());
  model.traverse((node) => {
    if (node instanceof Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  const offset = new Group();
  offset.position.set(-center.x, -bounds.min.y, -center.z);
  offset.add(model);
  const guard = new Group();
  guard.name = 'GuardModel';
  guard.scale.setScalar(1.46 / size.y);
  guard.add(offset);
  return guard;
}

export function createGuardAnimator(model: Group, clips: readonly AnimationClip[]) {
  const idleClip = clips.find((clip) => clip.name === 'CharacterArmature|Idle');
  const shootClip = clips.find((clip) => clip.name === 'CharacterArmature|Idle_Shoot');
  if (!idleClip || !shootClip) throw new Error('police.glb necesita CharacterArmature|Idle y CharacterArmature|Idle_Shoot.');
  if (![idleClip.duration, shootClip.duration].every((duration) => Number.isFinite(duration) && duration > 0)) {
    throw new Error('Las animaciones de police.glb necesitan una duración válida.');
  }
  const initialOrientation = model.quaternion.clone();
  const mixer = new AnimationMixer(model);
  const idle = mixer.clipAction(idleClip);
  const shoot = mixer.clipAction(shootClip).setLoop(LoopOnce, 1);
  let current = idle;
  let previous: GameState | null = null;
  let clock = 0;
  let lastShotTick: number | null = null;
  let lastShotTime: number | null = null;
  const reset = () => {
    try {
      mixer.stopAllAction();
      console.log('Resetting guard animation', idle);
      // idle.reset()
      idle.play();
      current = idle;
      previous = null;
      clock = 0;
      lastShotTick = lastShotTime = null;
      mixer.setTime(0);
      model.quaternion.copy(initialOrientation);
    } catch (error) {
      console.error('Error al reiniciar la animación del guardia:', error);
    }
  };
  reset();
  return {
    reset,
    update(state: GameState, guardId: string, frameSeconds: number, enabled: boolean) {
      if (!Number.isFinite(frameSeconds) || frameSeconds < 0) throw new Error('El tiempo de animación debe ser finito y no negativo.');
      if (!enabled) return;
      if (previous && (state.wave !== previous.wave || state.eventId !== previous.eventId
        || state.mode !== previous.mode || state.ticks < previous.ticks
        || (state.phase === 'preparation' && previous.phase !== 'preparation'))) reset();
      if (state.phase === 'running' || previous?.phase === 'running') clock = state.ticks * FIXED_STEP;
      else if (frameSeconds <= 1) clock += frameSeconds;
      previous = state;

      const guards = getGuards(state);
      const index = guards.findIndex((guard) => guard.id === guardId);
      if (index >= 0 && state.guardTargets[index]!.length > 0 && state.guardCooldowns[index]! > 0) {
        // Recover the shot's tick even when several simulation ticks pass between renders.
        const shotTick = state.ticks - Math.round((guards[index]!.interval - state.guardCooldowns[index]!) / FIXED_STEP);
        if (shotTick !== lastShotTick) {
          lastShotTick = shotTick;
          lastShotTime = clock - (state.ticks - shotTick) * FIXED_STEP;
        }
      }
      const shotAge = lastShotTime === null ? Infinity : Math.max(0, clock - lastShotTime);
      const next = shotAge < shootClip.duration ? shoot : idle;
      if (next !== current) {
        current.stop();
        next.reset().play();
        current = next;
      }
      mixer.setTime(next === shoot ? shotAge : clock % idleClip.duration);
      model.quaternion.copy(initialOrientation);
      const guard = guards[index];
      let target: Unit | undefined;
      if (state.phase === 'running' && guard && state.guardCooldowns[index]! > 0) {
        for (const id of state.guardTargets[index]!) {
          target = state.units.find((unit) => unit.id === id && unit.hp > 0);
          if (target) break;
        }
      }
      if (target && guard) {
        const [x, z] = pointOnRoute(routes[target.route]!, target.progress);
        const dx = x - guard.position[0];
        const dz = z - guard.position[1];
        if (dx !== 0 || dz !== 0) model.rotation.y = Math.atan2(dx, dz);
      }
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    },
  };
}
