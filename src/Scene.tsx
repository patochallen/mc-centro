import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import {
  CanvasTexture, Color, InstancedMesh, MOUSE, Object3D, OrthographicCamera,
  MeshStandardMaterial, PerspectiveCamera, Shape, SkinnedMesh, TOUCH, Vector2, Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { cityBuildings, citySize, citySurfaces, osmTrafficSignalPosition, pads, pointOnRoute, routes, summarizeFrames } from './prototype';
import type { AnimationClip, Group } from 'three';
import type { BenchmarkResult, CameraAction, CameraMode, Point, Tool } from './prototype';
import { createGuardAnimator, prepareGuardModel } from './guardModel';
import type { GameState } from './game';

type SceneProps = {
  mode: CameraMode;
  tool: Tool;
  command: { id: number; action: CameraAction };
  selected: string | null;
  placed: readonly string[];
  moving: boolean;
  quality: 'low' | 'standard';
  benchmarkId: number;
  locked: boolean;
  onSelect: (id: string) => void;
  onReady: () => void;
  onProgress: (seconds: number) => void;
  onResult: (result: BenchmarkResult) => void;
  onBenchmarkInterrupted: () => void;
  cityRef: RefObject<Group | null>;
};

export function Cameras({ mode, tool, command }: Pick<SceneProps, 'mode' | 'tool' | 'command'>) {
  const { set, size, gl } = useThree();
  const cameras = useMemo(() => ({
    orthographic: new OrthographicCamera(),
    perspective: new PerspectiveCamera(40, 1, 0.1, 160),
  }), []);
  const controls = useRef<OrbitControls | null>(null);
  const appliedCommand = useRef(command.id);
  const camera = cameras[mode];

  useLayoutEffect(() => {
    camera.position.set(32, 42, 32);
    camera.lookAt(0, 3, 0);
    set({ camera });
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.target.set(0, 3, 0);
    orbit.update();
    orbit.enableDamping = true;
    orbit.minDistance = 20;
    orbit.maxDistance = 100;
    orbit.minPolarAngle = Math.PI / 8;
    orbit.maxPolarAngle = Math.PI / 2.6;
    orbit.minZoom = 5;
    orbit.maxZoom = 70;
    orbit.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE };
    orbit.touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE };
    controls.current = orbit;
    return () => {
      orbit.dispose();
      controls.current = null;
    };
  }, [camera, gl, set]);

  useLayoutEffect(() => {
    if (camera instanceof OrthographicCamera) {
      camera.left = -size.width / 2;
      camera.right = size.width / 2;
      camera.top = size.height / 2;
      camera.bottom = -size.height / 2;
      camera.near = 0.1;
      camera.far = 160;
      camera.zoom = Math.min(size.width / 84, size.height / 64);
    } else {
      camera.aspect = size.width / size.height;
    }
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    if (controls.current) controls.current.enabled = tool === 'navigate';
  }, [tool, camera]);

  useEffect(() => {
    if (appliedCommand.current === command.id) return;
    appliedCommand.current = command.id;
    const orbit = controls.current;
    if (!orbit) return;
    const { action } = command;
    if (action === 'home') {
      orbit.target.set(0, 3, 0);
      camera.position.set(32, 42, 32);
      if (camera instanceof OrthographicCamera) camera.zoom = Math.min(size.width / 84, size.height / 64);
    } else if (action === 'left' || action === 'right') {
      camera.position.sub(orbit.target)
        .applyAxisAngle(new Vector3(0, 1, 0), action === 'left' ? Math.PI / 8 : -Math.PI / 8)
        .add(orbit.target);
    } else {
      const factor = action === 'zoom-in' ? 1.25 : 0.8;
      if (camera instanceof OrthographicCamera) {
        camera.zoom = Math.max(orbit.minZoom, Math.min(orbit.maxZoom, camera.zoom * factor));
      } else {
        const offset = camera.position.clone().sub(orbit.target);
        offset.setLength(Math.max(orbit.minDistance, Math.min(orbit.maxDistance, offset.length() / factor)));
        camera.position.copy(orbit.target).add(offset);
      }
    }
    camera.updateProjectionMatrix();
    orbit.update();
  }, [command, camera, size]);

  useFrame(() => controls.current?.update());
  return null;
}

