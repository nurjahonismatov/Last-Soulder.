# Forest: Last Fortress

PROJECT: FOREST — LAST FORTRESS
Act as a senior 3D game developer, gameplay programmer, technical artist, UI/UX designer, and game engine architect.
Create a complete, playable, visually stunning 3D survival strategy game called:
FOREST: LAST FORTRESS
This must be a real interactive 3D browser game, NOT a static mockup, NOT a dashboard pretending to be a game, and NOT a collection of screenshots.
The game must run directly in a modern desktop browser using:
HTML5
CSS3
JavaScript (ES6+)
Three.js for 3D rendering
Rapier.js for physics and collision detection where appropriate
Use modular, maintainable architecture.
The primary objective is to create a beautiful forest survival strategy game where players gather resources, construct their own medieval fortress, recruit soldiers, build defensive structures, and survive increasingly difficult waves of monsters.
1. VISUAL QUALITY — HIGHEST PRIORITY
GRAPHICS ARE THE MOST IMPORTANT PART OF THIS PROJECT.
The game must look like a polished indie PC strategy game, not an ordinary HTML game.
Create a rich, immersive, detailed 3D environment with:
High-quality 3D models.
Detailed realistic-looking trees and vegetation.
Beautiful terrain with natural variations.
High-quality grass and ground textures.
Realistic-looking stone and wooden structures.
Detailed medieval architecture.
Dynamic lighting and shadows.
Ambient occlusion where supported.
Atmospheric fog.
Realistic water reflections where performance allows.
High-quality particle effects.
Smooth character animations.
Beautiful environmental effects.
Cinematic camera transitions.
Use physically based materials (PBR) wherever possible.
Use high-quality models and textures from properly licensed assets or create procedural geometry and materials.
Avoid primitive-looking placeholder graphics in the final experience.
Do not represent every building as a simple cube.
Every important object must have a recognizable and detailed appearance.
Art direction
Visual style:
Cinematic medieval fantasy.
Realistic but slightly stylized.
Rich natural colors.
Beautiful forest atmosphere.
Dark fantasy elements.
Premium PC game presentation.
The forest should feel alive.
Trees should have detailed trunks, branches, leaves, and shadows.
Grass should vary in height and density.
Rocks should have irregular shapes.
The terrain should have hills, slopes, small rivers, clearings, and natural details.
The fortress should visibly stand out from the surrounding forest.
Lighting
Implement:
Dynamic directional sunlight.
Ambient lighting.
Soft shadows.
Day and night transitions.
Warm sunset lighting.
Cold moonlight at night.
Torch and campfire lighting.
Glowing lava effects.
Magical blue and purple light effects.
Atmospheric fog.
The lighting must change naturally throughout the game.
Environmental animation
Add:
Wind moving tree leaves.
Moving grass.
Flowing water.
Animated fire.
Smoke rising from chimneys.
Floating particles.
Rain.
Snow.
Thunderstorm effects.
Fog movement.
2. CAMERA SYSTEM
Create a fully controllable 3D camera.
The player must be able to:
Rotate the camera 360 degrees.
View the world from above.
View the world from the side.
Change camera elevation.
Zoom in and zoom out.
Move around the map.
Focus on selected buildings.
Focus on selected soldiers.
Return to the main fortress.
Controls:
WASD: Move camera.
Mouse drag: Rotate camera.
Mouse wheel: Zoom.
Middle mouse drag: Pan.
Double-click a unit: Focus camera on that unit.
F: Focus on selected object.
Use smooth interpolation and cinematic transitions.
The camera must never feel stiff or uncomfortable.
Use collision-aware zoom limits to avoid clipping through terrain.
3. WORLD GENERATION
Create a large 3D forest map.
The environment must contain:
Dense forests.
Open building areas.
Rivers.
Lakes.
Hills.
Mountains.
Rocks.
Stone deposits.
Iron deposits.
Ancient ruins.
Caves.
Hidden resource locations.
Monster spawning areas.
Use procedural terrain generation where appropriate.
Generate different map layouts for new games.
Make the forest dense around the edges and provide several open areas for construction.
Trees must be individually interactive objects or managed through an optimized interaction system.
The player must be able to select and gather resources from the environment.
Use instancing and level-of-detail techniques to maintain performance.
4. GAMEPLAY LOOP
The game follows a repeated survival cycle.
Each cycle has:
PREPARATION PHASE — 5 MINUTES
During preparation, the player can:
Collect wood.
Collect stone.
Mine iron.
Gather food.
Build structures.
Construct walls.
Recruit soldiers.
Upgrade buildings.
Organize defenses.
Explore nearby areas.
When the five-minute countdown reaches zero, the attack phase begins automatically.
ATTACK PHASE
Monsters emerge from the forest and attack the fortress.
Soldiers defend automatically according to their assigned roles.
The player can still:
Construct emergency defenses.
Recruit additional soldiers if resources allow.
Move selected units.
Repair structures.
Change defensive positions.
Upgrade existing structures.
After the wave ends, reward the player and begin another preparation phase.
The player must never be forced to stop playing during combat.
5. RESOURCE SYSTEM
Implement a fully functional resource economy.
Resources:
WOOD:
Collected by chopping trees.
STONE:
Collected from rocks and stone deposits.
IRON:
Collected from iron mines.
FOOD:
Produced by farms and hunting.
MAGIC CRYSTALS:
Found in special locations and used for magical structures and advanced upgrades.
Each resource must have:
A visible inventory count.
Collection animations.
Building costs.
Production rates.
Storage limits.
Resource notifications.
Workers must physically travel to resource locations, collect resources, and return them to storage.
6. BUILDING SYSTEM
Create a complete construction system.
The player must be able to select buildings from a construction menu and place them in the 3D world.
Building placement must include:
Ground detection.
Rotation.
Placement preview.
Valid and invalid placement colors.
Construction cost.
Construction animation.
Construction progress.
Building health.
Repair functionality.
Upgrade levels.
Allow both free placement and grid-assisted placement.
Buildings:
Wooden House.
Stone House.
Main Castle.
Wooden Wall.
Stone Wall.
Watchtower.
Archer Tower.
Barracks.
Blacksmith.
Farm.
Lumber Mill.
Mine.
Storage.
Magic Tower.
Dragon Nest.
Healing Building.
Walls must support custom paths.
Players should be able to draw connected wall segments around their settlement.
Wall segments must connect visually and structurally.
7. ADVANCED DEFENSE SYSTEM
Create multiple defensive options.
WOODEN WALLS:
Cheap and relatively weak.
STONE WALLS:
Expensive and strong.
LAVA MOAT:
A special defensive structure surrounding the fortress.
Create an animated lava surface with glowing orange and red materials, light emission, heat distortion where feasible, and particle effects.
The moat must function as an obstacle in the game world.
ARCHER TOWERS:
Allow archers to occupy towers and automatically target approaching enemies.
MAGIC TOWERS:
Use magical projectiles and energy effects.
TRAPS:
Create interactive defensive traps with appropriate visual feedback.
CATAPULTS:
Long-range defensive structures with projectile animations.
DRAGON DEFENSE:
Allow the player to unlock, summon, and command a dragon.
The dragon must have:
Detailed 3D model.
Flying animation.
Landing animation.
Idle animation.
Attack animation.
Health.
Upgrade levels.
Special abilities.
Do not make the dragon a static decoration.
8. SOLDIER SYSTEM
Create different unit classes.
WORKER:
Collects resources and constructs buildings.
SWORDSMAN:
Close-range defender.
ARCHER:
Ranged defender.
GUARDIAN:
Heavy armored defender.
MAGE:
Uses magical abilities.
DRAGON RIDER:
Advanced mounted unit.
Each unit must have:
3D character model.
Walking animation.
Running animation.
Idle animation.
Combat animation.
Health.
Attack power.
Movement speed.
Level.
Experience.
Equipment.
Upgrade options.
Implement unit selection and group selection.
Allow the player to assign units to:
Defend a wall.
Guard a building.
Follow another unit.
Patrol an area.
Move to a selected position.
Implement basic autonomous behavior using pathfinding and finite-state machines.
9. ENEMY SYSTEM
Create progressively stronger enemy waves.
WAVE 1:
Basic zombies.
WAVE 2:
Fast monsters.
WAVE 3:
Armored monsters.
WAVE 4:
Large monsters.
WAVE 5:
Boss creatures.
Continue increasing difficulty through subsequent waves.
Enemy AI must include:
Detecting the fortress.
Selecting attack targets.
Moving around obstacles.
Attacking walls and buildings.
Reacting to soldiers.
Changing targets when necessary.
Health and damage systems.
Enemies must enter the map from forest spawning areas.
Do not simply spawn enemies directly next to the castle.
Create visible spawn animations and atmospheric effects.
Boss enemies must have unique appearances, animations, health bars, and attack patterns.
10. DAY AND NIGHT SYSTEM
Implement a continuous day/night cycle.
During daytime:
Warm sunlight.
Clear visibility.
Birds and natural forest ambience.
Normal resource gathering atmosphere.
During nighttime:
Darker environment.
Moonlight.
Torches and fires become important.
Atmospheric fog.
More intimidating forest ambience.
Glowing eyes and magical visual effects for certain monsters.
Use smooth transitions.
11. WEATHER SYSTEM
Create dynamic weather:
Sunny.
Cloudy.
Rain.
Heavy rain.
Fog.
Snow.
Thunderstorms.
Weather should affect visual presentation and ambience.
Use particles and lighting changes.
Avoid excessive weather effects that make the game difficult to see.
12. PROGRESSION AND TECHNOLOGY TREE
Create a technology research system.
Research categories:
Construction.
Resource production.
Weapons.
Armor.
Defensive structures.
Magic.
Dragon abilities.
Each technology must have requirements and costs.
Unlock advanced buildings through progression.
Allow the player to upgrade:
Workers.
Soldiers.
Walls.
Towers.
Weapons.
Main Castle.
Dragon.
Create meaningful choices instead of making every upgrade identical.
13. USER INTERFACE
The interface must be premium, clean, modern, and readable.
Visual direction:
Dark medieval fantasy.
Semi-transparent panels.
Subtle glass effects.
Gold and bronze accents.
High-quality icons.
Smooth transitions.
Carefully designed typography.
Minimal unnecessary decoration.
The interface must not cover too much of the 3D world.
Main HUD:
TOP BAR:
Wood.
Stone.
Iron.
Food.
Magic crystals.
Population.
Current wave.
TOP CENTER:
Preparation countdown.
Current phase.
Next attack information.
LEFT PANEL:
Building menu.
Units.
Technology.
Inventory.
RIGHT PANEL:
Selected object information.
Upgrade options.
Health.
Production details.
BOTTOM PANEL:
Construction categories.
Unit commands.
Selected unit controls.
Create an attractive main menu with:
New Game.
Continue.
Settings.
How to Play.
Credits.
Create pause menu and defeat/victory screens.
14. SOUND DESIGN
Implement:
Forest ambience.
Birds.
Wind.
Water.
Tree chopping.
Mining.
Building construction.
Footsteps.
Soldier voices.
Monster sounds.
Combat sounds.
Dragon sounds.
Background music.
Wave warning sounds.
Music must change between preparation and combat.
Include volume settings and mute controls.
15. SAVE SYSTEM
Implement a functional save/load system.
Save:
Current map seed.
Building positions.
Building levels.
Resource inventory.
Unit positions.
Unit levels.
Current wave.
Research progress.
Player settings.
Use LocalStorage for an initial single-player version.
Provide:
Save Game.
Load Game.
New Game.
Continue.
Never claim that a save operation succeeded if it failed.
16. TECHNICAL REQUIREMENTS
Use a clean project architecture.
Suggested modules:
src/
main.js
game/
Game.js
GameLoop.js
GameState.js
world/
World.js
Terrain.js
Forest.js
Weather.js
DayNight.js
camera/
CameraController.js
entities/
Worker.js
Soldier.js
Enemy.js
Dragon.js
systems/
ResourceSystem.js
BuildingSystem.js
CombatSystem.js
WaveSystem.js
PathfindingSystem.js
ResearchSystem.js
SaveSystem.js
ui/
HUD.js
Menus.js
BuildMenu.js
UnitPanel.js
assets/
models/
textures/
audio/
styles/
main.css
Use a centralized game loop with delta time.
Implement:
Object pooling.
Frustum culling.
Instanced rendering.
Level of detail.
Efficient collision detection.
Spatial partitioning.
Proper memory cleanup.
Adaptive graphics settings.
Target smooth performance on mid-range desktop computers.
Provide Low, Medium, High, and Ultra graphics settings.
Do not sacrifice all visual quality for performance. Optimize intelligently.
17. IMPORTANT DEVELOPMENT RULES
Build a genuinely playable game.
Do not create fake buttons.
Do not leave important systems as nonfunctional placeholders.
Every interactive building must have a meaningful purpose.
Every resource must participate in the economy.
Every soldier must have working behavior.
Every wave must have functional enemy spawning and combat.
The five-minute timer must actually work.
Combat must continue while the player constructs emergency defenses.
The game must have real 3D models, movement, lighting, and collision.
Avoid unnecessary external dependencies.
Use legally available assets.
If a 3D model is unavailable, create a good procedural replacement rather than displaying an empty placeholder.
Make the interface responsive, but prioritize desktop gameplay.
Do not generate the entire game as one giant JavaScript file.
Test the complete gameplay loop.
Fix console errors and broken imports.
Make sure the game can actually start and be played.
18. FINAL QUALITY TARGET
The final result should feel like a combination of:
A medieval city builder.
A real-time strategy game.
A survival tower defense game.
A fantasy monster defense game.
The 3D environment is the centerpiece.
The player should feel immersed in a living medieval forest, watching workers construct walls, soldiers patrol, archers defend towers, monsters emerge from the trees, and a dragon fly above the fortress.
Priority order:
Exceptional 3D graphics.
Beautiful forest environment.
Smooth and unrestricted camera.
Functional building system.
Resource gathering.
Soldier AI.
Monster waves.
Combat and defense.
Progression.
Premium UI and sound.
Build the game in playable stages, but ensure every stage works before moving to the next.
Start by creating a visually impressive playable 3D prototype with a forest, controllable camera, workers, resource gathering, construction, and a working five-minute countdown. Then implement the remaining systems without breaking existing functionality.
PROJECT NAME: FOREST: LAST FORTRESS
TAGLINE: BUILD YOUR FORTRESS. DEFEND YOUR WORLD. SURVIVE THE NIGHT.       mana tuliq prompt qani yatratishni boshll atiuliq 100% qilib tugat

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1264ef2a-5422-464a-afcc-d4df2cf6807e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
