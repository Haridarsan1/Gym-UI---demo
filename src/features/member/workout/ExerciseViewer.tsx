import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { Play, Pause, RotateCcw, Eye, Info } from "lucide-react";
import { createAthleticRig, type RigJoints } from "./ProceduralAthleticRig";
import { animateExercise } from "./ExerciseAnimationController";
import { getExerciseMetadata, getRigMuscleKeys } from "./exerciseLibrary";
import { usePrefersReducedMotion } from "@/hooks/motion";

export type CameraViewAngle = "three_quarter" | "front" | "side" | "rear";
export type PlaybackSpeed = 0.5 | 1 | 1.5;

interface ExerciseViewerProps {
  exerciseId: string;
  animationKey?: string;
  cameraAngle?: CameraViewAngle;
  speed?: PlaybackSpeed;
  isPlaying?: boolean;
  isLearningMode?: boolean;
  highlightMuscle?: string | null;
  onAngleChange?: (angle: CameraViewAngle) => void;
  onSpeedChange?: (speed: PlaybackSpeed) => void;
  onPlayToggle?: (playing: boolean) => void;
  className?: string;
  compact?: boolean;
}

const CAMERA_POSITIONS: Record<CameraViewAngle, [number, number, number]> = {
  three_quarter: [2.45, 1.5, 2.75],
  front: [0, 1.35, 3.6],
  side: [3.6, 1.35, 0],
  rear: [0, 1.35, -3.6],
};

