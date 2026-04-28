# Scene Dashboard Manager

A GM-focused Foundry VTT v12 module for organizing scenes, tracking where they fit in the session, and moving players to the next scene with a chosen transition.

## Features

- Scene dashboard button in the token controls toolbar for Game Masters.
- Group scenes by custom arc/chapter, Foundry folder, or scene status.
- Track each scene as Idea, Ready, Live, Played, or Archived.
- Store GM-only planning fields on each Scene via module flags: arc, beat, tags, GM notes, transition, and next scene.
- Choose a transition such as Car Ride, Street Walk, Montage, Downtime, Smash Cut, or Combat Drop.
- Use **Run Next Scene** to post the transition framing to chat, mark the current scene as played, activate the next scene, and view it.
- Add custom transition presets from the dashboard.

## Installation for local testing

Copy or symlink this folder into your Foundry data `Data/modules` directory, then enable **Scene Dashboard Manager** in your world.

The module targets Foundry VTT v12 and uses the classic `FormApplication` API for broad compatibility.

## Installation from GitHub release

Use this manifest URL in Foundry's **Install Module** dialog:

```text
https://github.com/Jesperhh01/scene-dashboard-manager/releases/latest/download/module.json
```
