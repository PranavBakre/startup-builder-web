import Phaser from 'phaser';
import { DiscoveredProblem } from '../data/types';

export class NotebookSystem {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private isOpen = false;
  private problems: DiscoveredProblem[] = [];
  private chosenProblem: DiscoveredProblem | null = null;
  private selectedIndex = 0;
  private startupName: string | null = null;
  private isNamingActive = false;
  private namingContainer: Phaser.GameObjects.Container | null = null;
  private onStartupNamedCallback?: (name: string) => void;

  private titleText!: Phaser.GameObjects.Text;
  private itemTexts: Phaser.GameObjects.Text[] = [];
  private detailText!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  private chosenText!: Phaser.GameObjects.Text;
  private background!: Phaser.GameObjects.Rectangle;
  private overlay!: Phaser.GameObjects.Rectangle;

  private nKey: Phaser.Input.Keyboard.Key;
  private escKey: Phaser.Input.Keyboard.Key;
  private upKey: Phaser.Input.Keyboard.Key;
  private downKey: Phaser.Input.Keyboard.Key;
  private enterKey: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const cam = scene.cameras.main;

    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(200);

    this.overlay = scene.add.rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0x000000, 0.6);
    this.container.add(this.overlay);

    const panelW = 600;
    const panelH = 440;
    const panelX = cam.width / 2;
    const panelY = cam.height / 2;

    this.background = scene.add.rectangle(panelX, panelY, panelW, panelH, 0x1a1a2e, 0.95)
      .setStrokeStyle(2, 0xdaa520);
    this.container.add(this.background);

    this.titleText = scene.add.text(panelX, panelY - panelH / 2 + 20, 'FOUNDER\'S NOTEBOOK', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#daa520',
      fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.container.add(this.titleText);

    this.chosenText = scene.add.text(panelX, panelY - panelH / 2 + 48, '', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#2ecc71',
    }).setOrigin(0.5, 0);
    this.container.add(this.chosenText);

    // Problem list on the left
    for (let i = 0; i < 10; i++) {
      const t = scene.add.text(panelX - panelW / 2 + 20, panelY - panelH / 2 + 75 + i * 28, '', {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#cccccc',
      });
      this.itemTexts.push(t);
      this.container.add(t);
    }

    // Detail panel at bottom
    this.detailText = scene.add.text(panelX - panelW / 2 + 20, panelY + panelH / 2 - 110, '', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#aaaaaa',
      wordWrap: { width: panelW - 40 },
    });
    this.container.add(this.detailText);

    this.instructionText = scene.add.text(panelX, panelY + panelH / 2 - 20, '[Arrow Keys: Navigate] [Enter: Choose Problem] [N / Esc: Close]', {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#666666',
    }).setOrigin(0.5, 1);
    this.container.add(this.instructionText);

    this.container.setVisible(false);

    this.nKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.N);
    this.escKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.upKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.downKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.enterKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
  }

  addProblem(problem: DiscoveredProblem): void {
    if (this.problems.find(p => p.id === problem.id)) return;
    this.problems.push(problem);
  }

  getDiscoveredCount(): number {
    return this.problems.length;
  }

  getChosenProblem(): DiscoveredProblem | null {
    return this.chosenProblem;
  }

  getStartupName(): string | null {
    return this.startupName;
  }

  getIsNamingActive(): boolean {
    return this.isNamingActive;
  }

  onStartupNamed(callback: (name: string) => void): void {
    this.onStartupNamedCallback = callback;
  }

  update(): void {
    // Block all input during startup naming
    if (this.isNamingActive) return;

    if (Phaser.Input.Keyboard.JustDown(this.nKey)) {
      if (this.isOpen) {
        this.close();
      } else {
        this.open();
      }
      return;
    }

    if (!this.isOpen) return;

    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.close();
      return;
    }

    if (this.problems.length === 0) return;

    if (Phaser.Input.Keyboard.JustDown(this.upKey)) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.render();
    } else if (Phaser.Input.Keyboard.JustDown(this.downKey)) {
      this.selectedIndex = Math.min(this.problems.length - 1, this.selectedIndex + 1);
      this.render();
    } else if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
      this.chooseProblem(this.selectedIndex);
    }
  }

  private open(): void {
    this.isOpen = true;
    this.container.setVisible(true);
    this.render();
  }

  private close(): void {
    this.isOpen = false;
    this.container.setVisible(false);
  }

  private chooseProblem(index: number): void {
    if (index < 0 || index >= this.problems.length) return;
    this.chosenProblem = this.problems[index];
    this.chosenText.setText(`Startup Direction: ${this.chosenProblem.title}`);
    this.render();

    // Flash confirmation
    const cam = this.scene.cameras.main;
    const confirmText = this.scene.add.text(cam.width / 2, cam.height / 2 - 40, `You've chosen: ${this.chosenProblem.title}!`, {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#2ecc71',
      fontStyle: 'bold',
      backgroundColor: '#1a1a2e',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(300);

    // Register with UI camera only
    cam.ignore(confirmText);

    this.scene.tweens.add({
      targets: confirmText,
      alpha: 0,
      delay: 1500,
      duration: 500,
      onComplete: () => {
        confirmText.destroy();
        // After confirming problem, trigger startup naming
        if (!this.startupName) {
          this.close();
          this.showNamingPrompt();
        }
      },
    });
  }

  private showNamingPrompt(): void {
    this.isNamingActive = true;
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.namingContainer = this.scene.add.container(0, 0).setScrollFactor(0).setDepth(400);

    // Overlay
    const overlay = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7);
    this.namingContainer.add(overlay);

    // Panel
    const panelW = 500;
    const panelH = 220;
    const panel = this.scene.add.rectangle(w / 2, h / 2, panelW, panelH, 0x1a1a2e, 0.95)
      .setStrokeStyle(2, 0xdaa520);
    this.namingContainer.add(panel);

    // Title
    const title = this.scene.add.text(w / 2, h / 2 - 80, 'NAME YOUR STARTUP', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#daa520',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.namingContainer.add(title);

    // Subtitle
    const subtitle = this.scene.add.text(w / 2, h / 2 - 50, `Solving: ${this.chosenProblem!.title}`, {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#888888',
    }).setOrigin(0.5);
    this.namingContainer.add(subtitle);

    // Pure Phaser text-based input (no DOM — avoids camera zoom positioning issues)
    let inputValue = '';
    const maxLength = 30;

    // Input display background
    const inputBg = this.scene.add.rectangle(w / 2, h / 2 - 5, 320, 36, 0x16213e)
      .setStrokeStyle(2, 0x4a90d9);
    this.namingContainer.add(inputBg);

    // Input text display
    const inputDisplay = this.scene.add.text(w / 2, h / 2 - 5, '|', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.namingContainer.add(inputDisplay);

    // Blinking cursor
    this.scene.tweens.add({
      targets: inputDisplay,
      alpha: { from: 1, to: 0.4 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    const updateDisplay = () => {
      inputDisplay.setAlpha(1);
      inputDisplay.setText(inputValue.length > 0 ? inputValue + '|' : '|');
    };

    // Instructions
    const instructions = this.scene.add.text(w / 2, h / 2 + 50, 'Type a name, press ENTER to confirm', {
      fontSize: '13px',
      fontFamily: 'monospace',
      color: '#666666',
    }).setOrigin(0.5);
    this.namingContainer.add(instructions);

    // Error text (hidden by default)
    const errorText = this.scene.add.text(w / 2, h / 2 + 75, '', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#e74c3c',
    }).setOrigin(0.5);
    this.namingContainer.add(errorText);

    // Register all naming UI with main camera ignore
    cam.ignore(this.namingContainer);

    // Keyboard handler for typing
    const keyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        confirmHandler();
        return;
      }
      if (event.key === 'Backspace') {
        inputValue = inputValue.slice(0, -1);
        updateDisplay();
        return;
      }
      // Only allow printable characters
      if (event.key.length === 1 && inputValue.length < maxLength) {
        inputValue += event.key;
        updateDisplay();
      }
    };

    const confirmHandler = () => {
      const name = inputValue.trim();
      if (name.length < 2) {
        errorText.setText('Name must be at least 2 characters!');
        return;
      }
      this.startupName = name;
      this.isNamingActive = false;

      // Remove keyboard listener
      this.scene.input.keyboard!.off('keydown', keyHandler);

      // Clean up naming UI
      this.namingContainer?.destroy();
      this.namingContainer = null;

      // Show confirmation
      const confirmNotif = this.scene.add.text(w / 2, 60, `"${name}" is born! Head to the Office to build your website.`, {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#2ecc71',
        backgroundColor: '#1a1a2eee',
        padding: { x: 12, y: 6 },
      }).setOrigin(0.5).setScrollFactor(0).setDepth(150);
      cam.ignore(confirmNotif);

      this.scene.tweens.add({
        targets: confirmNotif,
        alpha: 0,
        y: 40,
        delay: 3000,
        duration: 600,
        onComplete: () => confirmNotif.destroy(),
      });

      this.onStartupNamedCallback?.(name);
    };

    // Delay keyboard listener registration so the Enter that chose the problem
    // doesn't immediately trigger the confirm handler
    this.scene.time.delayedCall(300, () => {
      this.scene.input.keyboard!.on('keydown', keyHandler);
    });
  }

  private render(): void {
    if (this.chosenProblem) {
      this.chosenText.setText(`Startup Direction: ${this.chosenProblem.title}`);
    } else {
      this.chosenText.setText('No startup direction chosen yet');
    }

    for (let i = 0; i < this.itemTexts.length; i++) {
      if (i < this.problems.length) {
        const p = this.problems[i];
        const prefix = i === this.selectedIndex ? '> ' : '  ';
        const chosen = this.chosenProblem?.id === p.id ? ' [CHOSEN]' : '';
        this.itemTexts[i].setText(`${prefix}${p.title}${chosen}`);
        this.itemTexts[i].setColor(i === this.selectedIndex ? '#ffffff' : '#999999');
      } else {
        this.itemTexts[i].setText('');
      }
    }

    if (this.problems.length > 0 && this.selectedIndex < this.problems.length) {
      const p = this.problems[this.selectedIndex];
      this.detailText.setText(
        `From: ${p.npcName}  |  Location: ${p.location}\n${p.summary}`
      );
    } else {
      this.detailText.setText('Talk to NPCs to discover startup problems!');
    }
  }

  getIsOpen(): boolean {
    return this.isOpen;
  }

  getUIObjects(): Phaser.GameObjects.GameObject[] {
    return [this.container];
  }
}
