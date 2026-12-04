import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, MeshDepthMaterial, DoubleSide, RGBADepthPacking } from "three";
import { createLily } from "../data/lily";

const patches = [
  { position: [3.3, -6, 17.6], scale: 0.28, rotation: -0.28 },
  { position: [-3.1, -6, 18.4], scale: 0.24, rotation: 0.5 },
  { position: [2.6, -6, 25.6], scale: 0.25, rotation: -0.65 },
];

// The same rooted bend is used by the visible surface and its shadow pass.
const wind = `
  float height = max(0., position.y);
  transformed.x += height * height * .012 * sin(uTime * .55 + uPhase);
  transformed.z += height * height * .007 * sin(uTime * .83 + position.y * .7 + uPhase);
`;
function swayMaterial(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "uniform float uTime, uPhase;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + wind);
  };
  material.customProgramCacheKey = () => "snow-lily-wind-v1";
  return material;
}

export default function SnowLilies() {
  const invalidate = useThree((state) => state.invalidate);
  const reduced = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const resources = useMemo(() => {
    const lily = createLily();
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(lily.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(lily.colors, 3));
    geometry.setIndex(lily.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += .4;
    const plants = patches.map((_, index) => {
      const uniforms = { uTime: { value: 0 }, uPhase: { value: index * 2.1 } };
      const material = swayMaterial(new MeshPhysicalMaterial({
        vertexColors: true,
        side: DoubleSide,
        roughness: .64,
        metalness: 0,
        sheen: .3,
        sheenRoughness: .7,
        clearcoat: .06,
        clearcoatRoughness: .55,
      }), uniforms);
      const depth = swayMaterial(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), uniforms);
      return { uniforms, material, depth };
    });
    return { geometry, plants };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { reduced.current = query.matches; invalidate(); };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [invalidate]);
  useEffect(() => () => {
    resources.geometry.dispose();
    resources.plants.forEach(({material, depth}) => { material.dispose(); depth.dispose(); });
  }, [resources]);

  useFrame(({ camera }, delta) => {
    const nearby = camera.position.z > -12;
    if (!reduced.current && nearby) {
      resources.plants.forEach(({uniforms}) => { uniforms.uTime.value += Math.min(delta, .05); });
      invalidate();
    }
  });

  return <group name="Snow lilies">
    {patches.map((patch, index) => <group
      key={index}
      name={`Snow lily ${index + 1}`}
      position={patch.position}
      scale={patch.scale}
      rotation={[0, patch.rotation, 0]}
      dispose={null}
    >
      <mesh
        geometry={resources.geometry}
        material={resources.plants[index].material}
        customDepthMaterial={resources.plants[index].depth}
        castShadow
        receiveShadow
      />
    </group>)}
  </group>;
}
