import CelestialSky from "./CelestialSky";

export default function WorldLighting({ sky }) {
  const { preset, sun, moon, starlight } = sky;
  const direction = sun.altitude > -2 ? sun.direction : moon.direction;
  const moonlight = moon.altitude > 0 ? Math.cos(moon.phaseAngle / 2) ** 2 * starlight * 0.6 : 0;
  return (
    <>
      <color attach="background" args={[preset.sky]} />
      <fog attach="fog" args={[preset.fog, 42, 100]} />
      <CelestialSky sky={sky} />
      {/* Shallow voxel clouds: broad tops, stepped outlines, shaded undersides. */}
      {[
        [-29, 29, -22, 12, 8], [-19, 29, -26, 8, 5], [-35, 29, -15, 8, 6],
        [22, 32, -30, 14, 7], [32, 32, -25, 9, 9], [16, 32, -27, 6, 5],
        [-7, 35, -48, 13, 8], [3, 35, -46, 10, 5],
        [30, 30, 10, 10, 7], [-32, 32, 14, 13, 8],
      ].map(([x, y, z, w, d], index) => (
        <mesh key={index} position={[x, y, z]}>
          <boxGeometry args={[w, 1.1, d]} />
          <meshStandardMaterial
            color={preset.cloud}
            emissive="#293650"
            emissiveIntensity={starlight * 0.65}
            roughness={1}
          />
        </mesh>
      ))}
      <hemisphereLight
        args={[preset.ambientSky, preset.ground, preset.ambient]}
      />
      <directionalLight
        position={[0, 10, 20]}
        color={preset.sun}
        intensity={preset.ambient * 0.3}
      />
      <directionalLight
        position={direction.map(value => value * 40)}
        color={preset.sun}
        intensity={preset.sunPower || moonlight}
        castShadow={preset.sunPower > 0.08 || moonlight > 0.08}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-19}
        shadow-camera-right={19}
        shadow-camera-top={18}
        shadow-camera-bottom={-19}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0003}
        shadow-normalBias={0.035}
        shadow-radius={3}
      />
      <pointLight
        position={[0, 4.7, 4.7]}
        color="#ffc273"
        intensity={preset.lampPower}
        distance={17}
        decay={2}
      />
      {[-3.5, 3.5].flatMap((x) =>
        [
          [0.91, 5.25],
          [-0.59, 8.25],
          [-2.09, 11.25],
          [-3.59, 14.25],
        ].map(([y, z], row) => (
          <pointLight
            key={`${x}-${z}`}
            position={[x, y, z]}
            color={row % 2 ? "#75d5ef" : "#ffce91"}
            intensity={preset.lampPower * (row % 2 ? 0.16 : 0.32)}
            distance={8}
            decay={2}
          />
        )),
      )}
      {[-4, -14, -24].map((z) => (
        <pointLight
          key={z}
          position={[0, 3.5, z]}
          color="#ffd09a"
          intensity={28}
          distance={14}
          decay={2}
        />
      ))}
    </>
  );
}
