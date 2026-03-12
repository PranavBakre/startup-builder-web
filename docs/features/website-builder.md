# Phase 2: Website Builder

## Summary

After choosing a problem in Phase 1 and naming their startup, the player enters the office building to build a product website. The Website Builder is a full-screen scene with three phases: template selection, drag-and-drop editing, and preview. The player customizes components, edits text inline, picks a color theme, and publishes the site. Website state persists via the Phaser registry for cross-scene access.

## Flow

```
Player chooses problem (NotebookSystem)
  --> Confirmation animation plays
  --> Startup naming prompt appears (text input overlay)
  --> Player types name, presses Enter
  --> Name stored in NotebookSystem + registry
  --> Notification: "{name} is born! Head to the Office."
Player walks to office door (4, 4)
  --> HUD shows "Press E to enter Office -- Build your website!"
Player presses E
  --> GameScene passes startupName, chosenProblem, existingWebsite to WebsiteBuilderScene
  --> scene.start('WebsiteBuilderScene', data)
```

## WebsiteBuilderScene Phases

### 1. Template Picker

Four clickable template cards with mini-previews showing component layout:

| Template | Components |
|----------|-----------|
| SaaS Product | Hero, Features, Pricing, CTA, Footer |
| Local Business | Hero, About, Testimonials, Contact, Footer |
| Marketplace | Hero, Features, Testimonials, Pricing, CTA, Footer |
| Landing Page | Hero, CTA, About, Footer |

Clicking a card populates the editor with default components and transitions to the editor phase. If returning with existing components, the template picker is skipped.

### 2. Editor

Three-panel layout:

| Panel | Position | Contents |
|-------|----------|----------|
| Sidebar | Left (170px) | Draggable component blocks (8 types). Used types are greyed out. |
| Canvas | Center (420px) | Website preview with draggable, removable, editable component blocks |
| Theme Panel | Right | 6 color theme swatches (Ocean, Sunset, Forest, Royal, Minimal, Neon) |

**Top bar**: Back button, scene title, Preview button, Publish button.

**Component types**: Hero, Features, Testimonials, Pricing, CTA, Footer, About, Contact.

**Interactions**:
- **Drag from sidebar** to canvas to add a component
- **Drag canvas blocks** vertically to reorder
- **Click text** to inline-edit via DOM input overlay (Enter to confirm, ESC to cancel)
- **Click X** on a canvas block to remove it
- **Click theme swatch** to change color scheme (rebuilds canvas)

### 3. Preview

Full-screen rendered preview of the website with browser chrome. Components are rendered larger with more detail. ESC returns to editor.

### 4. Publish

Saves `WebsiteState` to the Phaser registry, shows a publish animation ("Website Published! {name}.com is live!"), then returns to GameScene.

## Code Index

| File | Key Methods | Description |
|------|-------------|-------------|
| `src/scenes/WebsiteBuilderScene.ts` | `create()`, `createTemplatePicker()`, `selectTemplate()`, `createEditorUI()`, `rebuildCanvas()`, `rebuildSidebar()`, `startInlineEdit()`, `finishInlineEdit()`, `enterPreview()`, `publishWebsite()`, `goBack()` | Full website builder scene |
| `src/systems/NotebookSystem.ts` | `showNamingPrompt()`, `getStartupName()`, `getIsNamingActive()`, `onStartupNamed()` | Startup naming prompt after problem selection |
| `src/scenes/GameScene.ts` | `checkDoorProximity()`, `update()` (E-key handler) | Office door detection and scene transition |
| `src/data/types.ts` | `ComponentType`, `WebsiteComponent`, `WebsiteState`, `StartupState` | Type definitions for website builder data |

## Data Types

```typescript
type ComponentType = 'hero' | 'features' | 'testimonials' | 'pricing' | 'cta' | 'footer' | 'about' | 'contact';

interface WebsiteComponent {
  id: string;
  type: ComponentType;
  content: Record<string, string>;
  order: number;
}

interface WebsiteState {
  templateId: string;
  components: WebsiteComponent[];
  colorTheme: string;
  published: boolean;
}

interface StartupState {
  name: string;
  chosenProblem: DiscoveredProblem;
  website: WebsiteState;
}
```

## Color Themes

| Theme | Primary | Secondary | Accent | Background |
|-------|---------|-----------|--------|------------|
| Ocean | #2196f3 | #1565c0 | #00bcd4 | #0d1b2a |
| Sunset | #ff6b35 | #f7c59f | #ef233c | #2b2d42 |
| Forest | #2ecc71 | #27ae60 | #f39c12 | #1a2e1a |
| Royal | #9b59b6 | #8e44ad | #daa520 | #1a1a2e |
| Minimal | #333333 | #555555 | #e74c3c | #f5f5f5 |
| Neon | #00ff88 | #ff0080 | #ffff00 | #0a0a1a |

## Cross-Scene State

Website and startup data is shared via the Phaser registry (`this.registry.set/get('startup')`). GameScene writes initial startup data when the name is confirmed. WebsiteBuilderScene reads it on init and writes back on publish or back navigation.
