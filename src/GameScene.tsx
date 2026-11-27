import { useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Color, InstancedMesh, Object3D, Vector3 } from 'three';
import { Barrier, Box, Cameras, City, Routes } from './Scene';
import { defenseSlots, getBarriers, getGuards, guards, routeOptions, unitStats } from './game';
import type { GameState, RouteId } from './game';
import { pointOnRoute, routes } from './prototype';
import type { CameraAction, Tool } from './prototype';
import { getGameEvent } from './events';

const CAPACITY = 10;

function Label({ text, position }: { text: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo crear una etiqueta del mapa.');
    context.fillStyle = '#142128';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = 'bold 36px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#f4e0a8';
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    return new CanvasTexture(canvas);
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={position} scale={[6, 1.125, 1]}>
      <spriteMaterial map={texture} depthTest={false} />
    </sprite>
  );
}

function Actors({ stateRef }: { stateRef: RefObject<GameState> }) {
  const bodies = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const health = useRef<InstancedMesh>(null);
  const beams = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const colors = useMemo(() => ({
    basic: new Color(unitStats.basic.color),
    resistant: new Color(unitStats.resistant.color),
  }), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  useFrame(() => {
    if (!bodies.current || !heads.current || !health.current || !beams.current) return;
    const state = stateRef.current;
    bodies.current.count = heads.current.count = health.current.count = state.units.length;
    state.units.forEach((unit, index) => {
      const [x, z] = pointOnRoute(routes[unit.route]!, unit.progress);
      const offset = ((unit.id % 3) - 1) * 0.16;
      const scale = unit.kind === 'resistant' ? 1.3 : 1;
      dummy.position.set(x + offset, 0.62 * scale, z);
      dummy.quaternion.identity();
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      bodies.current!.setMatrixAt(index, dummy.matrix);
      bodies.current!.setColorAt(index, colors[unit.kind]);
      dummy.position.y = 1.13 * scale;
      dummy.updateMatrix();
      heads.current!.setMatrixAt(index, dummy.matrix);
      dummy.position.y = 1.55 * scale;
      dummy.scale.set(0.75 * unit.hp / unitStats[unit.kind].hp, 0.07, 0.09);
      dummy.updateMatrix();
      health.current!.setMatrixAt(index, dummy.matrix);
    });
    const activeGuards = getGuards(state);
    beams.current.count = activeGuards.length;
    for (let index = 0; index < activeGuards.length; index++) {
      const guard = activeGuards[index]!;
      const target = state.units.find((unit) => unit.id === state.guardTargets[index]);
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
      beams.current.setMatrixAt(index, dummy.matrix);
    }
    for (const mesh of [bodies.current, heads.current, health.current, beams.current]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, CAPACITY]} frustumCulled={false} castShadow>
        <capsuleGeometry args={[0.16, 0.4, 2, 5]} /><meshStandardMaterial />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <sphereGeometry args={[0.18, 6, 4]} /><meshStandardMaterial color="#edc5a3" />
      </instancedMesh>
      <instancedMesh ref={health} args={[undefined, undefined, CAPACITY]} frustumCulled={false}>
        <boxGeometry /><meshBasicMaterial color="#8bebbb" />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, guards.length]} frustumCulled={false}>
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
};

export default function GameScene({ snapshot, stateRef, command, tool, route, selectable, quality, onRoute, onReady, selectedSlot, onSlot }: Props) {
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
      <Label text="McDonald's · objetivo" position={[11, 5, -8]} />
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
          {selectable && <Label text={`${slot.id} · ${slot.kind === 'guard' ? 'Seguridad' : 'Vallado'}`} position={[0, 2, 0]} />}
          {selectedSlot === slot.id && slot.kind === 'guard' && !snapshot.deployed.includes(slot.id) && (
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
          <Box position={[0, 0.6, 0]} size={[0.5, 0.8, 0.4]} color="#355b77" />
          <mesh position={[0, 1.18, 0]}><sphereGeometry args={[0.21, 6, 4]} /><meshStandardMaterial color="#edc5a3" /></mesh>
          <Box position={[0, 1.36, 0]} size={[0.45, 0.13, 0.45]} color="#243d56" />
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
