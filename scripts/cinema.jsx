import React, { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import Keyboard3D from "../src/components/three/Keyboard3D";

import { products } from "../src/mocks/data";
import { configure, fromPreset } from "../src/lib/studio";
const product = products.find((p) => p.id === "nhom");
const config = configure(fromPreset(product));
function Shoot() {
  const stack = useRef();
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const env = new RoomEnvironment();
    scene.environment = new T.PMREMGenerator(gl).fromScene(env).texture;
    scene.environmentIntensity = 0.32;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.03;
    const out = document.createElement("canvas");
    const w = (out.width = 1440),
      h = (out.height = 1080);
    const ctx = out.getContext("2d");
    const layers = stack.current.children;
    // Model the lower switch housing and the two brass contacts for the close-up.
    const switches = stack.current.getObjectByName("switches");
    const bases = switches.children[0];
    bases.material.color.set("#393633");
    const matrix = new T.Matrix4();
    for (const offset of [-0.17, 0.17]) {
      const pins = new T.InstancedMesh(
        new T.CylinderGeometry(0.028, 0.018, 0.22, 8),
        new T.MeshStandardMaterial({
          color: "#dba64e",
          metalness: 0.64,
          roughness: 0.3,
        }),
        bases.count,
      );
      for (let i = 0; i < bases.count; i++) {
        bases.getMatrixAt(i, matrix);
        matrix.elements[12] += offset;
        matrix.elements[13] -= 0.28;
        pins.setMatrixAt(i, matrix);
      }
      switches.add(pins);
    }
    layers[1].children[0].material.color.set("#86ab96");
    layers[3].children[0].material.color.set("#928c83");
    for (const layer of layers)
      layer.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.castShadow = mesh.receiveShadow = true;
        const mat = mesh.material;
        const patch = mat.onBeforeCompile;
        const brushed = ["case", "plate"].includes(layer.name);
        mat.customProgramCacheKey = () => layer.name + !!mat.map;
        mat.onBeforeCompile = function (shader, ...args) {
          patch.call(this, shader, ...args);
          shader.vertexShader =
            "varying vec3 grainPos;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\ngrainPos=position;",
            );
          shader.fragmentShader =
            "varying vec3 grainPos;\n" +
            shader.fragmentShader.replace(
              "#include <color_fragment>",
              `#include <color_fragment>
vec3 seed=fract(floor(grainPos*vec3(${brushed ? "4.,200.,192." : "120."}))*0.1031);
seed+=dot(seed,seed.yzx+33.33);
diffuseColor.rgb*=.93+.14*fract((seed.x+seed.y)*seed.z);`,
            );
        };
      });
    window.shoot = (i, orbit) => {
      const p = orbit ? 0 : i / 96;
      const gaps = [0.53, 0.35, 0.17, 0].map(
        (start) => 2.96 * T.MathUtils.smoothstep(p, start, start + 0.47),
      );
      const lift = gaps.reduce((a, b) => a + b) / 2;
      let y = -lift;
      layers.forEach((layer, j) => {
        layer.position.y = y;
        y += gaps[j] || 0;
      });
      const angle = orbit ? ((24 - i) * Math.PI) / 60 : 0,
        elevation = orbit
          ? 0.82 -
            0.15 * Math.abs((24 - i) / 24) +
            0.74 * (1 - T.MathUtils.smoothstep(Math.abs(i - 24), 0, 9))
          : 0.82;
      const half = orbit
        ? 9.85
        : 9.85 + 2.1 * T.MathUtils.smoothstep(p, 0.08, 1);
      Object.assign(camera, {
        left: -half,
        right: half,
        top: half * 0.75,
        bottom: -half * 0.75,
      });
      camera.position.setFromSphericalCoords(
        40,
        Math.PI / 2 - elevation,
        -angle,
      );
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      gl.render(scene, camera);
      ctx.fillStyle = "#f4efe6";
      ctx.fillRect(0, 0, w, h);
      for (const blur of [37, 12]) {
        ctx.filter = "blur(" + blur + "px)";
        ctx.fillStyle = blur === 31 ? "#39261477" : "#25160666";
        ctx.beginPath();
        for (const [x, z] of [
          [-8, -3],
          [8, -3],
          [8, 3],
          [-8, 3],
        ]) {
          const v = new T.Vector3(x + 0.16, -lift - 1.03, z + 0.24).project(
            camera,
          );
          ctx.lineTo(((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2);
        }
        ctx.fill();
      }
      ctx.filter = "none";
      ctx.drawImage(gl.domElement, 0, 0, w, h);
      const edge = document.createElement("canvas");
      edge.width = w;
      edge.height = h;
      const c = edge.getContext("2d");
      c.filter = "blur(1.6px)";
      c.drawImage(out, 0, 0);
      c.filter = "none";
      c.globalCompositeOperation = "destination-in";
      const mask = c.createRadialGradient(w / 2, h / 2, 330, w / 2, h / 2, 760);
      mask.addColorStop(0, "transparent");
      mask.addColorStop(1, "#0009");
      c.fillStyle = mask;
      c.fillRect(0, 0, w, h);
      ctx.drawImage(edge, 0, 0);
      const output = orbit ? document.createElement("canvas") : out;
      if (orbit) {
        output.width = 960;
        output.height = 720;
        const scaled = output.getContext("2d");
        scaled.imageSmoothingQuality = "high";
        scaled.drawImage(out, 0, 0, output.width, output.height);
      }
      let q = orbit ? 0.76 : 0.85,
        data;
      do {
        data = output.toDataURL("image/webp", q);
        q -= 0.04;
      } while (data.length > 158000 && q > 0.45);
      return data;
    };
  }, [camera, gl, scene]);
  return (
    <>
      <hemisphereLight intensity={0.24} />
      <directionalLight
        position={[-8, 14, -6]}
        intensity={2.45}
        color="#fff2df"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-normalBias={0.018}
        shadow-radius={4}
      />
      <directionalLight position={[8, 4, 3]} intensity={0.56} color="#dfedff" />
      <Keyboard3D stack={stack} config={config} />
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <Canvas
    orthographic
    shadows
    frameloop="never"
    dpr={1}
    gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
  >
    <Shoot />
  </Canvas>,
);