const CAMERA_TARGETS: Record<CameraViewAngle, [number, number, number]> = {
  three_quarter: [0, 0.85, 0],
  front: [0, 0.85, 0],
  side: [0, 0.85, 0],
  rear: [0, 0.85, 0],
};

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = (window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))) as WebGLRenderingContext | null;
    // Give the test context back at once: browsers allow only about 16 live contexts, and each viewer that opens makes one.
    if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function ExerciseViewer({
  exerciseId,
  animationKey,
  cameraAngle = "three_quarter",
  speed = 1,
  isPlaying: controlledIsPlaying,
  isLearningMode = true,
  highlightMuscle,
  onAngleChange,
  onSpeedChange,
  onPlayToggle,
  className = "",
  compact = false,
}: ExerciseViewerProps) {
  const meta = getExerciseMetadata(exerciseId);
  const animKey = animationKey ?? meta.animationKey;
  const isUnsupported = animKey === "unsupported";
  const prefersReducedMotion = usePrefersReducedMotion();

  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(() => detectWebGL());
  const [sceneVersion, setSceneVersion] = useState(0);
  const [internalPlaying, setInternalPlaying] = useState(() => !prefersReducedMotion);
  const [internalSpeed, setInternalSpeed] = useState<PlaybackSpeed>(speed);
  const [internalAngle, setInternalAngle] = useState<CameraViewAngle>(cameraAngle);
  const [activeHighlight, setActiveHighlight] = useState<string | null>(highlightMuscle ?? null);

  const isPlaying = controlledIsPlaying !== undefined ? controlledIsPlaying : internalPlaying;
  const currentSpeed = speed ?? internalSpeed;
  const currentAngle = cameraAngle ?? internalAngle;

  useEffect(() => {
    if (cameraAngle) setInternalAngle(cameraAngle);
  }, [cameraAngle]);

  useEffect(() => {
    if (speed) setInternalSpeed(speed);
  }, [speed]);

  useEffect(() => {
    if (highlightMuscle !== undefined) setActiveHighlight(highlightMuscle);
  }, [highlightMuscle]);

  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    joints: RigJoints;
    resetPose: () => void;
    elapsed: number;
    animFrameId: number;
    orbitAngleX: number;
    orbitAngleY: number;
    isDragging: boolean;
    lastMouseX: number;
    lastMouseY: number;
  } | null>(null);

  // Initialize Three.js scene
  useEffect(() => {
    if (!webglSupported || isUnsupported) return;
    const container = canvasContainerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 300;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);
    } catch {
      setWebglSupported(false);
      return;
    }

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 20);
    const [cx, cy, cz] = CAMERA_POSITIONS[currentAngle];
    camera.position.set(cx, cy, cz);
    const [tx, ty, tz] = CAMERA_TARGETS[currentAngle];
    camera.lookAt(tx, ty, tz);

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0e7ff, 0.7);
    fillLight.position.set(-3, 3, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe4d6, 0.9);
    rimLight.position.set(0, 4, -4);
    scene.add(rimLight);

    const { container: rigContainer, joints, resetPose } = createAthleticRig();
    scene.add(rigContainer);

    const instance = {
      renderer,
      scene,
      camera,
      joints,
      resetPose,
      elapsed: 0,
      animFrameId: 0,
      orbitAngleX: 0,
      orbitAngleY: 0,
      isDragging: false,
      lastMouseX: 0,
      lastMouseY: 0,
    };
    sceneRef.current = instance;
    setSceneVersion((v) => v + 1);

    const onMouseDown = (e: MouseEvent) => {
      if (!isLearningMode) return;
      instance.isDragging = true;
      instance.lastMouseX = e.clientX;
      instance.lastMouseY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!instance.isDragging || !isLearningMode) return;
      const dx = e.clientX - instance.lastMouseX;
      const dy = e.clientY - instance.lastMouseY;
      instance.orbitAngleX += dx * 0.008;
      instance.orbitAngleY = Math.max(-0.5, Math.min(0.6, instance.orbitAngleY + dy * 0.008));
      instance.lastMouseX = e.clientX;
      instance.lastMouseY = e.clientY;
    };
    const onMouseUp = () => {
      instance.isDragging = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!isLearningMode || e.touches.length === 0) return;
      instance.isDragging = true;
      instance.lastMouseX = e.touches[0].clientX;
      instance.lastMouseY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!instance.isDragging || !isLearningMode || e.touches.length === 0) return;
      const dx = e.touches[0].clientX - instance.lastMouseX;
      const dy = e.touches[0].clientY - instance.lastMouseY;
      instance.orbitAngleX += dx * 0.01;
      instance.orbitAngleY = Math.max(-0.5, Math.min(0.6, instance.orbitAngleY + dy * 0.01));
      instance.lastMouseX = e.touches[0].clientX;
      instance.lastMouseY = e.touches[0].clientY;
    };
    const onTouchEnd = () => {
      instance.isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    dom.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      if (newWidth > 0 && newHeight > 0) {
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      }
    });
    resizeObserver.observe(container);

    return () => {
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      dom.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      resizeObserver.disconnect();
      cancelAnimationFrame(instance.animFrameId);
      renderer.dispose();
      // Free the context now rather than at the next garbage collection (browsers keep only about 16 alive), unless the browser already took it back.
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      scene.clear();
      sceneRef.current = null;
    };
  }, [webglSupported, isLearningMode, isUnsupported]);

  // Update Camera position when currentAngle changes
  useEffect(() => {
    if (!sceneRef.current) return;
    const { camera } = sceneRef.current;
    const [cx, cy, cz] = CAMERA_POSITIONS[currentAngle];
    camera.position.set(cx, cy, cz);
    const [tx, ty, tz] = CAMERA_TARGETS[currentAngle];
    camera.lookAt(tx, ty, tz);
    sceneRef.current.orbitAngleX = 0;
    sceneRef.current.orbitAngleY = 0;
  }, [currentAngle, sceneVersion]);

  // Animation Loop — always binds to the latest sceneVersion
  useEffect(() => {
    const s = sceneRef.current;
    if (!s || !webglSupported || isUnsupported) return;

    let prevTime = performance.now();
    let cancelled = false;

    const loop = (currentTime: number) => {
      if (cancelled) return;
      const deltaSec = Math.min(0.1, (currentTime - prevTime) / 1000);
      prevTime = currentTime;

      if (isPlaying) {
        s.elapsed += deltaSec * currentSpeed;
      }

      // Reset pose & clear all muscle emissive highlights before applying current frame
      s.resetPose();
      animateExercise(s.joints, animKey, s.elapsed);

      if (activeHighlight && s.joints.muscleMeshes[activeHighlight]) {
        for (const mesh of s.joints.muscleMeshes[activeHighlight]) {
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.emissive.setHex(0xfc5200);
            mesh.material.emissiveIntensity = 0.55;
          }
        }
      }

      const [baseX, baseY, baseZ] = CAMERA_POSITIONS[currentAngle];
      const dist = Math.sqrt(baseX * baseX + baseZ * baseZ);
      const baseAngle = Math.atan2(baseX, baseZ);
      const finalAngle = baseAngle + s.orbitAngleX;

      s.camera.position.x = Math.sin(finalAngle) * dist;
      s.camera.position.z = Math.cos(finalAngle) * dist;
      s.camera.position.y = baseY + s.orbitAngleY * 1.5;

      const [tx, ty, tz] = CAMERA_TARGETS[currentAngle];
      s.camera.lookAt(tx, ty, tz);

      s.renderer.render(s.scene, s.camera);
      s.animFrameId = requestAnimationFrame(loop);
    };

    s.animFrameId = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      cancelAnimationFrame(s.animFrameId);
    };
  }, [sceneVersion, webglSupported, isUnsupported, isPlaying, currentSpeed, animKey, currentAngle, activeHighlight]);

  const handlePlayToggle = useCallback(() => {
    const next = !isPlaying;
    setInternalPlaying(next);
    onPlayToggle?.(next);
  }, [isPlaying, onPlayToggle]);

  const handleReplay = useCallback(() => {
    if (sceneRef.current) {
      sceneRef.current.elapsed = 0;
    }
  }, []);

  const handleSpeedToggle = useCallback(() => {
    const nextSpeed: PlaybackSpeed = currentSpeed === 1 ? 0.5 : currentSpeed === 0.5 ? 1.5 : 1;
    setInternalSpeed(nextSpeed);
    onSpeedChange?.(nextSpeed);
  }, [currentSpeed, onSpeedChange]);

  const handleAngleSelect = useCallback(
    (angle: CameraViewAngle) => {
      setInternalAngle(angle);
      onAngleChange?.(angle);
    },
    [onAngleChange]
  );

  const highlightableMuscles = getRigMuscleKeys(meta.primaryMuscles, meta.secondaryMuscles);

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-b from-[#FBF8F4] to-[#F1ECF7] dark:from-[#0F1420] dark:to-[#0A0D15] border border-clay-line/80 dark:border-stadium-700 shadow-sm ${className}`}
      style={{ touchAction: isLearningMode && !isUnsupported ? "none" : "auto" }}
    >
      {webglSupported && !isUnsupported ? (
        <div
          ref={canvasContainerRef}
          className={`relative h-full w-full ${isLearningMode ? "cursor-grab active:cursor-grabbing" : ""}`}
          aria-label={`3D exercise demonstration for ${meta.name}`}
          role="img"
        />
      ) : (
        /* Clearly labelled static instructional fallback for unsupported movements or unavailable WebGL */
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ember-100 text-ember-700 dark:bg-ember-950/60 dark:text-ember-300">
            <Info className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base sm:text-lg font-bold text-clay-ink dark:text-white">{meta.name}</h3>
          <p className="mt-1 max-w-sm text-xs sm:text-sm text-clay-muted dark:text-stadium-300">
            {meta.startingPosture} → {meta.endingPosture}
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-stadium-800 px-3 py-1 text-[0.7rem] font-bold text-clay-muted dark:text-stadium-300 border border-clay-line dark:border-stadium-700">
            {isUnsupported
              ? "Static Instructional Guide (3D animation not yet available)"
              : "Static Instructional Guide (WebGL unavailable)"}
          </div>
        </div>
      )}

      {/* Camera angle selector — ONLY shown in learning mode with active 3D */}
      {isLearningMode && webglSupported && !isUnsupported && (
        <div className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full bg-white/85 dark:bg-stadium-900/90 p-1 backdrop-blur-md border border-clay-line dark:border-stadium-700 shadow-xs">
          {(["three_quarter", "front", "side", "rear"] as CameraViewAngle[]).map((ang) => (
            <button
              key={ang}
              type="button"
              onClick={() => handleAngleSelect(ang)}
              className={`rounded-full px-2.5 py-1 text-[0.7rem] font-bold tracking-tight transition-all ${
                currentAngle === ang
                  ? "bg-ember-600 text-white shadow-xs"
                  : "text-clay-muted dark:text-stadium-300 hover:text-clay-ink hover:bg-clay-lavender/50 dark:hover:bg-stadium-800"
              }`}
            >
              {ang === "three_quarter" ? "3/4 View" : ang.charAt(0).toUpperCase() + ang.slice(1)}
            </button>
          ))}
        </div>
      )}

      {/* Floating overlay controls (Bottom) — only when 3D animation is active */}
      {webglSupported && !isUnsupported && (
        <div className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/90 dark:bg-stadium-900/90 px-3 py-2 backdrop-blur-md border border-clay-line dark:border-stadium-700 shadow-sm">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayToggle}
              aria-label={isPlaying ? "Pause demonstration" : "Play demonstration"}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-ember-600 text-white hover:bg-ember-700 active:scale-95 transition-transform"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay exercise sequence"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800 hover:text-clay-ink transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleSpeedToggle}
              aria-label={`Playback speed: ${currentSpeed}x`}
              className="flex h-11 min-w-[2.75rem] items-center justify-center rounded-xl px-2 text-xs font-bold text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800 hover:text-clay-ink transition-colors"
            >
              {currentSpeed}x
            </button>
          </div>

          {isLearningMode && highlightableMuscles.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="hidden sm:inline text-xs font-semibold text-clay-muted dark:text-stadium-400">Highlight:</span>
              {highlightableMuscles.map((m) => {
                const active = activeHighlight === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActiveHighlight(active ? null : m)}
                    className={`rounded-lg px-2 py-1 text-[0.7rem] font-bold capitalize transition-all ${
                      active
                        ? "bg-ember-100 text-ember-700 dark:bg-ember-950/60 dark:text-ember-300 ring-1 ring-ember-500"
                        : "text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {isLearningMode && !compact && webglSupported && !isUnsupported && (
        <div className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[0.68rem] font-medium text-white/90 backdrop-blur-xs">
          <Eye className="h-3 w-3" />
          <span>Drag to orbit</span>
        </div>
      )}
    </div>
  );
}