export function Box({ position, size, color }: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

export function MapLabel({ text, position, width = 6 }: {
  text: string; position: [number, number, number]; width?: number;
}) {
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
    context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 24);
    return new CanvasTexture(canvas);
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite name={text} position={position} scale={[width, width * 96 / 512, 1]}>
    <spriteMaterial map={texture} depthTest={false} />
  </sprite>;
}

function footprintShape(footprint: readonly Point[]) {
  return new Shape(footprint.map(([x, z]) => new Vector2(x, -z)));
}

function GroundSurface({ surface }: { surface: typeof citySurfaces[number] }) {
  const shape = useMemo(() => footprintShape(surface.footprint), [surface]);
  const elevation = surface.kind === 'road' ? 0.025 : surface.kind === 'pavement' ? 0.05 : 0.075;
  return <mesh name={surface.id} position={[0, elevation, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <shapeGeometry args={[shape]} />
    <meshStandardMaterial color={surface.color} roughness={0.95} />
  </mesh>;
}

function GroundLine({ points, width, color, elevation = 0.085 }: {
  points: readonly Point[]; width: number; color: string; elevation?: number;
}) {
  return <group>
    {points.slice(1).map(([x, z], index) => {
      const [fromX, fromZ] = points[index]!;
      return <mesh key={index} position={[(x + fromX) / 2, elevation, (z + fromZ) / 2]}
        rotation={[0, -Math.atan2(z - fromZ, x - fromX), 0]} receiveShadow>
        <boxGeometry args={[Math.hypot(x - fromX, z - fromZ), 0.015, width]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>;
    })}
  </group>;
}

function CityBuilding({ building }: { building: typeof cityBuildings[number] }) {
  const shape = useMemo(() => footprintShape(building.footprint), [building]);
  const upperMaterial = useMemo(() => new MeshStandardMaterial({
    color: building.color, roughness: 0.95, transparent: true,
  }), [building.color]);
  const direction = useMemo(() => new Vector3(), []);
  const center = useMemo(() => {
    const xs = building.footprint.map(([x]) => x);
    const zs = building.footprint.map(([, z]) => z);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2] as const;
  }, [building]);
  useEffect(() => () => upperMaterial.dispose(), [upperMaterial]);
  useFrame(({ camera }) => {
    camera.getWorldDirection(direction);
    // Only upper floors fade; the street-level objective remains identifiable.
    const foreground = direction.x * center[0] + direction.z * center[1] < 0;
    upperMaterial.opacity = foreground ? 0.18 : 1;
    upperMaterial.depthWrite = !foreground;
  });
  return <group name={building.id}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <extrudeGeometry args={[shape, { depth: 2.8, bevelEnabled: false }]} />
      <meshStandardMaterial color={building.shop ? '#656b70' : building.color} roughness={0.95} />
    </mesh>
    <mesh position={[0, 2.8, 0]} rotation={[-Math.PI / 2, 0, 0]} material={upperMaterial}>
      <extrudeGeometry args={[shape, { depth: building.height - 2.8, bevelEnabled: false }]} />
    </mesh>
    {building.shop && <group>
      <Box position={[-9.5, 2.4, -5.42]} size={[2.9, 0.65, 0.12]} color="#bd443e" />
      <Box position={[-7.92, 2.4, -7.2]} size={[0.12, 0.65, 3.3]} color="#bd443e" />
      {[-10.3, -8.8].map((x) => (
        <Box key={x} position={[x, 1.05, -5.42]} size={[1.2, 1.9, 0.1]} color="#6b929b" />
      ))}
      <MapLabel text="McCentro · planta baja" position={[-9.5, 3.4, -5.3]} width={6} />
    </group>}
  </group>;
}

export function City() {
  return <group name="Escenario">
    <Box position={[0, -0.25, 0]} size={[citySize.width, 0.5, citySize.depth]} color="#d2c9b8" />
    {citySurfaces.map((surface) => <GroundSurface key={surface.id} surface={surface} />)}
    {[-1, 1].map((side) => <group key={side}>
      <GroundLine points={side === -1
        ? [[-3.8, -21], [-4.2, -15], [-4.2, -6]]
        : [[4.5, 3], [5.1, 9], [3.2, 15], [1.5, 21]]}
        width={0.8} color="#b5b6a0" elevation={0.04} />
      {[-18, -14, -10, 10, 14, 18].map((z) => (
        <GroundLine key={z} points={[[side * 5.7, z], [side * 5.7, z + 1.4]]}
          width={0.07} color="#eee6cf" elevation={0.04} />
      ))}
      {[-5.8, 1.5].map((z) => <group key={z}>
        {Array.from({ length: 9 }, (_, index) => (
          <GroundLine key={index} points={[[side * (3.6 + index * 0.55), z],
            [side * (3.6 + index * 0.55), z + 1.05]]}
            width={0.24} color="#f2eddd" />
        ))}
      </group>)}
      {[-15, -12, 12, 15].map((z) => <group key={`tree-${z}`} position={[side * 1.3, 0, z]}>
        <Box position={[0, 1, 0]} size={[0.22, 2, 0.22]} color="#77614e" />
        <mesh position={[0, 2.2, 0]}>
          <icosahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial color="#708769" />
        </mesh>
      </group>)}
    </group>)}
    <GroundLine points={[[-31, -0.7], [-10, -1.5], [10, -0.9], [31, -2.2]]}
      width={0.38} color="#79a78f" elevation={0.04} />
    <GroundLine points={[[0, -19.5], [-0.6, -15], [0.8, -12], [-2.3, -11]]}
      width={0.22} color="#d7cdb8" />
    <GroundLine points={[[1.3, -15.7], [-1.3, -15.7], [3, -11]]}
      width={0.22} color="#d7cdb8" />
    <GroundLine points={[[0.5, 19], [-0.5, 13], [2.6, 11], [-2.5, 9.5]]}
      width={0.22} color="#d7cdb8" />
    {[[-0.1, -8, 2.5], [0.3, 5.2, 2.6]].map(([x, z, radius], index) => (
      <mesh key={index} position={[x!, 0.06, z!]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius!, 40]} />
        <meshStandardMaterial color="#c6bda9" roughness={0.95} />
      </mesh>
    ))}
    <mesh position={[0.3, 0.08, 5.2]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.7, 2.95, 40]} />
      <meshStandardMaterial color="#819567" roughness={0.95} />
    </mesh>
    <Box position={[0, 0.42, 0]} size={[1.8, 0.32, 1.8]} color="#c9c4b7" />
    <mesh name="Obelisco" position={[0, 9.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <cylinderGeometry args={[0.5, 0.78, 17, 4]} />
      <meshStandardMaterial color="#e8e3d6" roughness={0.95} />
    </mesh>
    <mesh name="Punta-Obelisco" position={[0, 18.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.5, 1, 4]} />
      <meshStandardMaterial color="#e8e3d6" />
    </mesh>
    {cityBuildings.map((building) => <CityBuilding key={building.id} building={building} />)}
    <group name="OSM-semaforo-180512987" position={[osmTrafficSignalPosition[0], 0, osmTrafficSignalPosition[1]]}>
      <Box position={[0, 1.3, 0]} size={[0.12, 2.6, 0.12]} color="#53605c" />
      <Box position={[0, 2.3, 0.1]} size={[0.32, 0.8, 0.24]} color="#263330" />
      {['#bf6659', '#c4a65d', '#6b9977'].map((color, index) => (
        <Box key={color} position={[0, 2.55 - index * 0.25, 0.23]}
          size={[0.15, 0.15, 0.025]} color={color} />
      ))}
    </group>
    <MapLabel text="AV. CORRIENTES" position={[20, 0.8, -4]} width={6} />
    <MapLabel text="AV. 9 DE JULIO" position={[7, 0.8, 18]} width={6} />
    <MapLabel text="© OpenStreetMap contributors" position={[21, 0.8, 23]} width={6} />
  </group>;
}

export function Routes() {
  return (
    <group>
      {routes.flatMap((route, routeIndex) => Array.from({ length: 25 }, (_, index) => {
        const [x, z] = pointOnRoute(route, index / 24);
        return (
          <mesh key={`${routeIndex}-${index}`} position={[x, 0.1, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.13, 8]} />
            <meshBasicMaterial color={['#ffd27c', '#7cdddd', '#d6afff'][routeIndex]!} />
          </mesh>
        );
      }))}
    </group>
  );
}

function People({ moving }: { moving: boolean }) {
  const bodies = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const elapsed = useRef(0);
  const skipNextFrame = useRef(true);
  const colors = useMemo(() => ['#e6ac60', '#66bdc5', '#a88bd4'].map((color) => new Color(color)), []);

  useEffect(() => {
    skipNextFrame.current = true;
  }, [moving]);

  useFrame((_, delta) => {
    if (!bodies.current || !heads.current) return;
    if (moving && !skipNextFrame.current) elapsed.current += delta;
    skipNextFrame.current = false;
    for (let index = 0; index < 80; index++) {
      const lane = index % routes.length;
      const route = routes[lane]!;
      const progress = (index / 80 + elapsed.current / 35) % 1;
      const [x, z] = pointOnRoute(route, progress);
      dummy.position.set(x + ((index % 5) - 2) * 0.18, 0.62, z);
      dummy.updateMatrix();
      bodies.current.setMatrixAt(index, dummy.matrix);
      bodies.current.setColorAt(index, colors[lane]!);
      dummy.position.y = 1.13;
      dummy.updateMatrix();
      heads.current.setMatrixAt(index, dummy.matrix);
    }
    bodies.current.instanceMatrix.needsUpdate = true;
    if (bodies.current.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    heads.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, 80]} frustumCulled={false} castShadow>
        <capsuleGeometry args={[0.16, 0.4, 2, 5]} />
        <meshStandardMaterial />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, 80]} frustumCulled={false}>
        <sphereGeometry args={[0.18, 6, 4]} />
        <meshStandardMaterial color="#edc5a3" />
      </instancedMesh>
    </group>
  );
}

