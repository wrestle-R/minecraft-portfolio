import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, MeshLambertMaterial, MeshDepthMaterial, RGBADepthPacking } from "three";
import { createVoxelLily } from "../data/lily";

const patches = [
  { position: [2.7, -6, 18.1], scale: .21, rotation: -.45 },
  { position: [3.05, -6, 18.7], scale: .16, rotation: .6 },
  { position: [-2.65, -6, 17.4], scale: .18, rotation: .35 },
  { position: [2.6, -6, 25.6], scale: .17, rotation: -.8 },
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
    const blocks = createVoxelLily();
    const cube = new BoxGeometry();
    const positions = [], normals = [], colors = [], indices = [];
    blocks.forEach(({ position, size, color }, index) => {
      const vertices = cube.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        positions.push(vertices.getX(i) * size + position[0], vertices.getY(i) * size + position[1], vertices.getZ(i) * size + position[2]);
        normals.push(cube.attributes.normal.getX(i), cube.attributes.normal.getY(i), cube.attributes.normal.getZ(i));
        colors.push(...color);
      }
      for (const vertex of cube.index.array) indices.push(vertex + index * vertices.count);
    });
    cube.dispose();
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += .4;
    const plants = patches.map((_, index) => {
      const uniforms = { uTime: { value: 0 }, uPhase: { value: index * 2.1 } };
      const material = swayMaterial(new MeshLambertMaterial({
        vertexColors: true,
      }), uniforms);
      const depth = swayMaterial(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), uniforms);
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
