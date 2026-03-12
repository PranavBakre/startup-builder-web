import Phaser from 'phaser';
import { ComponentType, WebsiteComponent, WebsiteState, StartupState, DiscoveredProblem } from '../data/types';

// --- Template definitions ---
interface TemplateDefinition {
  id: string;
  name: string;
  description: string;
  defaultComponents: ComponentType[];
}

const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'saas',
    name: 'SaaS Product',
    description: 'Hero → Features → Pricing → CTA → Footer',
    defaultComponents: ['hero', 'features', 'pricing', 'cta', 'footer'],
  },
  {
    id: 'local',
    name: 'Local Business',
    description: 'Hero → About → Testimonials → Contact → Footer',
    defaultComponents: ['hero', 'about', 'testimonials', 'contact', 'footer'],
  },
  {
    id: 'marketplace',
    name: 'Marketplace',
    description: 'Hero → Features → Testimonials → Pricing → CTA → Footer',
    defaultComponents: ['hero', 'features', 'testimonials', 'pricing', 'cta', 'footer'],
  },
  {
    id: 'landing',
    name: 'Landing Page',
    description: 'Hero → CTA → About → Footer',
    defaultComponents: ['hero', 'cta', 'about', 'footer'],
  },
];

// --- Color themes ---
interface ColorTheme {
  id: string;
  name: string;
  primary: number;
  secondary: number;
  accent: number;
  bg: number;
  text: number;
}

const COLOR_THEMES: ColorTheme[] = [
  { id: 'ocean', name: 'Ocean', primary: 0x2196f3, secondary: 0x1565c0, accent: 0x00bcd4, bg: 0x0d1b2a, text: 0xffffff },
  { id: 'sunset', name: 'Sunset', primary: 0xff6b35, secondary: 0xf7c59f, accent: 0xef233c, bg: 0x2b2d42, text: 0xffffff },
  { id: 'forest', name: 'Forest', primary: 0x2ecc71, secondary: 0x27ae60, accent: 0xf39c12, bg: 0x1a2e1a, text: 0xffffff },
  { id: 'royal', name: 'Royal', primary: 0x9b59b6, secondary: 0x8e44ad, accent: 0xdaa520, bg: 0x1a1a2e, text: 0xffffff },
  { id: 'minimal', name: 'Minimal', primary: 0x333333, secondary: 0x555555, accent: 0xe74c3c, bg: 0xf5f5f5, text: 0x222222 },
  { id: 'neon', name: 'Neon', primary: 0x00ff88, secondary: 0xff0080, accent: 0xffff00, bg: 0x0a0a1a, text: 0xffffff },
];

// --- Component default content ---
function getDefaultContent(type: ComponentType, startupName: string, problemSummary: string): Record<string, string> {
  switch (type) {
    case 'hero':
      return { heading: startupName, subheading: problemSummary, buttonText: 'Get Started' };
    case 'features':
      return { heading: 'Features', feature1: 'Smart Analytics', feature2: 'Easy Integration', feature3: 'Real-time Updates' };
    case 'testimonials':
      return { heading: 'What People Say', quote1: '"This changed everything for us!"', author1: '— Happy Customer' };
    case 'pricing':
      return { heading: 'Pricing', plan1: 'Free', price1: '$0/mo', plan2: 'Pro', price2: '$29/mo' };
    case 'cta':
      return { heading: 'Ready to Start?', buttonText: 'Sign Up Now' };
    case 'footer':
      return { text: `© 2024 ${startupName}. All rights reserved.`, links: 'Privacy | Terms | Contact' };
    case 'about':
      return { heading: 'About Us', description: `We're solving ${problemSummary.toLowerCase()}.` };
    case 'contact':
      return { heading: 'Contact Us', description: 'Get in touch — we\'d love to hear from you.', email: `hello@${startupName.toLowerCase().replace(/\s+/g, '')}.com` };
  }
}

// Component display config
const COMPONENT_LABELS: Record<ComponentType, string> = {
  hero: '🏠 Hero',
  features: '⭐ Features',
  testimonials: '💬 Testimonials',
  pricing: '💰 Pricing',
  cta: '🚀 CTA Button',
  footer: '📋 Footer',
  about: 'ℹ️ About',
  contact: '✉️ Contact',
};

const ALL_COMPONENT_TYPES: ComponentType[] = ['hero', 'features', 'testimonials', 'pricing', 'cta', 'footer', 'about', 'contact'];

// Canvas component visual height
const COMPONENT_HEIGHT = 70;
const COMPONENT_GAP = 4;
const CANVAS_X = 200;
const CANVAS_WIDTH = 420;
const CANVAS_TOP = 60;
const SIDEBAR_WIDTH = 170;

export class WebsiteBuilderScene extends Phaser.Scene {
  private startupName!: string;
  private chosenProblem!: DiscoveredProblem;
  private websiteState!: WebsiteState;
  private currentTheme!: ColorTheme;