export function Barrier({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box position={[0, 0.55, 0]} size={[1.6, 0.65, 0.16]} color="#f1bd60" />
      {[-0.45, 0, 0.45].map((offset) => (
        <Box key={offset} position={[offset, 0.55, 0.1]} size={[0.12, 0.5, 0.03]} color="#394850" />
      ))}
      {[-0.65, 0.65].map((offset) => (
        <Box key={offset} position={[offset, 0.3, 0]} size={[0.12, 0.6, 0.6]} color="#46575e" />
      ))}
    </group>
  );
}

export function GuardModel({ scene, animations, stateRef, guardId, animationEnabled }: {
  scene: Group; animations: readonly AnimationClip[]; stateRef: RefObject<GameState>;
  guardId: string; animationEnabled: boolean;
}) {
  const model = useMemo(() => prepareGuardModel(scene), [scene]);
  const animator = useMemo(() => createGuardAnimator(model, animations), [model, animations]);
  useFrame((_, seconds) => animator.update(stateRef.current, guardId, seconds, animationEnabled));
  useEffect(() => {
    animator.reset();
    return () => {
      animator.dispose();
      model.traverse((node) => {
        if (node instanceof SkinnedMesh) node.skeleton.dispose();
      });
    };
  }, [model, animator]);
  return <primitive object={model} dispose={null} />;
}

