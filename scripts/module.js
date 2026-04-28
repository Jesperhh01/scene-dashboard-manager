import { registerSceneDashboardManager } from "./scene-dashboard-manager.js";

Hooks.once("init", () => {
  registerSceneDashboardManager();
});
