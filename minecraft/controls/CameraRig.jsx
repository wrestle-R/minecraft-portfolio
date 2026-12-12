import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Euler, Raycaster, Vector2, Vector3 } from "three";
import { chapterAt, chapters, sampleRail } from "../data/layout";
import { interestsWallPosition } from "../data/exhibitLayout";
import ExplorerAvatar from "../scene/ExplorerAvatar";
import { cameraClearsObstacles, floorAt, moveWalker, placeWalker } from "./navigation";

const lookKeys = ["arrowleft", "arrowright", "arrowup", "arrowdown"];
const walkKeys = ["w", "a", "s", "d"];
const chapterKeys = ["pageup", "pagedown", "home", "end"];
const sprintKey = "q";

const windupMs = 85;
const landingMs = 160;

function startJump(state, onJumpWarning, eyeY) {
  const now = performance.now();
  state.jumpAt = now;
  state.jumpEye = eyeY;
  state.recentJumps = state.recentJumps.filter(time => now - time < 6000);
  state.recentJumps.push(now);
  if (state.recentJumps.length >= 5 && now >= state.nextWarning) {
    state.nextWarning = now + 20000;
    onJumpWarning();
  }
}

export default function CameraRig({
  controller,
  onChapter,
  onReady,
  onFailure,
  onExhibit,
  onJumpWarning,
  onRecordRange,
}) {
  const { camera, gl, scene, size, invalidate } = useThree();
  // React also updates the controls when a dialog closes or input mode changes.
  useEffect(() => { invalidate(); });
  useEffect(() => {
    camera.fov = size.width < 700 ? 73 : 58;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, invalidate]);
  const limbs = useRef([]);
  const torso = useRef(null);
  const neck = useRef(null);
  const grip = useRef(null);
  const avatar = useRef(null);
  const scratch = useRef({
    lastWalker: new Vector3(),
    target: new Vector3(),
    position: new Vector3(),
    euler: new Euler(0, 0, 0, "YXZ"),
    chapter: -1,
    exhibit: -1,
    mode: controller.mode,
    frames: 0,
    stride: 0,
    walkPhase: 0,
    lastStep: 0,
    jumpAt: null,
    landedAt: -Infinity,
    recentJumps: [],
    nextWarning: 0,
  });
  useEffect(() => {
    const canvas = gl.domElement,
      host = canvas.parentElement;
    canvas.setAttribute(
      "aria-label",
      "Interactive block house. Use WASD to explore on desktop and hold Q to sprint. Swipe or use Page Up and Page Down in the guided tour.",
    );
    canvas.tabIndex = 0;
    const look = (dx, dy) => {
      const limit = controller.mode === "tour" ? 0.96 : Infinity;
      const pitchLimit = controller.mode === "tour" ? 0.44 : 1.3;
      controller.yaw = Math.max(-limit, Math.min(limit, controller.yaw - dx * controller.sensitivity));
      controller.pitch = Math.max(-pitchLimit, Math.min(pitchLimit, controller.pitch - dy * controller.sensitivity));
    };
    const reset = () => {
      controller.keys.clear();
      controller.drag = null;
    };
    const wheel = (e) => {
      if (controller.paused) return;
      e.preventDefault();
      if (controller.mode === "tour") {
        invalidate();
        controller.target = Math.max(
          0,
          Math.min(
            1,
            controller.target +
              (e.deltaY *
                (e.deltaMode === 1
                  ? 16
                  : e.deltaMode === 2
                    ? window.innerHeight
                    : 1)) /
                (window.innerHeight * 6),
          ),
        );
      }
    };
    const down = (e) => {
      if (controller.paused || controller.locked || e.button > 0) return;
      canvas.focus({ preventScroll: true });
      controller.moved = false;
      controller.drag = {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        id: e.pointerId,
        touch: e.pointerType === "touch",
      };
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (controller.paused || controller.locked) return;
      const d = controller.drag;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 8)
        controller.moved = true;
      if (d.touch && controller.mode === "tour" && !controller.lookTouch)
        controller.target = Math.max(
          0,
          Math.min(1, controller.target - dy / (window.innerHeight * 3)),
        );
      else look(dx, dy);
      invalidate();
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const lockedMove = (event) => {
      if (document.pointerLockElement === canvas && controller.mode === "explore" && !controller.paused) {
        look(event.movementX, event.movementY);
        invalidate();
      }
    };
    const up = () => {
      controller.drag = null;
    };
    const ray = new Raycaster();
    const cursor = new Vector2();
    const click = (event) => {
      if (controller.mode !== "explore" || controller.paused || (!controller.locked && controller.moved)) return;
      const rect = canvas.getBoundingClientRect();
      if (controller.locked) cursor.set(0, 0);
      else cursor.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(cursor, camera);
      ray.far = controller.thirdPerson ? 7 : 4.6;
      const candidates = [];
      scene.traverseVisible(object => {
        if (object.userData.exhibitAction) candidates.push(object);
      });
      const hit = ray.intersectObjects(candidates, false)[0];
      if (!hit) return;
      const [x, , z] = controller.position;
      if (Math.hypot(hit.point.x - x, hit.point.z - z) > 4.1) return;
      event.stopPropagation();
      hit.object.userData.exhibitAction(hit.point, hit.object);
    };
    const key = (e) => {
      const k = e.key.toLowerCase();
      const movement = walkKeys.includes(k) || lookKeys.includes(k);
      const explore = controller.mode === "explore";
      const ctrlSprint = explore && controller.fullscreenSprint && document.fullscreenElement;
      const modifier = k === sprintKey || k === "shift" || (ctrlSprint && k === "control");
      const bodyShortcut = e.target === document.body && explore && (movement || modifier);
      if (e.defaultPrevented || controller.paused || canvas.closest("[inert]") ||
          (e.target !== canvas && !bodyShortcut)) return;
      if (k === "escape" && controller.locked) { document.exitPointerLock(); return; }
      if (e.altKey || e.metaKey || (e.ctrlKey && !(ctrlSprint && (modifier || walkKeys.includes(k) || k === " ")))) return;
      if (ctrlSprint && e.ctrlKey) controller.keys.add("control");
      if (explore && modifier) {
        e.preventDefault();
        controller.keys.add(k);
        invalidate();
        return;
      }

      if (explore && (k === "r" || /^[1-4]$/.test(k))) {
        if (!e.repeat && scratch.current.nearRecords) {
          e.preventDefault();
          controller.handleRecordKey?.(k);
        }
        return;
      }
      if (explore && (k === "[" || k === "]")) {
        if (!e.repeat) controller.flipJournal?.(k === "]" ? 1 : -1);
        return;
      }
      if (explore && k === "k") {
        if (!e.repeat) controller.kickFootball?.();
        return;
      }
      if (explore && k === "b") {
        if (!e.repeat) controller.resetFootball?.();
        return;
      }
      if (k === "f" && controller.mode === "explore") {
        if (!e.repeat) controller.feedFish?.();
        return;
      }
      if (controller.mode === "explore" && ["v", "-", "=", "+"].includes(k)) {
        e.preventDefault();
        if (k === "v") {
          if (!e.repeat) controller.thirdPerson = !controller.thirdPerson;
        } else {
          const change = k === "-" ? -0.0001 : 0.0001;
          controller.sensitivity = Math.max(0.0004, Math.min(0.002, controller.sensitivity + change));
        }
        invalidate();
        return;
      }

      if (k === " ") {
        e.preventDefault();
        controller.keys.add(k);
        if (!e.repeat && scratch.current.jumpAt === null) startJump(scratch.current, onJumpWarning, controller.position[1]);
        invalidate();
        return;
      }
      const tour = controller.mode === "tour";
      const jump = tour && chapterKeys.includes(k);
      if (!jump && !(explore && movement)) return;
      e.preventDefault();
      e.stopPropagation();
      invalidate();
      if (!jump) {
        controller.keys.add(k);
        return;
      }
      if (e.repeat) return;

      const last = chapters.length - 1;
      let index = chapterAt(controller.target) + (k === "pageup" ? -1 : 1);
      if (k === "home") index = 0;
      if (k === "end") index = last;
      controller.target = chapters[Math.max(0, Math.min(last, index))].progress;
      controller.yaw = 0;
      controller.pitch = 0;
    };
    const keyup = (e) => {
      if (controller.keys.delete(e.key.toLowerCase())) invalidate();
    };
    const lost = (e) => {
      e.preventDefault();
      onFailure(
        "The 3D view lost its graphics connection. Your portfolio is still available below.",
      );
    };
    const wake = () => invalidate();
    document.addEventListener("pointerlockchange", wake);
    document.addEventListener("visibilitychange", wake);
    host.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("click", click);
    document.addEventListener("mousemove", lockedMove);
    canvas.addEventListener("pointercancel", reset);
    document.addEventListener("keydown", key);
    canvas.addEventListener("blur", reset);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      reset();
      document.removeEventListener("pointerlockchange", wake);
      document.removeEventListener("visibilitychange", wake);
      host.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("click", click);
      document.removeEventListener("mousemove", lockedMove);
      canvas.removeEventListener("pointercancel", reset);
      document.removeEventListener("keydown", key);
      canvas.removeEventListener("blur", reset);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [camera, gl, scene, controller, onFailure, onJumpWarning, invalidate]);
  useFrame((state, delta) => {
    const s = scratch.current,
      c = controller;
    if (document.hidden || c.paused) return;
    const dt = Math.min(delta, 0.05),
      alpha = 1 - Math.exp(-7 * dt);
    const crouching = c.mode === "explore" && c.keys.has("shift");
    const sprinting = c.mode === "explore" && !crouching
      && (c.keys.has(sprintKey) || (c.fullscreenSprint && c.keys.has("control")));
    const previousX = s.lastWalker.x, previousZ = s.lastWalker.z;
    const changedMode = s.mode !== c.mode;
    if (changedMode) {
      s.jumpAt = null;
      s.landedAt = -Infinity;
      c.drag = null;
      if (c.mode === "explore") {
        c.saved = c.target;
        c.position = placeWalker(camera.position.toArray()) ?? c.position;
        c.position[1] = (floorAt(c.position[0], c.position[2]) ?? 0) + 1.65;
        s.euler.setFromQuaternion(camera.quaternion, "YXZ");
        c.yaw = s.euler.y;
        c.pitch = s.euler.x;
      } else {
        c.keys.clear();
        c.progress = c.saved;
        c.yaw = 0;
        c.pitch = 0;
      }
      s.mode = c.mode;
    }
    c.yaw +=
      ((c.keys.has("arrowleft") ? 1 : 0) - (c.keys.has("arrowright") ? 1 : 0)) *
      dt;
    c.pitch = Math.max(
      c.mode === "tour" ? -0.44 : -1.3,
      Math.min(
        c.mode === "tour" ? 0.44 : 1.3,
        c.pitch +
          ((c.keys.has("arrowup") ? 1 : 0) -
            (c.keys.has("arrowdown") ? 1 : 0)) *
            dt,
      ),
    );
    if (c.mode === "tour") {
      c.yaw = Math.max(-0.96, Math.min(0.96, c.yaw));
      c.progress += (c.target - c.progress) * alpha;
      if (Math.abs(c.target - c.progress) < 0.0001) c.progress = c.target;
      const pose = sampleRail(c.progress);
      s.position.fromArray(pose.p);
      s.target.fromArray(pose.look);
      camera.position.copy(s.position);
      camera.lookAt(s.target);
      // Yaw around the world's vertical axis so panning keeps the horizon level.
      s.euler.setFromQuaternion(camera.quaternion, "YXZ");
      const portraitOffset = size.width < size.height ? 0.14 * Math.max(0, 1 - c.progress / 0.2) : 0;
      s.euler.x = Math.max(-1.5, Math.min(1.5, s.euler.x + c.pitch - portraitOffset));
      s.euler.y += c.yaw;
      camera.quaternion.setFromEuler(s.euler);
    } else {
      let forward = (c.keys.has("w") ? 1 : 0) - (c.keys.has("s") ? 1 : 0),
        side = (c.keys.has("d") ? 1 : 0) - (c.keys.has("a") ? 1 : 0);
      const length = Math.hypot(forward, side) || 1;
      forward /= length;
      side /= length;
      const speed = crouching ? 1.25 : sprinting ? 3.8 : 2.6;
      c.position = moveWalker(
        c.position,
        (side * Math.cos(c.yaw) - forward * Math.sin(c.yaw)) * dt * speed,
        (-forward * Math.cos(c.yaw) - side * Math.sin(c.yaw)) * dt * speed,
        s.lastWalker.y - 1.65,
        crouching ? 1.44 : undefined,
      );
      camera.position.fromArray(c.position);
      camera.quaternion.setFromEuler(s.euler.set(c.pitch, c.yaw, 0, "YXZ"));
    }
    const now = performance.now();
    const airborneTime = s.jumpAt === null ? 0 : Math.max(0, (now - s.jumpAt - windupMs) / 1000);
    if (s.jumpAt !== null) {
      const elapsed = airborneTime;
      const height = elapsed * (5 - 8 * elapsed);
      const landingHeight = c.mode === "explore" ? camera.position.y - s.jumpEye : 0;
      if (elapsed >= 0.3125 && height <= landingHeight) {
        s.jumpAt = null;
        s.landedAt = now;
        c.playStep?.(camera.position.x, camera.position.z, true);
        s.stride = 0;
        s.lastStep = performance.now();
        if (c.keys.has(" ")) startJump(s, onJumpWarning, c.position[1]);
      } else camera.position.y = (c.mode === "explore" ? s.jumpEye : camera.position.y) + height;
    }
    const distance = Math.hypot(camera.position.x - previousX, camera.position.z - previousZ);
    if (changedMode || !s.frames) s.stride = 0;
    else if (s.jumpAt === null && distance > 0.001) {
      s.stride += distance;
      const now = performance.now();
      if (s.stride >= 0.85 && now - s.lastStep >= 240) {
        c.playStep?.(camera.position.x, camera.position.z);
        s.lastStep = now;
        s.stride = 0;
      }
    }
    s.lastWalker.copy(camera.position);
    if (crouching) camera.position.y -= 0.36;
    const chapter = chapterAt(c.progress);
    const exhibit = chapter === 2 ? Math.min(4, Math.max(0, Math.round((-camera.position.z - 5) / 5))) :
      chapter === 3 ? Math.min(2, Math.max(0, Math.round((-camera.position.z - 15) / 5))) : -1;
    if (s.exhibit !== exhibit) {
      s.exhibit = exhibit;
      onExhibit(exhibit);
    }
    if (s.chapter !== chapter) {
      s.chapter = chapter;
      onChapter(chapter);
    }
    const nearRecords = c.mode === "explore" && c.position[0] > 2.0
      && Math.abs(c.position[2] - interestsWallPosition[2]) < 1.95;
    if (s.nearRecords !== nearRecords) {
      s.nearRecords = nearRecords;
      onRecordRange?.(nearRecords);
    }
    const thirdPerson = c.mode === "explore" && c.thirdPerson;
    avatar.current.visible = !!thirdPerson;
    const kickAge = c.ballKick ? now - c.ballKick.at : Infinity;
    const kicking = kickAge < 440;
    if (thirdPerson) {
      const walking = !changedMode && distance > 0.001 && s.jumpAt === null;
      s.walkPhase = walking ? (s.walkPhase + distance * Math.PI / 0.85) % (2 * Math.PI) : 0;
      const running = walking && sprinting;
      const swing = Math.sin(s.walkPhase) * (crouching ? 0.27 : running ? 0.98 : 0.62);
      const armSwing = running ? swing * 0.5 : swing;
      const tuck = s.jumpAt === null ? 0 : Math.sin(Math.PI * Math.min(1, airborneTime / 0.625));
      const windup = s.jumpAt === null ? 0 : Math.min(1, (now - s.jumpAt) / 45)
        * Math.max(0, 1 - airborneTime / 0.11);
      const impact = Math.max(0, 1 - (now - s.landedAt) / landingMs);
      const bend = Math.max(windup, impact);
      const [leftArm, rightArm, leftLeg, rightLeg, leftKnee, rightKnee] = limbs.current;
      leftLeg.rotation.x = swing * (1 - bend) + 0.2 * tuck + 0.78 * bend;
      rightLeg.rotation.x = -swing * (1 - bend) + 1.18 * tuck + 0.78 * bend;
      leftKnee.rotation.x = -0.99 * tuck - 1.42 * bend;
      rightKnee.rotation.x = -1.1 * tuck - 1.42 * bend;
      if (kicking) {
        const wind = Math.min(1, kickAge / 95);
        const strike = Math.max(0, Math.min(1, (kickAge - 95) / 93));
        const recovery = Math.max(0, (kickAge - 188) / 252);
        const drive = strike * strike * (3 - 2 * strike);
        const settle = 1 - recovery * recovery * (3 - 2 * recovery);
        rightLeg.rotation.x = (-0.65 * wind + 1.83 * drive) * settle;
        rightKnee.rotation.x = (-1.22 * wind + 1.05 * drive) * settle;
        leftLeg.rotation.x *= 0.2;
        leftKnee.rotation.x -= 0.12 * wind * settle;
      }
      rightArm.rotation.x = armSwing + 0.43 * tuck + (crouching ? 0.2 : running ? 0.26 : 0);
      leftArm.rotation.x = -armSwing - 0.16 * tuck;
      const eye = s.lastWalker;
      const lean = crouching ? -0.66 : running ? -0.31 : -0.16 * bend;
      torso.current.position.set(0, crouching ? 11.65 : 12.65, crouching ? 0.25 : 0);
      torso.current.rotation.x = lean;
      neck.current.rotation.x = running ? 0.12 : -lean;
      grip.current.rotation.x = crouching ? 0.45 : 0;

      avatar.current.position.set(eye.x, eye.y - 1.65 - 0.17 * bend, eye.z);
      if (kicking) avatar.current.rotation.y = c.ballKick.yaw;
      else if (changedMode || distance <= 0.001 && s.wasLooking !== c.yaw) avatar.current.rotation.y = c.yaw;
      else if (distance > 0.001) avatar.current.rotation.y = Math.atan2(previousX - eye.x, previousZ - eye.z);

      s.wasLooking = c.yaw;

      // Shorten the camera arm against the same walls and exhibits as the walker.
      const dx = Math.sin(c.yaw), dz = Math.cos(c.yaw);
      const slope = Math.sin(c.pitch);
      let reach = 0;
      let height = camera.position.y;
      for (let i = 1; i <= 19; i++) {
        const step = i * 0.15;
        const x = eye.x + dx * step, z = eye.z + dz * step;
        const floor = floorAt(x, z);
        if (floor === null) break;
        const candidate = Math.max(floor + 0.25, camera.position.y + 0.43 - slope * step);
        const y = z < 0 ? Math.min(4.7, candidate) : candidate;
        if (!cameraClearsObstacles(x, y, z)) break;
        reach = step;
        height = y;
      }
      if (reach < 1.05) avatar.current.visible = false;
      else {
        camera.position.set(eye.x + dx * reach, height, eye.z + dz * reach);
        camera.lookAt(eye.x, eye.y - (crouching ? 0.71 : 0.35), eye.z);
      }
    }
    // Use the final viewpoint, including crouch and the third-person camera arm.
    c.updateRecordListener?.(
      camera.position,
      s.target.set(0, 0, -1).applyQuaternion(camera.quaternion),
      s.position.set(0, 1, 0).applyQuaternion(camera.quaternion),
    );
    s.frames++;
    if (s.frames === 2) onReady();
    const moving = walkKeys.some(key => c.keys.has(key)) || lookKeys.some(key => c.keys.has(key))
      || (c.mode === "tour" && c.progress !== c.target);
    if (moving || s.jumpAt !== null || (thirdPerson && kicking) || (thirdPerson && now - s.landedAt < landingMs) || s.frames === 1) invalidate();
    if (!moving || s.frames % 30 === 0) {
      // Read-only diagnostics for repeatable local verification.
      gl.domElement.dataset.renderStats = JSON.stringify({
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        progress: +c.progress.toFixed(3),
        position: camera.position.toArray().map((v) => +v.toFixed(2)),
        mode: c.mode,
        look: [+c.yaw.toFixed(3), +c.pitch.toFixed(3)],
        locked: c.locked,
        pixelRatio: gl.getPixelRatio(),
      });
    }
  });
  return <group ref={avatar} visible={false}><ExplorerAvatar limbs={limbs} torso={torso} neck={neck} grip={grip} /></group>;
}
