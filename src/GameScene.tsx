import { useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Color, InstancedMesh, Object3D, Vector3 } from 'three';
import { Barrier, Box, Cameras, City, GuardModel, MapLabel as Label, Routes } from './Scene';
import { crowdRules, defenseSlots, defenseStats, FIXED_STEP, getBarriers, getGuards, guards, routeOptions, supportRules, unitStats } from './game';
import type { GameState, RouteId } from './game';
import { pointOnRoute, routes } from './prototype';
import type { CameraAction, Tool } from './prototype';
import { getGameEvent } from './events';

const CAPACITY = 10;

function Actors({ stateRef }: { stateRef: RefObject<GameState> }) {
  const bodies = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const health = useRef<InstancedMesh>(null);
  const beams = useRef<InstancedMesh>(null);
  const limbs = useRef<InstancedMesh>(null);
  const hats = useRef<InstancedMesh>(null);
  const auras = useRef<InstancedMesh>(null);
  const markers = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const colors = useMemo(() => ({
    basic: new Color(unitStats.basic.color),
    resistant: new Color(unitStats.resistant.color),
    support: new Color(unitStats.support.color),
  }), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  useFrame(() => {
    if (!bodies.current || !heads.current || !health.current || !beams.current || !limbs.current || !hats.current || !auras.current || !markers.current) return;
    const state = stateRef.current;
    bodies.current.count = heads.current.count = health.current.count = state.units.length;
    limbs.current.count = state.units.length * 4;
    hats.current.count = state.units.length;
    let supportCount = 0;
    state.units.forEach((unit, index) => {
      const [x, z] = pointOnRoute(routes[unit.route]!, unit.progress);
      const offset = ((unit.id % 3) - 1) * 0.16;
      const scale = unit.kind === 'resistant' ? 1.3 : unit.kind === 'support' ? 1.05 : 1;
      const stride = Math.sin(state.ticks * FIXED_STEP * 10 + unit.id) * 0.1;
      dummy.position.set(x + offset, 0.67 * scale, z);
      dummy.quaternion.identity();
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      bodies.current!.setMatrixAt(index, dummy.matrix);
      bodies.current!.setColorAt(index, colors[unit.kind]);
      dummy.position.y = 1.13 * scale;
      dummy.updateMatrix();
      heads.current!.setMatrixAt(index, dummy.matrix);
      dummy.position.y = 1.32 * scale;
      dummy.scale.set(scale * (unit.kind === 'resistant' ? 1.25 : 1), 0.11 * scale, scale);
      dummy.updateMatrix();
      hats.current!.setMatrixAt(index, dummy.matrix);
      if (unit.kind === 'support') {
        dummy.position.set(x + offset, 1.58 * scale, z);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        markers.current!.setMatrixAt(supportCount, dummy.matrix);
        dummy.position.set(x, 0.12, z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        auras.current!.setMatrixAt(supportCount++, dummy.matrix);
        dummy.quaternion.identity();
      }
      for (let limb = 0; limb < 4; limb++) {
        const side = limb % 2 === 0 ? -1 : 1;
        dummy.position.set(x + offset + side * (limb < 2 ? 0.13 : 0.32) * scale,
          (limb < 2 ? 0.24 : 0.67) * scale, z + side * stride);
        dummy.scale.set(0.14 * scale, (limb < 2 ? 0.42 : 0.38) * scale, 0.16 * scale);
        dummy.updateMatrix();
        limbs.current!.setMatrixAt(index * 4 + limb, dummy.matrix);
      }
      dummy.position.set(x + offset, (unit.kind === 'support' ? 1.95 : 1.55) * scale, z);
      dummy.scale.set(0.75 * unit.hp / unitStats[unit.kind].hp, 0.07, 0.09);
      dummy.updateMatrix();
      health.current!.setMatrixAt(index, dummy.matrix);
    });
    auras.current.count = markers.current.count = supportCount;
    const activeGuards = getGuards(state);
    let beamIndex = 0;
    for (let index = 0; index < activeGuards.length; index++) {
      const guard = activeGuards[index]!;
      for (let targetIndex = 0; targetIndex < guard.maxTargets; targetIndex++) {
        const target = state.units.find((unit) => unit.id === state.guardTargets[index]![targetIndex]);
        dummy.quaternion.identity();
        dummy.scale.setScalar(0);
        if (target && state.phase === 'running' && state.guardCooldowns[index]! > guard.interval - 0.12) {
          const [x, z] = pointOnRoute(routes[target.route]!, target.progress);
          const from = new Vector3(guard.position[0], 0.8, guard.position[1]);
          const to = new Vector3(x, 0.8, z);
          const direction = to.clone().sub(from);
          dummy.position.copy(from).add(to).multiplyScalar(0.5);
          dummy.quaternion.setFromUnitVectors(up, direction.clone().normalize());
          dummy.scale.set(1, direction.length(), 1);
        }
        dummy.updateMatrix();
        beams.current.setMatrixAt(beamIndex++, dummy.matrix);
      }
    }
    beams.current.count = beamIndex;
    for (const mesh of [bodies.current, heads.current, health.current, beams.current, limbs.current, hats.current, auras.current, markers.current]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, CAPACITY]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.44, 0.58, 0.3]} /><meshStandardMaterial />
      </instancedMesh>
      <instancedMesh ref={limbs} args={[undefined, undefined, CAPACITY * 4]} frustumCulled={false}>
        <boxGeometry /><meshStandardMaterial color="#35434d" />
      </instancedMesh>
      <instancedMesh ref={hats} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <boxGeometry args={[0.4, 1, 0.4]} /><meshStandardMaterial color="#394653" />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <sphereGeometry args={[0.18, 6, 4]} /><meshStandardMaterial color="#edc5a3" />
      </instancedMesh>
      <instancedMesh ref={health} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <boxGeometry /><meshBasicMaterial color="#8bebbb" />
      </instancedMesh>
      <instancedMesh ref={auras} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <ringGeometry args={[supportRules.radius - 0.04, supportRules.radius, 32]} />
        <meshBasicMaterial color={unitStats.support.color} transparent opacity={0.65} />
      </instancedMesh>
      <instancedMesh ref={markers} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <coneGeometry args={[0.28, 0.4, 4]} /><meshStandardMaterial color="#81d1ad" />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, guards.length * crowdRules.maxTargets]} frustumCulled={false}>
        <cylinderGeometry args={[0.025, 0.025, 1, 4]} /><meshBasicMaterial color="#75e4e7" transparent opacity={0.8} />
      </instancedMesh>
    </group>
  );
}

