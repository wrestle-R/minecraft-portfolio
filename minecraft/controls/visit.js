import { createController, floorAt, positionOutsideExhibits } from "./navigation.js";

const visitKey = "minecraft-world-visit-v1";

export function restoreVisit() {
  const controller = createController();
  try {
    const visit = JSON.parse(sessionStorage.getItem(visitKey));
    if (!visit || ![visit.progress, visit.target, visit.saved].every(n => Number.isFinite(n) && n >= 0 && n <= 1)
        || ![visit.yaw, visit.pitch].every(Number.isFinite)) return controller;
    controller.progress = visit.progress;
    controller.target = visit.target;
    controller.saved = visit.saved;
    controller.yaw = visit.yaw;
    controller.pitch = visit.pitch;
    controller.thirdPerson = visit.thirdPerson === true;
    if (visit.mode === "explore" && window.matchMedia("(any-pointer: fine)").matches
        && Array.isArray(visit.position) && visit.position.length === 3 && visit.position.every(Number.isFinite)
        && floorAt(visit.position[0], visit.position[2]) !== null) {
      controller.mode = "explore";
      controller.position = positionOutsideExhibits(visit.position);
    }
  } catch { /* Storage can be disabled in private browsing. */ }
  return controller;
}

export function saveVisit(controller) {
  const { mode, progress, target, saved, position, yaw, pitch, thirdPerson } = controller;
  try {
    sessionStorage.setItem(visitKey, JSON.stringify({ mode, progress, target, saved, position, yaw, pitch, thirdPerson }));
  } catch { /* The current world remains playable without session storage. */ }
}