  // UI state
  private phase: 'template' | 'editor' | 'preview' = 'template';
  private sidebarBlocks: Phaser.GameObjects.Container[] = [];
  private canvasBlocks: Phaser.GameObjects.Container[] = [];
  private canvasBlockData: WebsiteComponent[] = [];
  private draggingFromSidebar = false;
  private dragSourceType: ComponentType | null = null;

  // UI containers
  private templateContainer!: Phaser.GameObjects.Container;
  private editorContainer!: Phaser.GameObjects.Container;
  private previewContainer!: Phaser.GameObjects.Container;

  // Editor sub-elements
  private sidebarContainer!: Phaser.GameObjects.Container;
  private canvasContainer!: Phaser.GameObjects.Container;
  private topBar!: Phaser.GameObjects.Container;
  private themePanel!: Phaser.GameObjects.Container;
  private canvasDropZone!: Phaser.GameObjects.Zone;

  // Inline editing
  private editingDom: Phaser.GameObjects.DOMElement | null = null;

  constructor() {
    super({ key: 'WebsiteBuilderScene' });
  }

  init(data: { startupName: string; chosenProblem: DiscoveredProblem; existingWebsite?: WebsiteState }): void {
    this.startupName = data.startupName;
    this.chosenProblem = data.chosenProblem;
    if (data.existingWebsite && data.existingWebsite.components.length > 0) {
      this.websiteState = data.existingWebsite;
      this.currentTheme = COLOR_THEMES.find(t => t.id === data.existingWebsite!.colorTheme) || COLOR_THEMES[0];
    } else {
      this.websiteState = {
        templateId: '',
        components: [],
        colorTheme: 'ocean',
        published: false,
      };
      this.currentTheme = COLOR_THEMES[0];
    }
  }

  create(): void {
    // Single camera at zoom 1 — this is a full-screen UI scene
    this.cameras.main.setBackgroundColor('#111122');

    // If we already have components (returning to editor), skip template picker
    if (this.websiteState.components.length > 0) {
      this.phase = 'editor';
      this.createEditorUI();
      this.rebuildCanvas();
    } else {
      this.phase = 'template';
      this.createTemplatePicker();
    }

    // Escape to go back
    this.input.keyboard!.on('keydown-ESC', () => {
      if (this.editingDom) {
        this.finishInlineEdit();
        return;
      }
      if (this.phase === 'preview') {
        this.exitPreview();
      } else {
        this.goBack();
      }
    });
  }

  // =========================================
  // TEMPLATE PICKER
  // =========================================
  private createTemplatePicker(): void {
    this.templateContainer = this.add.container(0, 0);

    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    // Title
    this.templateContainer.add(
      this.add.text(w / 2, 40, 'CHOOSE A TEMPLATE', {
        fontSize: '22px',
        fontFamily: 'monospace',
        color: '#daa520',
        fontStyle: 'bold',
      }).setOrigin(0.5)
    );

    this.templateContainer.add(
      this.add.text(w / 2, 70, `Building website for: ${this.startupName}`, {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#888888',
      }).setOrigin(0.5)
    );

    // Template cards
    const cardW = 160;
    const cardH = 180;
    const gap = 20;
    const totalW = TEMPLATES.length * cardW + (TEMPLATES.length - 1) * gap;
    const startX = (w - totalW) / 2 + cardW / 2;

    TEMPLATES.forEach((template, i) => {
      const cx = startX + i * (cardW + gap);
      const cy = h / 2 + 10;

      const card = this.add.container(cx, cy);

      const bg = this.add.rectangle(0, 0, cardW, cardH, 0x1a1a2e, 0.95)
        .setStrokeStyle(2, 0x4a90d9)
        .setInteractive({ useHandCursor: true });
      card.add(bg);

      card.add(this.add.text(0, -cardH / 2 + 20, template.name, {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#ffffff',
        fontStyle: 'bold',
      }).setOrigin(0.5));

      // Mini preview — show component blocks
      const previewY = -30;
      template.defaultComponents.forEach((compType, j) => {
        const blockH = 14;
        const blockY = previewY + j * (blockH + 2);
        card.add(this.add.rectangle(0, blockY, cardW - 30, blockH, 0x4a90d9, 0.4)
          .setStrokeStyle(1, 0x4a90d9, 0.6));
        card.add(this.add.text(0, blockY, compType, {
          fontSize: '8px',
          fontFamily: 'monospace',
          color: '#aaaaaa',
        }).setOrigin(0.5));
      });

      card.add(this.add.text(0, cardH / 2 - 20, 'Click to Select', {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#666666',
      }).setOrigin(0.5));

      // Hover effects
      bg.on('pointerover', () => bg.setStrokeStyle(2, 0xdaa520));
      bg.on('pointerout', () => bg.setStrokeStyle(2, 0x4a90d9));
      bg.on('pointerdown', () => this.selectTemplate(template));

      this.templateContainer.add(card);
    });

    // Back hint
    this.templateContainer.add(
      this.add.text(w / 2, h - 30, '[ESC] Back to World', {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: '#555555',
      }).setOrigin(0.5)
    );
  }

