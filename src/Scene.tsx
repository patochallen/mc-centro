import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import {
  CanvasTexture, Color, InstancedMesh, MOUSE, Object3D, OrthographicCamera,
  PerspectiveCamera, TOUCH, Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { pads, pointOnRoute, routes, summarizeFrames } from './prototype';
import type { BenchmarkResult, CameraAction, CameraMode, Tool } from './prototype';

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
    camera.position.set(32, 38, 32);
    camera.lookAt(0, 0, 0);
    set({ camera });
    const orbit = new OrbitControls(camera, gl.domElement);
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
      camera.zoom = Math.min(size.width, size.height) / 44;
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
      orbit.target.set(0, 0, 0);
      camera.position.set(32, 38, 32);
      if (camera instanceof OrthographicCamera) camera.zoom = Math.min(size.width, size.height) / 44;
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
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    return new CanvasTexture(canvas);
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={position} scale={[width, width * 96 / 512, 1]}>
    <spriteMaterial map={texture} depthTest={false} />
  </sprite>;
}

export function City() {
  return (
    <group>
      <Box position={[0, -0.25, 0]} size={[38, 0.5, 38]} color="#bdc7ba" />
      <Box position={[0, 0.015, 0]} size={[10, 0.05, 38]} color="#394850" />
      <Box position={[0, 0.025, 0]} size={[38, 0.05, 7]} color="#394850" />
      {[-1, 1].map((side) => (
        <group key={`curb-${side}`}>
          <Box position={[side * 5.2, 0.065, 12]} size={[0.3, 0.12, 14]} color="#e0d6ba" />
          <Box position={[side * 5.2, 0.065, -12]} size={[0.3, 0.12, 14]} color="#e0d6ba" />
          <Box position={[side * 12.5, 0.065, 3.45]} size={[13, 0.12, 0.25]} color="#e0d6ba" />
          <Box position={[side * 12.5, 0.065, -3.45]} size={[13, 0.12, 0.25]} color="#e0d6ba" />
        </group>
      ))}
      {[-13, -9, 9, 13].map((z) => (
        <group key={z}>
          <Box position={[-2.6, 0.06, z]} size={[0.12, 0.03, 2]} color="#eef2d7" />
          <Box position={[2.6, 0.06, z]} size={[0.12, 0.03, 2]} color="#eef2d7" />
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          {Array.from({ length: 7 }, (_, index) => (
            <Box key={index} position={[(index - 3) * 0.6, 0.065, side * 6]}
              size={[0.3, 0.03, 1.6]} color="#f0eed9" />
          ))}
        </group>
      ))}
      <Box position={[0, 0.15, 0]} size={[3.6, 0.3, 6.5]} color="#83a87a" />
      <Box position={[0, 0.45, 0]} size={[2.2, 0.6, 2.2]} color="#e4dcc8" />
      <Box position={[0, 0.85, 0]} size={[1.7, 0.2, 1.7]} color="#f4ead4" />
      <mesh position={[0, 5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <cylinderGeometry args={[0.63, 0.88, 8.5, 4]} />
        <meshStandardMaterial color="#eee5d2" roughness={0.95} />
      </mesh>
      <Box position={[0, 1.3, 0.62]} size={[0.3, 0.6, 0.04]} color="#657477" />
      <Box position={[0, 2.1, 0.61]} size={[0.48, 0.12, 0.04]} color="#b3a58d" />
      <mesh position={[0, 9.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.63, 1, 4]} />
        <meshStandardMaterial color="#eee5d2" />
      </mesh>
      <Box position={[11, 1.75, -8]} size={[8, 3.5, 5]} color="#c7b7a1" />
      <Box position={[11, 3.6, -8]} size={[8.4, 0.35, 5.4]} color="#30464c" />
      <Box position={[11, 3.85, -8]} size={[7.5, 0.18, 4.5]} color="#647679" />
      <Box position={[11, 2.2, -5.05]} size={[8.15, 0.18, 0.9]} color="#e6c89c" />
      <Box position={[11, 2.7, -5.45]} size={[8, 0.7, 0.16]} color="#bd443e" />
      {[8.5, 11, 13.5].map((x) => (
        <Box key={x} position={[x, 1.25, -5.45]} size={[1.7, 1.8, 0.12]} color="#6b929b" />
      ))}
      <Box position={[11, 2.72, -5.32]} size={[2.3, 0.13, 0.05]} color="#f5cd69" />
      {[7.4, 9.8, 12.2, 14.6].map((x) => (
        <Box key={`shop-post-${x}`} position={[x, 1.2, -5.35]} size={[0.12, 2.1, 0.12]} color="#f2dfb9" />
      ))}
      <Box position={[11, 0.25, -5.1]} size={[1.2, 0.5, 0.8]} color="#f0d7ae" />
      <MapLabel text="McDonald's · local objetivo" position={[11, 4.8, -8]} width={7} />
      {[[-12, -11], [-12, 11], [12, 13]].map(([x, z], index) => (
        <group key={index}>
          <Box position={[x!, 2.5 + index, z!]} size={[7, 5 + index * 2, 7]} color={['#879f9e', '#a5a2ac', '#a9927e'][index]!} />
          <Box position={[x!, 5.15 + index * 2, z!]} size={[7.4, 0.3, 7.4]} color="#52636a" />
          {[0, 1, 2].map((window) => (
            <group key={window}>
              {[1.7, 3.8].map((y) => (
                <group key={y}>
                  <Box position={[x! - 2 + window * 2, y, z! + 3.55]} size={[1.25, 1.45, 0.08]} color="#eadfc9" />
                  <Box position={[x! - 2 + window * 2, y, z! + 3.61]} size={[1, 1.2, 0.08]} color="#7b9ca4" />
                </group>
              ))}
            </group>
          ))}
          <Box position={[x!, 0.35, z! + 3.55]} size={[7.2, 0.45, 0.3]} color="#dacdb6" />
          <Box position={[x!, 4.95, z! + 3.55]} size={[7.2, 0.2, 0.25]} color="#eadfc9" />
        </group>
      ))}
      {[[-6.3, 5.1], [5.9, -6.1]].map(([x, z], index) => (
        <group key={`street-${index}`} position={[x!, 0, z!]}>
          <Box position={[0, 1.5, 0]} size={[0.13, 3, 0.13]} color="#40575c" />
          <Box position={[0.4, 3, 0]} size={[0.9, 0.15, 0.25]} color="#eddfb0" />
          <MapLabel text={index === 0 ? 'AV. CORRIENTES' : 'AV. 9 DE JULIO'} position={[0, 2.4, 0]} width={3.5} />
        </group>
      ))}
      {[[-7, 7], [-7, -8], [16, 4], [-16, 4]].map(([x, z], index) => (
        <group key={index} position={[x!, 0, z!]}>
          <Box position={[0, 0.9, 0]} size={[0.3, 1.8, 0.3]} color="#77614e" />
          <mesh position={[0, 2.2, 0]} castShadow>
            <icosahedronGeometry args={[1.4, 0]} />
            <meshStandardMaterial color="#608d69" />
          </mesh>
        </group>
      ))}
    </group>
  );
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

export function GuardModel() {
  return <group>
    <Box position={[0, 0.68, 0]} size={[0.52, 0.65, 0.42]} color="#355b77" />
    <Box position={[0, 0.62, 0.23]} size={[0.38, 0.45, 0.06]} color="#223d56" />
    <Box position={[0.12, 0.85, 0.27]} size={[0.09, 0.11, 0.03]} color="#f3d48c" />
    {[-1, 1].map((side) => <group key={side}>
      <Box position={[side * 0.14, 0.25, 0]} size={[0.18, 0.5, 0.2]} color="#263c4b" />
      <Box position={[side * 0.14, 0.09, 0.07]} size={[0.22, 0.18, 0.36]} color="#142128" />
      <Box position={[side * 0.35, 0.7, 0.06]} size={[0.16, 0.45, 0.16]} color="#355b77" />
    </group>)}
    <mesh position={[0, 1.18, 0]}><sphereGeometry args={[0.24, 8, 6]} /><meshStandardMaterial color="#edc5a3" /></mesh>
    <Box position={[0, 1.4, 0]} size={[0.5, 0.13, 0.48]} color="#243d56" />
    <Box position={[0, 1.36, 0.23]} size={[0.5, 0.05, 0.2]} color="#142128" />
  </group>;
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
      <City />
      <Routes />
      <People moving={props.moving} />
      {Array.from({ length: 12 }, (_, index) => (
        <Barrier key={index} x={8 + (index % 6) * 1.25} z={index < 6 ? -4.4 : -11.5} />
      ))}
      <Placement {...props} />
      <Benchmark {...props} />
    </>
  );
}
