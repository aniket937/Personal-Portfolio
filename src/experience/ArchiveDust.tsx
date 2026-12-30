import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";
import { useScene } from "./state";
import { view } from "../components/Achievements/view";
export function ArchiveDust() {
  const reduced = useScene((s) => s.reduced);
  const motion = useMemo(() => new T.Vector3(), []);
  const dust = useMemo(() => {
    return Float32Array.from(
      { length: 3300 },
      (_, i) => ((Math.sin(i * 327.43) * 4423.41) % 1) * 2.5,
    );
  }, []);
  const field = useRef<T.Points>(null);
  useFrame(({ size }, dt) => {
    const mobile = size.width / size.height < 0.86;
    const k = 1 - Math.exp(-Math.min(0.08, dt) * 3);
    motion.setX(motion.x + (view.x - motion.x) * k);
    motion.setY(motion.y + (view.y - motion.y) * k);
    if (!reduced) motion.setZ(motion.z + Math.min(dt, 0.075));
    const t = motion.z;
    field.current!.rotation.set(motion.y * 0.026, motion.x * 0.033, t * 0.005);
    field.current!.geometry.setDrawRange(0, mobile ? 380 : 1100);
  });
  return (
    <points ref={field}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dust, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.004}
        transparent
        opacity={0.54}
        color="#bedcff"
        depthWrite={false}
      />
    </points>
  );
}
