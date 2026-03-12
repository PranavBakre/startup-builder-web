# Input Map

Complete keyboard input reference for the current build (Phase 1 + Phase 2).

## Key Bindings

| Key | Action | Active When | System | Notes |
|-----|--------|------------|--------|-------|
| W / Up Arrow | Move up (north) | No dialogue, no notebook open | MovementSystem | Polled via `isDown`; held key = continuous movement. 150ms tween per tile. |
| A / Left Arrow | Move left (west) | No dialogue, no notebook open | MovementSystem | Same as above. |
| S / Down Arrow | Move down (south) | No dialogue, no notebook open | MovementSystem | Same as above. Down Arrow is also used inside notebook (see below). |
| D / Right Arrow | Move right (east) | No dialogue, no notebook open | MovementSystem | Same as above. |
| C | Chat with adjacent NPC | No dialogue, no notebook open | GameScene (`keydown-C` event) | Sets `chatPending` flag consumed in `update()`. Shows "[C] Chat" indicator when near NPC. |
| N | Toggle notebook | Anytime (except during dialogue) | NotebookSystem | Opens/closes the Founder's Notebook. Uses `JustDown()` polling in notebook update. |
| E | Enter office / interact with door | Standing on office door tile (4,4), startup named | GameScene (`keydown-E` event) | Launches WebsiteBuilderScene with startup data. Other doors show "Locked". Sets `interactPending` flag. |
| Enter | Advance dialogue / Choose problem | During dialogue OR notebook open | DialogueSystem / NotebookSystem | In dialogue: event-based (`keydown-ENTER`), advances to next line or closes. In notebook: `JustDown()` polling, selects highlighted problem as startup direction. |
| Space | Advance dialogue | During dialogue | DialogueSystem | Event-based (`keydown-SPACE`). Same as Enter for dialogue advancement. |
| Esc | Close notebook | Notebook open | NotebookSystem | `JustDown()` polling. Closes the notebook panel. |
| Up Arrow | Navigate notebook list up | Notebook open | NotebookSystem | `JustDown()` polling. Moves selection cursor up in problem list. |
| Down Arrow | Navigate notebook list down | Notebook open | NotebookSystem | `JustDown()` polling. Moves selection cursor down in problem list. |
| Enter (title screen) | Start game | Title screen | TitleScene | One-time `keyboard.once('keydown-ENTER')` event. Fades out and transitions to GameScene. |
| **Startup Naming Prompt** | | | | |
| A-Z, 0-9, symbols | Type startup name | Naming prompt active | NotebookSystem (`keydown` event) | Captures printable characters up to 30 chars. |
| Backspace | Delete last character | Naming prompt active | NotebookSystem (`keydown` event) | |
| Enter | Confirm startup name | Naming prompt active | NotebookSystem (`keydown` event) | Requires minimum 2 characters. |
| **Website Builder Scene** | | | | |
| ESC | Exit builder / exit preview | WebsiteBuilderScene | `keydown-ESC` event | Returns to GameScene from editor; returns to editor from preview. Saves state to registry. |
| Mouse click (template card) | Select website template | Template picker phase | Pointer event | Chooses from SaaS, Local Business, Marketplace, or Landing Page template. |
| Mouse drag (sidebar block) | Add component to canvas | Editor phase | Drag events | Drags component type from sidebar onto canvas area. |
| Mouse drag (canvas block) | Reorder components | Editor phase | Drag events | Drags existing component to reorder vertically. |
| Mouse click (text) | Inline edit text | Editor phase | Pointer event | Opens DOM input overlay for editing component text fields. |
| Mouse click (✕ button) | Remove component | Editor phase | Pointer event | Removes component from canvas. |
| Mouse click (Preview) | Enter full-screen preview | Editor phase | Pointer event | Shows website as it would appear published. |
| Mouse click (Publish) | Publish website | Editor phase | Pointer event | Saves website state, shows publish animation, returns to GameScene. |
| Mouse click (theme swatch) | Change color theme | Editor phase | Pointer event | 6 themes: Ocean, Sunset, Forest, Royal, Minimal, Neon. |

## Input Priority

The `update()` loop processes input in this priority order:

1. **Naming prompt active** -- all keyboard input captured by naming handler; game input blocked
2. **Notebook open** -- notebook consumes Up/Down/Enter/N/Esc; all other input blocked
3. **Dialogue active** -- Enter/Space advance dialogue; all other input blocked
4. **Notebook toggle** -- N key checked even when notebook is closed
5. **Chat** -- C key consumed if pending
6. **Interact** -- E key consumed if pending (office door → WebsiteBuilderScene)
7. **Movement** -- WASD/arrow keys polled for held state
