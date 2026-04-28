const MODULE_ID = "scene-dashboard-manager";
const DASHBOARD_LAYOUT_SETTING = "dashboardLayout";
const TRANSITIONS_SETTING = "transitions";
const DEFAULT_TRANSITION_SETTING = "defaultTransition";

const STATUS_CHOICES = {
  idea: "scene-dashboard-manager.status.idea",
  ready: "scene-dashboard-manager.status.ready",
  live: "scene-dashboard-manager.status.live",
  played: "scene-dashboard-manager.status.played",
  archived: "scene-dashboard-manager.status.archived",
};

const STATUS_ORDER = Object.keys(STATUS_CHOICES);

const DEFAULT_TRANSITIONS = [
  {
    id: "smash-cut",
    label: "scene-dashboard-manager.transition.smashCut",
    icon: "fa-solid fa-bolt",
    summary: "scene-dashboard-manager.transition.smashCutSummary",
    chat: "scene-dashboard-manager.transition.smashCutChat",
  },
  {
    id: "car",
    label: "scene-dashboard-manager.transition.car",
    icon: "fa-solid fa-car-side",
    summary: "scene-dashboard-manager.transition.carSummary",
    chat: "scene-dashboard-manager.transition.carChat",
  },
  {
    id: "walking",
    label: "scene-dashboard-manager.transition.walking",
    icon: "fa-solid fa-person-walking",
    summary: "scene-dashboard-manager.transition.walkingSummary",
    chat: "scene-dashboard-manager.transition.walkingChat",
  },
  {
    id: "montage",
    label: "scene-dashboard-manager.transition.montage",
    icon: "fa-solid fa-film",
    summary: "scene-dashboard-manager.transition.montageSummary",
    chat: "scene-dashboard-manager.transition.montageChat",
  },
  {
    id: "downtime",
    label: "scene-dashboard-manager.transition.downtime",
    icon: "fa-solid fa-mug-hot",
    summary: "scene-dashboard-manager.transition.downtimeSummary",
    chat: "scene-dashboard-manager.transition.downtimeChat",
  },
  {
    id: "combat-drop",
    label: "scene-dashboard-manager.transition.combatDrop",
    icon: "fa-solid fa-crosshairs",
    summary: "scene-dashboard-manager.transition.combatDropSummary",
    chat: "scene-dashboard-manager.transition.combatDropChat",
  },
];

function localize(key) {
  return game.i18n.localize(key);
}

