# Rift Riders

[Play in a desktop browser](https://rift-riders.fruitfulbug16.chatgpt.site/)

Ride a hoverboard across a sky city, frozen causeways, jungle ruins, lava canyons and the Midnight Spire. This is a desktop WebGL game for one to five players.

## Play

Serve this folder as static files. For example, run `python3 -m http.server 3000` and visit http://localhost:3000. The game bundles Three.js, PeerJS, Barlow, Barlow Condensed and Russo One. License notices are in vendor.

For online play use HTTPS. Choose **Multiplayer**, pick a role, create a room and copy its invite link. The host runs the simulation and should keep the tab active. Up to four guests can join before a race. A squad clears a mission when at least one rider completes the objective and finishes alive. The highest scoring finisher wins the race. Other riders get up to 15 more seconds to cross the finish line.

The static game uses PeerJS signaling and WebRTC. Direct connections may fail on networks that restrict WebRTC. The optional Node server relays the game over WebSockets instead. For a local group, run `npm ci` then `npm start` with Node 20 or later. All players should open the same reachable host address, such as the host computer's LAN address on port 3000. Use PORT to choose a different port. For internet hosting use HTTPS with WebSocket upgrades. This is a casual game for friends. Keep room codes within your group.

## Controls

| Key | Action |
| --- | --- |
| A / D or left / right | Change lane. Hold to move multiple lanes. |
| W or up | Spend fuel to boost |
| S or down | Brake |
| Space | Jump low striped barriers |
| E | Use your role's power |
| Escape | Pause solo or open the live race menu |

Blaze surges through hazards. Nova attracts collectibles. Bolt shields the crew. Echo heals and revives riders. Jinx phases through walls and doubles points. Hit 24 rings without crashing to trigger a free speed burst. Green crosses repair the board, blue diamonds refill the boost tank and cyan pads launch a protected sprint.

## Campaign and data

Each of five worlds has a ring route, timed sprint, rescue mission and boss run. Each mission has two layouts. The alternate route awards 50% extra XP. Earn one star for a team clear, another for passing personally, and the last for finishing at full health. Clear the final course to choose an ending. Earn two stars on all five rescue missions to unlock the third ending. Revisit the finale to make a different choice.

The browser saves results, unlocked levels, XP, records, endings and preferences locally on each device. Active races and rooms are temporary. Use **Career** to export your progress before changing browser or web address. Load the file there to restore it. Graphics options control render resolution, draw distance and effects.

## Development

No build step is needed. Run `npm test` with Node 20+ for gameplay tests. The simulation is in engine.js, rendering in scene.js, rooms in crew.js and UI and persistence in game.js. The optional relay uses server.cjs and relay.js. Static builds need only the HTML, CSS, client JS, artwork and vendor folder.