  private selectTemplate(template: TemplateDefinition): void {
    this.websiteState.templateId = template.id;
    this.websiteState.components = template.defaultComponents.map((type, i) => ({
      id: `comp_${type}_${Date.now()}_${i}`,
      type,
      content: getDefaultContent(type, this.startupName, this.chosenProblem.summary),
      order: i,
    }));

    this.templateContainer.destroy();
    this.phase = 'editor';
    this.createEditorUI();
    this.rebuildCanvas();
  }

  // =========================================
  // EDITOR UI
  // =========================================
  private createEditorUI(): void {
    this.editorContainer = this.add.container(0, 0);

    this.createTopBar();
    this.createSidebar();
    this.createCanvasArea();
    this.createThemePanel();
  }

  private createTopBar(): void {
    const w = this.cameras.main.width;
    this.topBar = this.add.container(0, 0);

    // Top bar background
    this.topBar.add(this.add.rectangle(w / 2, 22, w, 44, 0x0d1117));

    // Title
    this.topBar.add(this.add.text(SIDEBAR_WIDTH + 20, 14, `${this.startupName} — Website Builder`, {
      fontSize: '14px',
      fontFamily: 'monospace',
      color: '#daa520',
      fontStyle: 'bold',
    }));

    // Preview button
    const previewBtn = this.add.text(w - 230, 10, '[ 👁 Preview ]', {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#4a90d9',
      backgroundColor: '#1a1a2e',
      padding: { x: 8, y: 4 },
    }).setInteractive({ useHandCursor: true });
    previewBtn.on('pointerdown', () => this.enterPreview());
    previewBtn.on('pointerover', () => previewBtn.setColor('#ffffff'));
    previewBtn.on('pointerout', () => previewBtn.setColor('#4a90d9'));
    this.topBar.add(previewBtn);

    // Publish button
    const publishBtn = this.add.text(w - 110, 10, '[ 🚀 Publish ]', {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#2ecc71',
      backgroundColor: '#1a1a2e',
      padding: { x: 8, y: 4 },
    }).setInteractive({ useHandCursor: true });
    publishBtn.on('pointerdown', () => this.publishWebsite());
    publishBtn.on('pointerover', () => publishBtn.setColor('#ffffff'));
    publishBtn.on('pointerout', () => publishBtn.setColor('#2ecc71'));
    this.topBar.add(publishBtn);

    // Back button
    const backBtn = this.add.text(10, 10, '[ ← Back ]', {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#888888',
      backgroundColor: '#1a1a2e',
      padding: { x: 8, y: 4 },
    }).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.goBack());
    backBtn.on('pointerover', () => backBtn.setColor('#ffffff'));
    backBtn.on('pointerout', () => backBtn.setColor('#888888'));
    this.topBar.add(backBtn);