function format(key, data = {}) {
  return game.i18n.format(key, data);
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getFlag(scene, key, fallback = "") {
  const value = scene.getFlag(MODULE_ID, key);
  return value === undefined || value === null ? fallback : value;
}

function normalizeStatus(status) {
  return STATUS_ORDER.includes(status) ? status : "ready";
}

function normalizeTransition(transition) {
  const label = String(transition?.label || transition?.id || "").trim();
  const id = slugify(transition?.id || label);
  if (!id || !label) return null;
  return {
    id,
    label,
    icon: String(transition?.icon || "fa-solid fa-arrow-right"),
    summary: String(transition?.summary || ""),
    chat: String(transition?.chat || ""),
  };
}

function normalizeTransitions(transitions) {
  const source = Array.isArray(transitions) && transitions.length ? transitions : DEFAULT_TRANSITIONS;
  const normalized = [];
  for (const transition of source) {
    const entry = normalizeTransition(transition);
    if (entry && !normalized.some((existing) => existing.id === entry.id)) normalized.push(entry);
  }
  return normalized.length ? normalized : DEFAULT_TRANSITIONS.map((transition) => normalizeTransition(transition));
}

function transitionLabel(transition) {
  if (!transition) return "";
  return transition.label.startsWith(`${MODULE_ID}.`) ? localize(transition.label) : transition.label;
}

function transitionSummary(transition) {
  if (!transition?.summary) return "";
  return transition.summary.startsWith(`${MODULE_ID}.`) ? localize(transition.summary) : transition.summary;
}

function transitionChat(transition, sceneName) {
  if (!transition?.chat) return format("scene-dashboard-manager.chat.defaultTransition", { scene: sceneName });
  const data = { scene: sceneName, transition: transitionLabel(transition) };
  return transition.chat.startsWith(`${MODULE_ID}.`) ? format(transition.chat, data) : transition.chat.replace(/\{scene\}/g, sceneName).replace(/\{transition\}/g, data.transition);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getDefaultDashboardLayout() {
  return {
    groupBy: "arc",
    collapsedGroups: [],
    statusFilter: "all",
    search: "",
  };
}

function normalizeDashboardLayout(layout) {
  const defaults = getDefaultDashboardLayout();
  const data = layout && typeof layout === "object" ? layout : {};
  return {
    groupBy: data.groupBy === "folder" || data.groupBy === "status" ? data.groupBy : defaults.groupBy,
    collapsedGroups: Array.isArray(data.collapsedGroups) ? data.collapsedGroups.filter((entry) => typeof entry === "string") : [],
    statusFilter: data.statusFilter === "all" || STATUS_ORDER.includes(data.statusFilter) ? data.statusFilter : defaults.statusFilter,
    search: typeof data.search === "string" ? data.search : defaults.search,
  };
}

function getSceneThumbnail(scene) {
  return scene.thumb || scene.background?.src || scene.img || "";
}

function getSceneFolderName(scene) {
  return scene.folder?.name || localize("scene-dashboard-manager.group.noFolder");
}

function sortScenes(a, b) {
  const navigationDelta = Number(b.navigation) - Number(a.navigation);
  if (navigationDelta) return navigationDelta;
  const sortDelta = Number(a.sort || 0) - Number(b.sort || 0);
  if (sortDelta) return sortDelta;
  return a.name.localeCompare(b.name);
}

function getSceneMeta(scene) {
  return {
    id: scene.id,
    name: scene.name,
    active: scene.active,
    navigation: scene.navigation,
    thumbnail: getSceneThumbnail(scene),
    folder: getSceneFolderName(scene),
    status: normalizeStatus(getFlag(scene, "status", scene.active ? "live" : "ready")),
    arc: String(getFlag(scene, "arc", getSceneFolderName(scene)) || localize("scene-dashboard-manager.group.unfiledArc")),
    beat: String(getFlag(scene, "beat", "")),
    tags: String(getFlag(scene, "tags", "")),
    gmNote: String(getFlag(scene, "gmNote", "")),
    transitionId: String(getFlag(scene, "transitionId", "")),
    nextSceneId: String(getFlag(scene, "nextSceneId", "")),
    statusLabel: localize(STATUS_CHOICES[normalizeStatus(getFlag(scene, "status", scene.active ? "live" : "ready"))]),
  };
}

function buildSceneChoices(currentSceneId) {
  const choices = { "": localize("scene-dashboard-manager.choice.noNextScene") };
  for (const scene of game.scenes.contents.slice().sort(sortScenes)) {
    if (scene.id !== currentSceneId) choices[scene.id] = scene.name;
  }
  return choices;
}

function buildTransitionChoices(transitions) {
  const choices = { "": localize("scene-dashboard-manager.choice.defaultTransition") };
  for (const transition of transitions) choices[transition.id] = transitionLabel(transition);
  return choices;
}

function buildGroups(scenes, layout) {
  const groups = new Map();
  for (const scene of scenes) {
    let key = scene.arc || localize("scene-dashboard-manager.group.unfiledArc");
    let label = key;
    if (layout.groupBy === "folder") {
      key = `folder:${scene.folder}`;
      label = scene.folder;
    }
    if (layout.groupBy === "status") {
      key = `status:${scene.status}`;
      label = scene.statusLabel;
    }
    if (!groups.has(key)) groups.set(key, { key, label, count: 0, scenes: [], isCollapsed: layout.collapsedGroups.includes(key) });
    const group = groups.get(key);
    group.count += 1;
    group.scenes.push(scene);
  }
  return Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label));
}

async function postTransitionChat(scene, transition) {
  const content = `<div class="sdm-transition-chat"><strong>${escapeHtml(transitionLabel(transition))}</strong><p>${escapeHtml(transitionChat(transition, scene.name))}</p></div>`;
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ scene }), content });
}

