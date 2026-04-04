export interface LookDelta {
  x: number;
  y: number;
}

export class Input {
  private readonly pressed = new Set<string>();
  private lookDelta: LookDelta = { x: 0, y: 0 };
  private pointerLocked = false;

  constructor(private readonly target: HTMLElement) {
    this.bindEvents();
  }

  get isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  isDown(code: string): boolean {
    return this.pressed.has(code);
  }

  consumeLookDelta(): LookDelta {
    const current = { ...this.lookDelta };
    this.lookDelta = { x: 0, y: 0 };
    return current;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.target.removeEventListener('pointerdown', this.handlePointerDown);
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.target.addEventListener('pointerdown', this.handlePointerDown);
  }

  private readonly handlePointerDown = (): void => {
    if (!this.pointerLocked) {
      this.target.requestPointerLock();
    }
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.target;
  };

  private readonly handleMouseMove = (event: MouseEvent): void => {
    if (!this.pointerLocked) {
      return;
    }

    this.lookDelta.x += event.movementX;
    this.lookDelta.y += event.movementY;
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.pressed.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };
}