    this.editorContainer.add(this.topBar);
  }

  private createSidebar(): void {
    this.sidebarContainer = this.add.container(0, 0);

    // Sidebar background
    this.sidebarContainer.add(
      this.add.rectangle(SIDEBAR_WIDTH / 2, this.cameras.main.height / 2 + 22, SIDEBAR_WIDTH, this.cameras.main.height - 44, 0x16213e, 0.95)
    );

    // Sidebar title
    this.sidebarContainer.add(
      this.add.text(SIDEBAR_WIDTH / 2, CANVAS_TOP + 5, 'COMPONENTS', {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: '#daa520',
        fontStyle: 'bold',
      }).setOrigin(0.5)
    );

    // Create sidebar blocks for each component type
    this.rebuildSidebar();

    this.editorContainer.add(this.sidebarContainer);
  }

  private rebuildSidebar(): void {
    // Clear old sidebar blocks
    for (const block of this.sidebarBlocks) {
      block.destroy();
    }
    this.sidebarBlocks = [];

    const usedTypes = new Set(this.websiteState.components.map(c => c.type));
    let yOffset = CANVAS_TOP + 30;

    ALL_COMPONENT_TYPES.forEach((type) => {
      const isUsed = usedTypes.has(type);
      const block = this.createSidebarBlock(type, SIDEBAR_WIDTH / 2, yOffset, isUsed);
      this.sidebarContainer.add(block);
      this.sidebarBlocks.push(block);
      yOffset += 40;
    });
  }

  private createSidebarBlock(type: ComponentType, x: number, y: number, isUsed: boolean): Phaser.GameObjects.Container {
    const block = this.add.container(x, y);
    const blockW = SIDEBAR_WIDTH - 20;
    const blockH = 32;

    const bg = this.add.rectangle(0, 0, blockW, blockH, isUsed ? 0x0d1117 : 0x1a2744, 0.9)
      .setStrokeStyle(1, isUsed ? 0x333333 : 0x4a90d9);
    block.add(bg);

    const label = this.add.text(0, 0, COMPONENT_LABELS[type], {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: isUsed ? '#555555' : '#cccccc',
    }).setOrigin(0.5);
    block.add(label);

    if (!isUsed) {
      bg.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(bg);

      bg.on('dragstart', () => {
        this.draggingFromSidebar = true;
        this.dragSourceType = type;
        block.setAlpha(0.5);
      });

      bg.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        // Convert drag position relative to the container's parent position
        block.x = x + dragX;
        block.y = y + dragY;
      });

      bg.on('dragend', (_pointer: Phaser.Input.Pointer) => {
        block.setAlpha(1);
        // Check if dropped on canvas area
        const worldX = block.x + (block.parentContainer ? block.parentContainer.x : 0);
        if (this.draggingFromSidebar && this.dragSourceType &&
            worldX > CANVAS_X - 20 && worldX < CANVAS_X + CANVAS_WIDTH + 20) {
          this.addComponentToCanvas(this.dragSourceType);
        }
        // Reset position
        block.x = x;
        block.y = y;
        this.draggingFromSidebar = false;
        this.dragSourceType = null;
      });
    }

    return block;
  }

  private createCanvasArea(): void {
    this.canvasContainer = this.add.container(0, 0);

    // Canvas background (website preview area)
    const canvasH = this.cameras.main.height - CANVAS_TOP - 10;
    this.canvasContainer.add(
      this.add.rectangle(CANVAS_X + CANVAS_WIDTH / 2, CANVAS_TOP + canvasH / 2, CANVAS_WIDTH, canvasH, 0x0a0a1a, 0.8)
        .setStrokeStyle(1, 0x333333)
    );

    // "Website" header bar
    this.canvasContainer.add(
      this.add.rectangle(CANVAS_X + CANVAS_WIDTH / 2, CANVAS_TOP + 12, CANVAS_WIDTH - 4, 20, 0x1a1a2e)
    );
    this.canvasContainer.add(
      this.add.text(CANVAS_X + CANVAS_WIDTH / 2, CANVAS_TOP + 12, `🌐 ${this.startupName.toLowerCase().replace(/\s+/g, '')}.com`, {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#888888',
      }).setOrigin(0.5)
    );

    // Drop zone for drag-and-drop
    this.canvasDropZone = this.add.zone(CANVAS_X + CANVAS_WIDTH / 2, this.cameras.main.height / 2, CANVAS_WIDTH, this.cameras.main.height - CANVAS_TOP);
    this.canvasContainer.add(this.canvasDropZone);

    // Empty state text
    this.canvasContainer.add(
      this.add.text(CANVAS_X + CANVAS_WIDTH / 2, this.cameras.main.height / 2, 'Drag components here\nfrom the sidebar', {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#444444',
        align: 'center',
      }).setOrigin(0.5)
    );

    this.editorContainer.add(this.canvasContainer);
  }

  private createThemePanel(): void {
    const w = this.cameras.main.width;
    const panelX = CANVAS_X + CANVAS_WIDTH + 15;
    const panelW = w - panelX - 10;
    this.themePanel = this.add.container(0, 0);

    // Panel background
    this.themePanel.add(
      this.add.rectangle(panelX + panelW / 2, this.cameras.main.height / 2 + 22, panelW, this.cameras.main.height - 44, 0x16213e, 0.6)
    );

    // Title
    this.themePanel.add(
      this.add.text(panelX + panelW / 2, CANVAS_TOP + 5, 'THEME', {
        fontSize: '11px',
        fontFamily: 'monospace',
        color: '#daa520',
        fontStyle: 'bold',
      }).setOrigin(0.5)
    );

    // Theme color swatches
    COLOR_THEMES.forEach((theme, i) => {
      const ty = CANVAS_TOP + 30 + i * 45;
      const isSelected = this.currentTheme.id === theme.id;

      const swatchContainer = this.add.container(panelX + panelW / 2, ty);

      // Color preview squares
      const swatchW = 16;
      const colors = [theme.primary, theme.secondary, theme.accent];
      colors.forEach((color, j) => {
        swatchContainer.add(
          this.add.rectangle(-25 + j * (swatchW + 3), 0, swatchW, swatchW, color)
            .setStrokeStyle(1, 0xffffff, 0.3)
        );
      });

      // Theme name
      const nameText = this.add.text(22, 0, theme.name, {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: isSelected ? '#daa520' : '#aaaaaa',
      }).setOrigin(0, 0.5);
      swatchContainer.add(nameText);

      // Selection indicator
      if (isSelected) {
        swatchContainer.add(
          this.add.text(-48, 0, '►', {
            fontSize: '10px',
            fontFamily: 'monospace',
            color: '#daa520',
          }).setOrigin(0.5)
        );
      }

      // Make clickable
      const hitArea = this.add.rectangle(0, 0, panelW - 10, 36, 0x000000, 0.01)
        .setInteractive({ useHandCursor: true });
      swatchContainer.add(hitArea);

      hitArea.on('pointerdown', () => {
        this.currentTheme = theme;
        this.websiteState.colorTheme = theme.id;
        this.refreshThemePanel();
        this.rebuildCanvas();
      });

      this.themePanel.add(swatchContainer);
    });

    // Hints at bottom of theme panel
    this.themePanel.add(
      this.add.text(panelX + panelW / 2, this.cameras.main.height - 80, 'Click text\nto edit', {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#555555',
        align: 'center',
      }).setOrigin(0.5)
    );

    this.themePanel.add(
      this.add.text(panelX + panelW / 2, this.cameras.main.height - 45, '[ESC] Back\n[Preview] Test\n[Publish] Save', {
        fontSize: '9px',
        fontFamily: 'monospace',
        color: '#444444',
        align: 'center',
      }).setOrigin(0.5)
    );

    this.editorContainer.add(this.themePanel);
  }

  private refreshThemePanel(): void {
    this.themePanel.destroy();
    this.createThemePanel();
  }

  // =========================================
  // CANVAS COMPONENTS
  // =========================================
  private addComponentToCanvas(type: ComponentType): void {
    const newComp: WebsiteComponent = {
      id: `comp_${type}_${Date.now()}`,
      type,
      content: getDefaultContent(type, this.startupName, this.chosenProblem.summary),
      order: this.websiteState.components.length,
    };
    this.websiteState.components.push(newComp);
    this.rebuildCanvas();
    this.rebuildSidebar();
  }

  private removeComponent(compId: string): void {
    this.websiteState.components = this.websiteState.components.filter(c => c.id !== compId);
    // Reorder
    this.websiteState.components.forEach((c, i) => c.order = i);
    this.rebuildCanvas();
    this.rebuildSidebar();
  }

  private rebuildCanvas(): void {
    // Destroy old canvas blocks
    for (const block of this.canvasBlocks) {
      block.destroy();
    }
    this.canvasBlocks = [];
    this.canvasBlockData = [...this.websiteState.components].sort((a, b) => a.order - b.order);

    let yPos = CANVAS_TOP + 28;

    this.canvasBlockData.forEach((comp, index) => {
      const block = this.createCanvasBlock(comp, yPos, index);
      if (this.editorContainer) {
        this.editorContainer.add(block);
      } else {
        // Preview mode — add directly to scene
      }
      this.canvasBlocks.push(block);
      yPos += COMPONENT_HEIGHT + COMPONENT_GAP;
    });
  }

  private createCanvasBlock(comp: WebsiteComponent, y: number, _index: number): Phaser.GameObjects.Container {
    const block = this.add.container(CANVAS_X + CANVAS_WIDTH / 2, y + COMPONENT_HEIGHT / 2);
    const blockW = CANVAS_WIDTH - 8;

    // Background with theme color
    const bgColor = this.getComponentBgColor(comp.type);
    const bg = this.add.rectangle(0, 0, blockW, COMPONENT_HEIGHT, bgColor, 0.85)
      .setStrokeStyle(1, this.currentTheme.primary, 0.5);
    block.add(bg);

    // Component type label (small, top-left)
    block.add(this.add.text(-blockW / 2 + 8, -COMPONENT_HEIGHT / 2 + 4, COMPONENT_LABELS[comp.type], {
      fontSize: '8px',
      fontFamily: 'monospace',
      color: Phaser.Display.Color.IntegerToColor(this.currentTheme.accent).rgba,
    }));

    // Render component content based on type
    this.renderComponentContent(block, comp, blockW);

    // X button to remove
    const removeBtn = this.add.text(blockW / 2 - 8, -COMPONENT_HEIGHT / 2 + 4, '✕', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#666666',
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    removeBtn.on('pointerover', () => removeBtn.setColor('#e74c3c'));
    removeBtn.on('pointerout', () => removeBtn.setColor('#666666'));
    removeBtn.on('pointerdown', () => this.removeComponent(comp.id));
    block.add(removeBtn);

    // Make block draggable for reordering
    bg.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(bg);

    const originalY = y + COMPONENT_HEIGHT / 2;
    bg.on('dragstart', (_pointer: Phaser.Input.Pointer) => {
      block.setDepth(100);
      block.setAlpha(0.8);
    });

    bg.on('drag', (_pointer: Phaser.Input.Pointer, _dragX: number, dragY: number) => {
      block.y = originalY + dragY;
    });

    bg.on('dragend', () => {
      block.setDepth(0);
      block.setAlpha(1);

      // Calculate new order based on y position
      const movedTo = block.y;
      const compIndex = this.websiteState.components.findIndex(c => c.id === comp.id);
      if (compIndex === -1) return;

      // Find insert position
      let newIndex = 0;
      const sortedComps = [...this.websiteState.components].sort((a, b) => a.order - b.order);
      for (let i = 0; i < sortedComps.length; i++) {
        const blockY = CANVAS_TOP + 28 + i * (COMPONENT_HEIGHT + COMPONENT_GAP) + COMPONENT_HEIGHT / 2;
        if (movedTo > blockY) {
          newIndex = i + 1;
        }
      }

      // Move component in array
      const [moved] = this.websiteState.components.splice(compIndex, 1);
      if (newIndex > compIndex) newIndex--;
      newIndex = Math.max(0, Math.min(newIndex, this.websiteState.components.length));
      this.websiteState.components.splice(newIndex, 0, moved);
      this.websiteState.components.forEach((c, i) => c.order = i);

      this.rebuildCanvas();
    });

    return block;
  }

  private getComponentBgColor(type: ComponentType): number {
    const theme = this.currentTheme;
    switch (type) {
      case 'hero': return theme.bg;
      case 'features': return Phaser.Display.Color.IntegerToColor(theme.bg).brighten(10).color;
      case 'testimonials': return Phaser.Display.Color.IntegerToColor(theme.bg).brighten(5).color;
      case 'pricing': return Phaser.Display.Color.IntegerToColor(theme.bg).brighten(15).color;
      case 'cta': return Phaser.Display.Color.IntegerToColor(theme.primary).darken(40).color;
      case 'footer': return Phaser.Display.Color.IntegerToColor(theme.bg).darken(10).color;
      case 'about': return Phaser.Display.Color.IntegerToColor(theme.bg).brighten(8).color;
      case 'contact': return Phaser.Display.Color.IntegerToColor(theme.bg).brighten(12).color;
    }
  }

  private renderComponentContent(block: Phaser.GameObjects.Container, comp: WebsiteComponent, blockW: number): void {
    const theme = this.currentTheme;
    const primaryColor = Phaser.Display.Color.IntegerToColor(theme.primary).rgba;
    const accentColor = Phaser.Display.Color.IntegerToColor(theme.accent).rgba;
    const textColor = Phaser.Display.Color.IntegerToColor(theme.text).rgba;

    switch (comp.type) {
      case 'hero': {
        const heading = this.add.text(0, -10, comp.content.heading || '', {
          fontSize: '16px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        heading.on('pointerdown', () => this.startInlineEdit(comp, 'heading', heading));
        block.add(heading);

        const sub = this.add.text(0, 10, comp.content.subheading || '', {
          fontSize: '9px', fontFamily: 'monospace', color: textColor,
          wordWrap: { width: blockW - 40 },
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        sub.on('pointerdown', () => this.startInlineEdit(comp, 'subheading', sub));
        block.add(sub);
        break;
      }
      case 'features': {
        block.add(this.createEditableText(comp, 'heading', 0, -18, {
          fontSize: '12px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }));
        const featureText = `${comp.content.feature1}  •  ${comp.content.feature2}  •  ${comp.content.feature3}`;
        block.add(this.add.text(0, 5, featureText, {
          fontSize: '9px', fontFamily: 'monospace', color: textColor,
          wordWrap: { width: blockW - 30 },
        }).setOrigin(0.5));
        break;
      }
      case 'testimonials': {
        block.add(this.createEditableText(comp, 'heading', 0, -20, {
          fontSize: '12px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }));
        block.add(this.add.text(0, 2, comp.content.quote1 || '', {
          fontSize: '9px', fontFamily: 'monospace', color: accentColor, fontStyle: 'italic',
          wordWrap: { width: blockW - 40 },
        }).setOrigin(0.5));
        block.add(this.add.text(0, 18, comp.content.author1 || '', {
          fontSize: '8px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        break;
      }
      case 'pricing': {
        block.add(this.createEditableText(comp, 'heading', 0, -22, {
          fontSize: '12px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }));
        block.add(this.add.text(-50, 5, `${comp.content.plan1}: ${comp.content.price1}`, {
          fontSize: '10px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        block.add(this.add.text(50, 5, `${comp.content.plan2}: ${comp.content.price2}`, {
          fontSize: '10px', fontFamily: 'monospace', color: accentColor,
        }).setOrigin(0.5));
        break;
      }
      case 'cta': {
        block.add(this.createEditableText(comp, 'heading', 0, -14, {
          fontSize: '12px', fontFamily: 'monospace', color: textColor, fontStyle: 'bold',
        }));
        // CTA button visual
        const btnBg = this.add.rectangle(0, 12, 120, 24, theme.accent)
          .setStrokeStyle(1, 0xffffff, 0.3);
        block.add(btnBg);
        block.add(this.createEditableText(comp, 'buttonText', 0, 12, {
          fontSize: '10px', fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold',
        }));
        break;
      }
      case 'footer': {
        block.add(this.createEditableText(comp, 'text', 0, -8, {
          fontSize: '9px', fontFamily: 'monospace', color: textColor,
        }));
        block.add(this.add.text(0, 10, comp.content.links || '', {
          fontSize: '8px', fontFamily: 'monospace', color: primaryColor,
        }).setOrigin(0.5));
        break;
      }
      case 'about': {
        block.add(this.createEditableText(comp, 'heading', 0, -18, {
          fontSize: '12px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }));
        block.add(this.createEditableText(comp, 'description', 0, 5, {
          fontSize: '9px', fontFamily: 'monospace', color: textColor,
          wordWrap: { width: blockW - 40 },
        }));
        break;
      }
      case 'contact': {
        block.add(this.createEditableText(comp, 'heading', 0, -20, {
          fontSize: '12px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }));
        block.add(this.add.text(0, 0, comp.content.description || '', {
          fontSize: '9px', fontFamily: 'monospace', color: textColor,
          wordWrap: { width: blockW - 40 },
        }).setOrigin(0.5));
        block.add(this.add.text(0, 16, comp.content.email || '', {
          fontSize: '9px', fontFamily: 'monospace', color: accentColor,
        }).setOrigin(0.5));
        break;
      }
    }
  }

  private createEditableText(
    comp: WebsiteComponent,
    field: string,
    x: number,
    y: number,
    style: Phaser.Types.GameObjects.Text.TextStyle
  ): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, comp.content[field] || '', style)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    text.on('pointerdown', () => this.startInlineEdit(comp, field, text));
    return text;
  }

  // =========================================
  // INLINE TEXT EDITING
  // =========================================
  private startInlineEdit(comp: WebsiteComponent, field: string, textObj: Phaser.GameObjects.Text): void {
    if (this.editingDom) {
      this.finishInlineEdit();
    }

    // Get world position of text object
    const worldPos = textObj.getWorldTransformMatrix();
    const inputW = Math.max(200, textObj.width + 40);

    const currentValue = comp.content[field] || '';
    const inputHTML = `<input type="text" id="inline-edit-input"
      value="${currentValue.replace(/"/g, '&quot;')}"
      style="
        width: ${inputW}px;
        padding: 4px 8px;
        font-family: monospace;
        font-size: ${textObj.style.fontSize};
        background: #16213e;
        border: 2px solid #daa520;
        color: #ffffff;
        outline: none;
        text-align: center;
      " />`;

    this.editingDom = this.add.dom(worldPos.tx, worldPos.ty).createFromHTML(inputHTML);

    // Store reference for cleanup
    const compId = comp.id;
    const fieldName = field;

    this.time.delayedCall(50, () => {
      const inputEl = document.getElementById('inline-edit-input') as HTMLInputElement;
      if (inputEl) {
        inputEl.focus();
        inputEl.select();

        inputEl.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            this.finishInlineEdit();
          }
          e.stopPropagation(); // Prevent Phaser from catching these keys
        });
      }
    });

    // Store editing context
    (this.editingDom as any)._editCompId = compId;
    (this.editingDom as any)._editField = fieldName;
  }

  private finishInlineEdit(): void {
    if (!this.editingDom) return;

    const inputEl = document.getElementById('inline-edit-input') as HTMLInputElement;
    const compId = (this.editingDom as any)._editCompId as string;
    const field = (this.editingDom as any)._editField as string;

    if (inputEl && compId && field) {
      const newValue = inputEl.value.trim();
      const comp = this.websiteState.components.find(c => c.id === compId);
      if (comp && newValue) {
        comp.content[field] = newValue;
      }
    }

    this.editingDom.destroy();
    this.editingDom = null;
    this.rebuildCanvas();
  }

  // =========================================
  // PREVIEW MODE
  // =========================================
  private enterPreview(): void {
    if (this.editingDom) this.finishInlineEdit();

    this.phase = 'preview';
    this.editorContainer.setVisible(false);

    this.previewContainer = this.add.container(0, 0);
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    // Full-screen preview background
    this.previewContainer.add(this.add.rectangle(w / 2, h / 2, w, h, this.currentTheme.bg));

    // Browser chrome at top
    this.previewContainer.add(this.add.rectangle(w / 2, 15, w - 40, 26, 0x1a1a2e).setStrokeStyle(1, 0x333333));
    this.previewContainer.add(this.add.text(w / 2, 15, `🌐 ${this.startupName.toLowerCase().replace(/\s+/g, '')}.com`, {
      fontSize: '11px', fontFamily: 'monospace', color: '#888888',
    }).setOrigin(0.5));

    // Render components in preview
    const previewW = w - 80;
    let yPos = 40;

    const sortedComps = [...this.websiteState.components].sort((a, b) => a.order - b.order);
    for (const comp of sortedComps) {
      const blockH = this.getPreviewBlockHeight(comp.type);
      const bgColor = this.getComponentBgColor(comp.type);

      this.previewContainer.add(
        this.add.rectangle(w / 2, yPos + blockH / 2, previewW, blockH, bgColor, 0.9)
      );

      this.renderPreviewContent(comp, w / 2, yPos, previewW, blockH);
      yPos += blockH + 2;
    }

    // Exit preview hint
    const exitText = this.add.text(w / 2, h - 20, '[ESC] Exit Preview', {
      fontSize: '11px', fontFamily: 'monospace', color: '#666666',
    }).setOrigin(0.5);
    this.previewContainer.add(exitText);
  }

  private getPreviewBlockHeight(type: ComponentType): number {
    switch (type) {
      case 'hero': return 120;
      case 'features': return 80;
      case 'testimonials': return 70;
      case 'pricing': return 80;
      case 'cta': return 60;
      case 'footer': return 40;
      case 'about': return 70;
      case 'contact': return 70;
    }
  }

  private renderPreviewContent(comp: WebsiteComponent, cx: number, y: number, _blockW: number, _blockH: number): void {
    const theme = this.currentTheme;
    const primaryColor = Phaser.Display.Color.IntegerToColor(theme.primary).rgba;
    const accentColor = Phaser.Display.Color.IntegerToColor(theme.accent).rgba;
    const textColor = Phaser.Display.Color.IntegerToColor(theme.text).rgba;

    switch (comp.type) {
      case 'hero':
        this.previewContainer.add(this.add.text(cx, y + 30, comp.content.heading || '', {
          fontSize: '24px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 60, comp.content.subheading || '', {
          fontSize: '12px', fontFamily: 'monospace', color: textColor, wordWrap: { width: 500 },
        }).setOrigin(0.5));
        // Button
        this.previewContainer.add(this.add.rectangle(cx, y + 90, 140, 28, theme.accent));
        this.previewContainer.add(this.add.text(cx, y + 90, comp.content.buttonText || '', {
          fontSize: '12px', fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold',
        }).setOrigin(0.5));
        break;
      case 'features':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '16px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 45, `${comp.content.feature1}  •  ${comp.content.feature2}  •  ${comp.content.feature3}`, {
          fontSize: '11px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        break;
      case 'testimonials':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '14px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 38, comp.content.quote1 || '', {
          fontSize: '11px', fontFamily: 'monospace', color: accentColor, fontStyle: 'italic',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 55, comp.content.author1 || '', {
          fontSize: '10px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        break;
      case 'pricing':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '14px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx - 80, y + 45, `${comp.content.plan1}\n${comp.content.price1}`, {
          fontSize: '12px', fontFamily: 'monospace', color: textColor, align: 'center',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx + 80, y + 45, `${comp.content.plan2}\n${comp.content.price2}`, {
          fontSize: '12px', fontFamily: 'monospace', color: accentColor, align: 'center',
        }).setOrigin(0.5));
        break;
      case 'cta':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '14px', fontFamily: 'monospace', color: textColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.rectangle(cx, y + 38, 160, 28, theme.accent));
        this.previewContainer.add(this.add.text(cx, y + 38, comp.content.buttonText || '', {
          fontSize: '12px', fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold',
        }).setOrigin(0.5));
        break;
      case 'footer':
        this.previewContainer.add(this.add.text(cx, y + 12, comp.content.text || '', {
          fontSize: '10px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 28, comp.content.links || '', {
          fontSize: '9px', fontFamily: 'monospace', color: primaryColor,
        }).setOrigin(0.5));
        break;
      case 'about':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '14px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 42, comp.content.description || '', {
          fontSize: '11px', fontFamily: 'monospace', color: textColor, wordWrap: { width: 500 },
        }).setOrigin(0.5));
        break;
      case 'contact':
        this.previewContainer.add(this.add.text(cx, y + 15, comp.content.heading || '', {
          fontSize: '14px', fontFamily: 'monospace', color: primaryColor, fontStyle: 'bold',
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 38, comp.content.description || '', {
          fontSize: '11px', fontFamily: 'monospace', color: textColor,
        }).setOrigin(0.5));
        this.previewContainer.add(this.add.text(cx, y + 55, comp.content.email || '', {
          fontSize: '10px', fontFamily: 'monospace', color: accentColor,
        }).setOrigin(0.5));
        break;
    }
  }

  private exitPreview(): void {
    this.phase = 'editor';
    this.previewContainer.destroy();
    this.editorContainer.setVisible(true);
  }

  // =========================================
  // PUBLISH & NAVIGATION
  // =========================================
  private publishWebsite(): void {
    if (this.editingDom) this.finishInlineEdit();

    this.websiteState.published = true;

    // Save to registry for cross-scene access
    const startup: StartupState = {
      name: this.startupName,
      chosenProblem: this.chosenProblem,
      website: { ...this.websiteState },
    };
    this.registry.set('startup', startup);

    // Show publish animation
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7).setDepth(500);
    const publishText = this.add.text(w / 2, h / 2 - 20, '🚀 Website Published!', {
      fontSize: '24px', fontFamily: 'monospace', color: '#2ecc71', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(501);
    const subText = this.add.text(w / 2, h / 2 + 20, `${this.startupName.toLowerCase().replace(/\s+/g, '')}.com is live!`, {
      fontSize: '14px', fontFamily: 'monospace', color: '#aaaaaa',
    }).setOrigin(0.5).setDepth(501);

    this.tweens.add({
      targets: [overlay, publishText, subText],
      alpha: 0,
      delay: 2000,
      duration: 600,
      onComplete: () => {
        overlay.destroy();
        publishText.destroy();
        subText.destroy();
        this.goBack();
      },
    });
  }

  private goBack(): void {
    if (this.editingDom) this.finishInlineEdit();

    // Save current state to registry even if not published
    const startup: StartupState = {
      name: this.startupName,
      chosenProblem: this.chosenProblem,
      website: { ...this.websiteState },
    };
    this.registry.set('startup', startup);

    this.scene.start('GameScene');
  }
}
