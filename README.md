# 3D Endless Runner

> An immersive, ultra-realistic 3D endless runner built with Three.js, TypeScript, and open-source technologies.

![Project Status](https://img.shields.io/badge/Status-In%20Development-orange)
![Engine](https://img.shields.io/badge/Engine-Three.js-blue)
![Language](https://img.shields.io/badge/Language-TypeScript-blue)
![Platform](https://img.shields.io/badge/Platform-Desktop-lightgrey)
![Cost](https://img.shields.io/badge/Cost-Zero%20Subscription-green)

## Overview

**3D Endless Runner** is a desktop-first 3D adventure running game featuring realistic human characters, cinematic environments, dynamic obstacles, multiple selectable worlds, missions, character skins, and immersive soundtracks.

The game focuses on premium-feeling graphics, smooth third-person gameplay, responsive keyboard controls, and progressively challenging gameplay. The project follows a strict zero-subscription and open-source-first development policy.

## Vision

Create a visually impressive and engaging endless runner that combines:

- Realistic 3D environments
- Smooth third-person gameplay
- Multiple selectable worlds
- Dynamic obstacle generation
- Character customization
- Endless survival challenges
- Mission-based progression
- Immersive environmental audio

## Core Features

### Gameplay

- Automatic forward running
- Three-lane movement
- Jumping and sliding
- Dynamic obstacle avoidance
- Collectible coins and power-ups
- Increasing running speed
- Distance and score tracking
- Collision detection and game-over system

### Character System

- Realistic human character
- Running and sprinting animations
- Jump and slide animations
- Falling and collision animations
- Multiple unlockable character skins
- Character selection interface

### Multiple Worlds

| World | Environment |
| --- | --- |
| Jungle Run | Dense forests, ancient temples, and waterfalls |
| Cyber City | Futuristic streets, neon lighting, and traffic |
| Desert Escape | Sandstorms, rocks, and canyon roads |
| Frozen Mountains | Snowstorms, icy roads, and mountain tunnels |

Each world should include unique environmental assets, lighting, obstacles, collectibles, and background music.

### Game Modes

#### Endless Survival

- Run as far as possible
- Avoid obstacles
- Collect rewards
- Beat personal distance records
- Survive increasing difficulty

#### Mission Mode

- Complete distance challenges
- Collect a specified number of coins
- Avoid a target number of obstacles
- Complete world-specific objectives
- Unlock rewards and achievements

### Progression System

- Coin collection
- XP and player levels
- Character skin unlocking
- Map unlocking
- Mission rewards
- Achievement tracking
- Local player-progress saving

### Audio System

- Main menu soundtrack
- World-specific background music
- Footstep sounds
- Jump and slide effects
- Collision sounds
- Environmental ambience
- Adjustable audio settings

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Three.js | 3D rendering engine |
| TypeScript | Game programming |
| Vite | Development and build tool |
| Rapier | Physics and collision |
| Blender | 3D modeling and animation |
| GLB / glTF | 3D asset format |
| Howler.js | Audio management |
| HTML5 | Game interface |
| CSS3 | UI styling and animations |
| IndexedDB | Local game data storage |
| localStorage | Settings and lightweight data |

All libraries must be installed locally and bundled. Runtime CDN dependencies are not permitted.

## Development Architecture

The project follows a modular architecture:

```text
Presentation Layer
       |
       v
Game Systems
       |
       v
Player and Camera Systems
       |
       v
Three.js Rendering Engine
       |
       v
World and Asset Management
       |
       v
Local Storage
```

### Architecture Principles

- Separate gameplay from rendering
- Keep player controls modular
- Separate map-specific systems
- Reuse track segments
- Use object pooling
- Keep UI independent of game logic
- Manage assets through a centralized loader
- Save progress locally

## Project Structure

```text
endless-runner/
├── public/
│   ├── assets/
│   │   ├── models/
│   │   │   ├── characters/
│   │   │   ├── environments/
│   │   │   ├── obstacles/
│   │   │   └── collectibles/
│   │   ├── textures/
│   │   ├── audio/
│   │   │   ├── music/
│   │   │   ├── sfx/
│   │   │   └── ambience/
│   │   └── icons/
│   └── fonts/
├── src/
│   ├── core/
│   ├── engine/
│   ├── player/
│   ├── camera/
│   ├── world/
│   ├── maps/
│   ├── systems/
│   ├── audio/
│   ├── ui/
│   ├── data/
│   ├── styles/
│   └── main.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Keyboard Controls

| Key | Action |
| --- | --- |
| `A` / `Left Arrow` | Move left |
| `D` / `Right Arrow` | Move right |
| `W` / `Up Arrow` | Jump |
| `Space` | Jump |
| `S` / `Down Arrow` | Slide |
| `Esc` | Pause |
| `Enter` | Start or restart |

The character automatically runs forward.

## Development Roadmap

Development is divided into 12 sequential phases.

| Phase | Development Area |
| --- | --- |
| 01 | Project Foundation |
| 02 | Player and Character System |
| 03 | Camera and Controls |
| 04 | Endless Track Generation |
| 05 | Obstacles and Physics |
| 06 | Realistic Environment and Graphics |
| 07 | Multiple Maps |
| 08 | Missions and Game Modes |
| 09 | Skins and Progression |
| 10 | Audio System |
| 11 | UI and Presentation |
| 12 | Optimization and Release |

## Development Milestones

### Milestone 1 — Playable Prototype

- Character movement
- Third-person camera
- Endless road
- Jump and slide
- Obstacles and collision

### Phase 4 — Endless Track Generation

- Reusable 48-meter track segments
- Segments generated ahead of the player
- Old rear segments recycled through a bounded pool
- Stable segment and landmark geometry for continuous forward movement

### Phase 5 — Obstacles and Collision

- Ground, overhead, blocking, moving, and hazard obstacles
- Seeded procedural fair-pattern spawning
- AABB collision checks with standing and sliding player volumes
- Basic death-state integration
- Object-pooled obstacle recycling

### Phase 6 — Environment and Graphics

- Procedurally generated, tileable asphalt and ground PBR maps
- Instanced roadside trees, bushes, rocks, and grass on reusable track segments
- Atmospheric sky, distance fog, and bounded ambient particles
- Subtle vegetation wind animation with pause-aware updates
- Low, medium, and high graphics profiles for shadows, pixel ratio, foliage, and particles
- Optional high-quality bloom post-processing, disabled by default

### Phase 7 — Multiple Worlds

- Selectable Jungle Run, Cyber City, Desert Escape, and Frozen Mountains
- Shared runner, camera, obstacle, collision, and endless-track systems
- World-specific track tint/markings, scenery, fog/sky, lighting, particles, and obstacle palettes
- Responsive world selection with loading progress and reusable world configuration

### Milestone 2 — Visual Alpha

- Realistic character
- Jungle environment
- Lighting and shadows
- Environment assets

### Milestone 3 — Feature Complete

- Four selectable worlds
- Missions and achievements
- Character skins
- Soundtracks
- Progression system

### Milestone 4 — Release Candidate

- Performance optimization
- Bug fixing
- Offline testing
- Final build

## Strict Zero-Cost Policy

This project must not depend on paid APIs, subscriptions, temporary trials, or limited free-tier services.

### Mandatory Rules

1. Use lifetime-free and open-source technologies.
2. Do not use paid APIs.
3. Do not use subscription-based services.
4. Do not use free-tier cloud databases.
5. Do not use paid authentication providers.
6. Do not use AI APIs.
7. Do not require an external backend.
8. Do not use external runtime CDNs.
9. Store game progress locally.
10. Bundle game assets and soundtracks locally.
11. Support offline gameplay.
12. Check the license of every third-party library and asset.

### Approved Asset Sources

- [Poly Haven](https://polyhaven.com/) — HDRIs, textures, and 3D assets
- [ambientCG](https://ambientcg.com/) — PBR textures and materials
- [OpenGameArt](https://opengameart.org/) — Game assets and audio
- [Kenney](https://kenney.nl/assets) — Game assets
- [Blender](https://www.blender.org/) — Original 3D modeling
- [Mixamo](https://www.mixamo.com/) — Character animations, subject to its usage terms

Prefer CC0, public-domain, and appropriately licensed assets. Preserve required attribution and license notices.

> **Important:** Free trials and temporary free tiers do not qualify as permanently free solutions.

## Graphics and Performance

The game should aim for realistic graphics without sacrificing performance.

### Visual Features

- Physically based rendering
- Realistic materials
- HDR environment lighting
- Dynamic and baked shadows
- Ambient fog
- Particle effects
- Reflections
- Cinematic post-processing

### Optimization

- GLB model compression
- KTX2 texture compression
- Draco or Meshopt geometry compression
- Level of Detail (LOD)
- Instanced rendering
- Object pooling
- Reusable environment segments
- Efficient asset loading
- GPU and memory profiling

### Graphics Presets

| Preset | Target |
| --- | --- |
| Low | Integrated graphics |
| Medium | Mainstream laptop GPUs |
| High | Dedicated GPUs |

Target a smooth 60 FPS on suitable hardware, with adaptive quality settings.

## Installation and Setup

### Prerequisites

- Node.js LTS
- npm
- Visual Studio Code
- Blender, for creating 3D assets

### 1. Create the Project

```bash
npm create vite@latest endless-runner -- --template vanilla-ts
```

### 2. Enter the Project Directory

```bash
cd endless-runner
```

### 3. Install Dependencies

```bash
npm install
npm install three
npm install @dimforge/rapier3d
npm install howler
npm install -D @types/three @types/howler
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Create a Production Build

```bash
npm run build
```

The production build is generated inside the `dist/` directory.

## Data and Offline Support

No cloud database is required.

### IndexedDB

Use IndexedDB for:

- Player progression
- Unlocked maps
- Character skins
- Mission completion
- Achievements
- High scores

### localStorage

Use localStorage for:

- Graphics preferences
- Audio settings
- Control preferences

All gameplay must work offline once the game and required assets are available locally.

## Testing Requirements

Before release, verify that:

- Character controls work correctly
- Animations transition smoothly
- Collisions are reliable
- Track generation continues indefinitely
- Old segments are recycled
- Maps load and unload correctly
- Missions track progress correctly
- Local saves persist after restarting
- Soundtracks and effects work
- No external API connection is required
- No major memory leaks occur
- Performance remains stable on target laptops

## Development Guidelines

- Build one phase at a time
- Test each phase before moving forward
- Never generate the entire game in one implementation step
- Maintain clean TypeScript code
- Avoid unnecessary dependencies
- Never introduce paid services
- Do not break existing working features when adding new systems
- Keep development instructions and documentation updated

## Project Goals

The final game should deliver:

- Premium-quality 3D visuals
- Realistic character movement
- Multiple immersive environments
- Engaging endless gameplay
- Mission-based challenges
- Unlockable cosmetics
- Immersive sound design
- Smooth desktop performance
- Offline functionality
- Zero mandatory recurring service costs

---

**Development philosophy:** Build the gameplay first. Perfect the graphics next. Expand worlds and progression afterward.

**One phase at a time. One stable milestone at a time.**