function Placement({ selected, placed, tool, locked, onSelect }: Pick<SceneProps, 'selected' | 'placed' | 'tool' | 'locked' | 'onSelect'>) {
  const select = (id: string, event: ThreeEvent<MouseEvent>) => {
    if (locked || tool !== 'place' || event.delta > 8) return;
    event.stopPropagation();
    onSelect(id);
  };
  return (
    <group>
      {pads.map(({ id, position: [x, z] }) => (
        <group key={id} position={[x, 0.12, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => select(id, event)}>
            <circleGeometry args={[1, 24]} />
            <meshStandardMaterial color={selected === id ? '#ffe395' : placed.includes(id) ? '#557775' : '#358e99'}
              transparent opacity={0.75} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1, 1.08, 24]} />
            <meshBasicMaterial color={selected === id ? '#fff2c6' : '#c7f5ee'} />
          </mesh>
          {placed.includes(id) && <Barrier x={0} z={0} />}
          {selected === id && !placed.includes(id) && (
            <group>
              <Barrier x={0} z={0} />
              <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[2.8, 2.85, 40]} />
                <meshBasicMaterial color="#ffe395" />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

function Benchmark({ benchmarkId, mode, quality, onProgress, onResult, onBenchmarkInterrupted }: Pick<
  SceneProps, 'benchmarkId' | 'mode' | 'quality' | 'onProgress' | 'onResult' | 'onBenchmarkInterrupted'
>) {
  const state = useRef({ id: 0, started: 0, previous: 0, seconds: -1, samples: [] as number[], done: false, width: 0, height: 0 });
  const { gl, size } = useThree();

  useEffect(() => {
    const interrupt = () => {
      if (document.hidden && state.current.id && !state.current.done) {
        state.current.done = true;
        onBenchmarkInterrupted();
      }
    };
    document.addEventListener('visibilitychange', interrupt);
    return () => document.removeEventListener('visibilitychange', interrupt);
  }, [onBenchmarkInterrupted]);

  useFrame(() => {
    if (!benchmarkId) return;
    const now = performance.now();
    if (state.current.id !== benchmarkId) {
      state.current = { id: benchmarkId, started: now, previous: now, seconds: -1, samples: [], done: false, width: size.width, height: size.height };
    }
    const measurement = state.current;
    if (measurement.done) return;
    if (measurement.width !== size.width || measurement.height !== size.height) {
      measurement.done = true;
      onBenchmarkInterrupted();
      return;
    }
    const elapsed = (now - measurement.started) / 1000;
    const frameMs = now - measurement.previous;
    measurement.previous = now;
    if (elapsed >= 5 && frameMs > 0) measurement.samples.push(frameMs);
    const seconds = Math.min(65, Math.floor(elapsed));
    if (seconds !== measurement.seconds) {
      measurement.seconds = seconds;
      onProgress(seconds);
    }
    if (elapsed >= 65) {
      measurement.done = true;
      onResult({
        ...summarizeFrames(measurement.samples),
        camera: mode,
        quality,
        width: size.width,
        height: size.height,
        pixelRatio: gl.getPixelRatio(),
        userAgent: navigator.userAgent,
        measuredSeconds: elapsed - 5,
      });
    }
  });
  return null;
}

export default function Scene(props: SceneProps) {
  const ready = useRef(false);
  useFrame(() => {
    if (!ready.current) {
      ready.current = true;
      props.onReady();
    }
  });
  return (
    <>
      <color attach="background" args={['#a9c5c5']} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[15, 28, 10]} intensity={2.3} castShadow={props.quality === 'standard'}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-25} shadow-camera-right={25}
        shadow-camera-top={25} shadow-camera-bottom={-25} shadow-camera-far={80}
        shadow-bias={-0.001} />
      <Cameras mode={props.mode} tool={props.tool} command={props.command} />
      <group ref={props.cityRef} name="Obelisco-McCentro"><City /></group>
      <Routes />
      <People moving={props.moving} />
      {Array.from({ length: 12 }, (_, index) => (
        <Barrier key={index} x={8 + (index % 6) * 1.25} z={index < 6 ? -3.7 : 0.4} />
      ))}
      <Placement {...props} />
      <Benchmark {...props} />
    </>
  );
}