export class SceneDashboardManager extends FormApplication {
  constructor(object = {}, options = {}) {
    super(object, options);
    this._layout = normalizeDashboardLayout(game.settings.get(MODULE_ID, DASHBOARD_LAYOUT_SETTING));
  }

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: MODULE_ID,
      title: localize("scene-dashboard-manager.title"),
      template: `modules/${MODULE_ID}/templates/scene-dashboard.hbs`,
      width: 1120,
      height: 780,
      closeOnSubmit: false,
      submitOnChange: false,
      submitOnClose: false,
      resizable: true,
      classes: super.defaultOptions.classes.concat([MODULE_ID]),
    });
  }

  static showApp() {
    if (!this._instance) this._instance = new SceneDashboardManager();
    this._instance.render(true);
  }

  async getData() {
    const transitions = normalizeTransitions(game.settings.get(MODULE_ID, TRANSITIONS_SETTING));
    const defaultTransitionId = game.settings.get(MODULE_ID, DEFAULT_TRANSITION_SETTING) || transitions[0]?.id || "";
    const search = this._layout.search.trim().toLowerCase();
    const scenes = game.scenes.contents
      .slice()
      .sort(sortScenes)
      .map((scene) => {
        const meta = getSceneMeta(scene);
        const transitionId = meta.transitionId || defaultTransitionId;
        const transition = transitions.find((entry) => entry.id === transitionId) || transitions[0];
        return {
          ...meta,
          transitionId,
          transitionLabel: transitionLabel(transition),
          transitionIcon: transition?.icon || "fa-solid fa-arrow-right",
          transitionSummary: transitionSummary(transition),
          nextSceneName: meta.nextSceneId ? game.scenes.get(meta.nextSceneId)?.name || localize("scene-dashboard-manager.scene.missingNext") : localize("scene-dashboard-manager.choice.noNextScene"),
          sceneChoices: buildSceneChoices(meta.id),
          transitionChoices: buildTransitionChoices(transitions),
          statusChoices: STATUS_CHOICES,
        };
      })
      .filter((scene) => this._layout.statusFilter === "all" || scene.status === this._layout.statusFilter)
      .filter((scene) => {
        if (!search) return true;
        return [scene.name, scene.arc, scene.beat, scene.tags, scene.gmNote, scene.folder, scene.statusLabel].join(" ").toLowerCase().includes(search);
      });

    const activeScene = game.scenes.active ? getSceneMeta(game.scenes.active) : null;
    const nextScene = activeScene?.nextSceneId ? game.scenes.get(activeScene.nextSceneId) : null;
    const nextTransition = activeScene
      ? transitions.find((entry) => entry.id === (activeScene.transitionId || defaultTransitionId)) || transitions[0]
      : transitions[0];

    return {
      isGM: game.user.isGM,
      layout: this._layout,
      groups: buildGroups(scenes, this._layout),
      scenesCount: scenes.length,
      totalScenesCount: game.scenes.size,
      activeScene,
      hasActiveScene: Boolean(activeScene),
      nextSceneName: nextScene?.name || localize("scene-dashboard-manager.choice.noNextScene"),
      nextSceneId: nextScene?.id || "",
      nextTransitionLabel: transitionLabel(nextTransition),
      nextTransitionIcon: nextTransition?.icon || "fa-solid fa-arrow-right",
      statusFilterChoices: { all: localize("scene-dashboard-manager.status.all"), ...STATUS_CHOICES },
      groupByChoices: {
        arc: localize("scene-dashboard-manager.groupBy.arc"),
        folder: localize("scene-dashboard-manager.groupBy.folder"),
        status: localize("scene-dashboard-manager.groupBy.status"),
      },
      transitionCards: transitions.map((transition) => ({
        ...transition,
        labelText: transitionLabel(transition),
        summaryText: transitionSummary(transition),
        isDefault: transition.id === defaultTransitionId,
      })),
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    html.find(".js-layout-control").change((event) => this._updateLayout(event.currentTarget.name, event.currentTarget.value));
    html.find(".js-search-scenes").on("input", (event) => this._updateLayout("search", event.currentTarget.value, { render: false }));
    html.find(".js-search-scenes").on("change", (event) => this._updateLayout("search", event.currentTarget.value));
    html.find(".js-clear-search").click((event) => {
      event.preventDefault();
      return this._updateLayout("search", "");
    });
    html.find(".js-collapse-group").click((event) => {
      event.preventDefault();
      return this._toggleGroup(event.currentTarget.closest(".sdm-scene-group")?.dataset.groupKey);
    });
    html.find(".js-scene-field").change((event) => this._updateSceneField(event.currentTarget.closest(".sdm-scene-card")?.dataset.sceneId, event.currentTarget.name, event.currentTarget.value));
    html.find(".js-view-scene").click((event) => this._viewScene(event.currentTarget.closest(".sdm-scene-card")?.dataset.sceneId));
    html.find(".js-activate-scene").click((event) => this._activateScene(event.currentTarget.closest(".sdm-scene-card")?.dataset.sceneId));
    html.find(".js-transition-scene").click((event) => this._transitionToScene(event.currentTarget.closest(".sdm-scene-card")?.dataset.sceneId));
    html.find(".js-transition-active-next").click(() => this._transitionActiveNext());
    html.find(".js-mark-played").click((event) => this._markPlayed(event.currentTarget.closest(".sdm-scene-card")?.dataset.sceneId));
    html.find(".js-set-default-transition").click((event) => this._setDefaultTransition(event.currentTarget.closest(".sdm-transition-card")?.dataset.transitionId));
    html.find(".js-add-transition").click(() => this._openTransitionDialog());
  }

  async _updateObject() {}

  async _saveLayout({ render = true } = {}) {
    this._layout = normalizeDashboardLayout(this._layout);
    await game.settings.set(MODULE_ID, DASHBOARD_LAYOUT_SETTING, this._layout);
    if (render) this.render(true);
  }

  async _updateLayout(name, value, { render = true } = {}) {
    if (name === "groupBy") this._layout.groupBy = value;
    if (name === "statusFilter") this._layout.statusFilter = value;
    if (name === "search") this._layout.search = value;
    await this._saveLayout({ render });
  }

  async _toggleGroup(groupKey) {
    if (!groupKey) return;
    if (this._layout.collapsedGroups.includes(groupKey)) {
      this._layout.collapsedGroups = this._layout.collapsedGroups.filter((entry) => entry !== groupKey);
    } else {
      this._layout.collapsedGroups.push(groupKey);
    }
    await this._saveLayout();
  }

  async _updateSceneField(sceneId, field, value) {
    const scene = game.scenes.get(sceneId);
    if (!scene || !game.user.isGM) return;
    const flagFields = ["arc", "beat", "tags", "gmNote", "status", "transitionId", "nextSceneId"];
    if (!flagFields.includes(field)) return;
    const updateValue = field === "status" ? normalizeStatus(value) : value;
    await scene.setFlag(MODULE_ID, field, updateValue);
    if (field === "status" && updateValue === "live" && !scene.active) await scene.activate();
    this.render(false);
  }

  async _viewScene(sceneId) {
    const scene = game.scenes.get(sceneId);
    if (!scene) return;
    await scene.view();
  }

  async _activateScene(sceneId) {
    const scene = game.scenes.get(sceneId);
    if (!scene || !game.user.isGM) return;
    await scene.activate();
    await scene.setFlag(MODULE_ID, "status", "live");
    this.render(true);
  }

  async _markPlayed(sceneId) {
    const scene = game.scenes.get(sceneId);
    if (!scene || !game.user.isGM) return;
    await scene.setFlag(MODULE_ID, "status", "played");
    this.render(true);
  }

  async _transitionActiveNext() {
    const activeScene = game.scenes.active;
    const nextSceneId = activeScene ? String(getFlag(activeScene, "nextSceneId", "")) : "";
    if (!nextSceneId) {
      ui.notifications.warn(localize("scene-dashboard-manager.warning.noNextScene"));
      return;
    }
    return this._transitionToScene(nextSceneId, activeScene);
  }

  async _transitionToScene(sceneId, sourceScene = null) {
    const scene = game.scenes.get(sceneId);
    if (!scene || !game.user.isGM) return;
    const transitions = normalizeTransitions(game.settings.get(MODULE_ID, TRANSITIONS_SETTING));
    const defaultTransitionId = game.settings.get(MODULE_ID, DEFAULT_TRANSITION_SETTING) || transitions[0]?.id || "";
    const transitionId = String(getFlag(sourceScene || scene, "transitionId", "")) || defaultTransitionId;
    const transition = transitions.find((entry) => entry.id === transitionId) || transitions[0];
    if (transition) await postTransitionChat(scene, transition);
    if (sourceScene) await sourceScene.setFlag(MODULE_ID, "status", "played");
    await scene.activate();
    await scene.setFlag(MODULE_ID, "status", "live");
    await scene.view();
    this.render(true);
  }

  async _setDefaultTransition(transitionId) {
    if (!transitionId) return;
    await game.settings.set(MODULE_ID, DEFAULT_TRANSITION_SETTING, transitionId);
    this.render(true);
  }

  _openTransitionDialog() {
    new Dialog({
      title: localize("scene-dashboard-manager.dialog.transitionTitle"),
      content: `
        <form class="sdm-transition-dialog">
          <div class="form-group"><label>${localize("scene-dashboard-manager.field.transitionName")}</label><input type="text" name="label" /></div>
          <div class="form-group"><label>${localize("scene-dashboard-manager.field.icon")}</label><input type="text" name="icon" value="fa-solid fa-route" /></div>
          <div class="form-group"><label>${localize("scene-dashboard-manager.field.summary")}</label><input type="text" name="summary" /></div>
          <div class="form-group"><label>${localize("scene-dashboard-manager.field.chat")}</label><textarea name="chat" rows="3">${localize("scene-dashboard-manager.dialog.transitionChatDefault")}</textarea></div>
        </form>
      `,
      buttons: {
        save: {
          label: localize("scene-dashboard-manager.button.addTransition"),
          icon: "<i class='fas fa-save'></i>",
          callback: (html) => this._addTransitionFromDialog(html),
        },
        cancel: {
          label: localize("scene-dashboard-manager.button.cancel"),
        },
      },
      default: "save",
    }).render(true);
  }

  async _addTransitionFromDialog(html) {
    const form = html[0].querySelector("form");
    const formData = new FormData(form);
    const entry = normalizeTransition({
      label: formData.get("label"),
      icon: formData.get("icon"),
      summary: formData.get("summary"),
      chat: formData.get("chat"),
    });
    if (!entry) {
      ui.notifications.warn(localize("scene-dashboard-manager.warning.transitionNameRequired"));
      return;
    }
    const transitions = normalizeTransitions(game.settings.get(MODULE_ID, TRANSITIONS_SETTING));
    if (transitions.some((transition) => transition.id === entry.id)) {
      ui.notifications.warn(localize("scene-dashboard-manager.warning.transitionExists"));
      return;
    }
    transitions.push(entry);
    await game.settings.set(MODULE_ID, TRANSITIONS_SETTING, transitions);
    this.render(true);
  }
}

