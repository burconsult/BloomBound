export interface LookDelta {
  x: number;
  y: number;
}

export class Input {
  private readonly pressed = new Set<string>();
  private readonly virtualPressed = new Set<string>();
  private lookDelta: LookDelta = { x: 0, y: 0 };
  private pointerLocked = false;
  private virtualMove: LookDelta = { x: 0, y: 0 };

  constructor(private readonly target: HTMLElement) {
    this.bindEvents();
  }

  get isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  releasePointerLock(): void {
    if (document.pointerLockElement === this.target) {
      document.exitPointerLock();
    }
    this.pointerLocked = false;
    this.pressed.clear();
    this.lookDelta = { x: 0, y: 0 };
  }

  requestPointerLock(): void {
    if (document.pointerLockElement === this.target || this.pointerLocked) {
      return;
    }

    try {
      void Promise.resolve(this.target.requestPointerLock()).catch(() => {
        this.pointerLocked = false;
      });
    } catch { /* pointer lock unavailable */ }
  }

  isDown(code: string): boolean {
    return this.pressed.has(code) || this.virtualPressed.has(code);
  }

  setVirtualKey(code: string, active: boolean): void {
    if (active) {
      this.virtualPressed.add(code);
      return;
    }
    this.virtualPressed.delete(code);
  }

  setVirtualMove(x: number, y: number): void {
    this.virtualMove = {
      x: Math.max(-1, Math.min(1, x)),
      y: Math.max(-1, Math.min(1, y)),
    };
  }

  getVirtualMove(): LookDelta {
    return { ...this.virtualMove };
  }

  addLookDelta(x: number, y: number): void {
    this.lookDelta.x += x;
    this.lookDelta.y += y;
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
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    this.target.removeEventListener('pointerdown', this.handlePointerDown);
    this.virtualPressed.clear();
    this.virtualMove = { x: 0, y: 0 };
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    this.target.addEventListener('pointerdown', this.handlePointerDown);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }

    this.requestPointerLock();
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.target;
    if (!this.pointerLocked) this.pressed.clear();
  };

  private readonly handlePointerLockError = (): void => {
    this.pointerLocked = false;
  };

  private readonly handleBlur = (): void => {
    this.pressed.clear();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.pressed.clear();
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