type Props = {
  snapshot: GameState;
  stateRef: RefObject<GameState>;
  command: { id: number; action: CameraAction };
  tool: Tool;
  route: RouteId;
  selectable: boolean;
  quality: 'low' | 'standard';
  onRoute: (route: RouteId) => void;
  onReady: () => void;
  selectedSlot: string | null;
  onSlot: (id: string) => void;
  animateGuards: boolean;
};

export default function GameScene({ snapshot, stateRef, command, tool, route, selectable, quality, onRoute, onReady, selectedSlot, onSlot, animateGuards }: Props) {
  const guardModel = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}police.glb`);
  console.log(guardModel);
  const event = getGameEvent(snapshot.eventId);
  const ready = useRef(false);
  useFrame(() => {
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });
  return (
    <>
      <color attach="background" args={[event.background]} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[15, 28, 10]} intensity={2.3} castShadow={quality === 'standard'}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-25} shadow-camera-right={25}
        shadow-camera-top={25} shadow-camera-bottom={-25} shadow-camera-far={80} shadow-bias={-0.001} />
      <Cameras mode="orthographic" tool={tool} command={command} />
      <City /><Routes />
      {snapshot.eventId !== 'classic' && [-15, 15].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box position={[0, 1.7, 0]} size={[0.12, 3.4, 0.12]} color="#52636a" />
          <Box position={[0.75, 2.75, 0]} size={[1.5, 0.9, 0.12]} color={event.accent} />
        </group>
      ))}
      <Actors stateRef={stateRef} />
      {snapshot.mode === 'defense' && defenseSlots.map((slot) => (
        <group key={slot.id} position={[slot.position[0], 0.1, slot.position[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => {
            if (!selectable || tool !== 'place' || event.delta > 8) return;
            event.stopPropagation();
            onSlot(slot.id);
          }}>
            <circleGeometry args={[0.9, 24]} />
            <meshBasicMaterial color={selectedSlot === slot.id ? '#ffe395' : '#479da6'} transparent opacity={0.75} />
          </mesh>
          {selectable && <Label text={`${slot.id} · ${defenseStats[snapshot.deployed.find((entry) => entry.id === slot.id)?.kind ?? slot.kind].name}`} position={[0, 2, 0]} />}
          {selectedSlot === slot.id && slot.kind === 'guard' && !snapshot.deployed.some((entry) => entry.id === slot.id) && (
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.96, 3, 40]} /><meshBasicMaterial color="#ffe395" />
            </mesh>
          )}
        </group>
      ))}
      {getGuards(snapshot).map((guard) => (
        <group key={guard.id} position={[guard.position[0], 0, guard.position[1]]}>
          <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[guard.range - 0.035, guard.range, 40]} />
            <meshBasicMaterial color="#71cfda" transparent opacity={0.55} />
          </mesh>
          <GuardModel scene={guardModel.scene} animations={guardModel.animations}
            stateRef={stateRef} guardId={guard.id} animationEnabled={animateGuards} />
          {guard.kind === 'crowd' && <>
            <Box position={[0.43, 0.55, 0]} size={[0.3, 0.9, 0.3]} color="#406d70" />
            {[-0.1, 0, 0.1].map((offset) => (
              <Box key={offset} position={[0.43 + offset, 1.07, 0]} size={[0.065, 0.18, 0.1]} color="#9ae0d3" />
            ))}
            <Label text={`${guard.id} · Grupos`} position={[0, 2.1, 0]} width={3.5} />
          </>}
        </group>
      ))}
      {getBarriers(snapshot).map((barrier) => (
        <Barrier key={barrier.route} x={barrier.position[0]} z={barrier.position[1]} />
      ))}
      {routeOptions.map(({ id, name }) => {
        const [x, z] = routes[id]![0]!;
        return (
          <group key={id} position={[x, 0.15, z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => {
              if (snapshot.mode !== 'attack' || !selectable || tool !== 'place' || event.delta > 8) return;
              event.stopPropagation();
              onRoute(id);
            }}>
              <circleGeometry args={[1.4, 24]} />
              <meshBasicMaterial color={snapshot.mode === 'attack' && route === id ? '#ffe395' : '#77c9cd'} />
            </mesh>
            <Label text={`ENTRADA ${name}`} position={[0, 1.8, 0]} />
          </group>
        );
      })}
    </>
  );
}