export function registerSceneDashboardManager() {
  game.settings.register(MODULE_ID, DASHBOARD_LAYOUT_SETTING, {
    scope: "client",
    config: false,
    type: Object,
    default: getDefaultDashboardLayout(),
  });

  game.settings.register(MODULE_ID, TRANSITIONS_SETTING, {
    name: localize("scene-dashboard-manager.setting.transitions.name"),
    hint: localize("scene-dashboard-manager.setting.transitions.hint"),
    scope: "world",
    config: false,
    type: Array,
    default: DEFAULT_TRANSITIONS,
  });

  game.settings.register(MODULE_ID, DEFAULT_TRANSITION_SETTING, {
    scope: "world",
    config: false,
    type: String,
    default: "car",
  });

  Hooks.on("getSceneControlButtons", (controls) => {
    const tokenControls = controls.find((control) => control.name === "token");
    if (!tokenControls || tokenControls.tools.find((tool) => tool.name === MODULE_ID)) return;
    tokenControls.tools.push({
      name: MODULE_ID,
      title: localize("scene-dashboard-manager.title"),
      icon: "fa-solid fa-map-location-dot",
      button: true,
      visible: game.user.isGM,
      onClick: () => SceneDashboardManager.showApp(),
    });
  });

  game.modules.get(MODULE_ID).api = {
    show: () => SceneDashboardManager.showApp(),
  };
}
