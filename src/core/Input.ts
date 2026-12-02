export interface LookDelta {
  x: number;
  y: number;
}

export class Input {
  private readonly pressed = new Set<string>();
  private readonly virtualPressed = new Set<string>();
  private lookDelta: LookDelta = { x: 0, y: 0 };
  private pointerLocked = false;
  private pendingJumps = 0;
  private dragging = false;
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
    this.dragging = false;
    this.pressed.clear();
    this.clearJumpRequests();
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

  requestJump(): void {
    this.pendingJumps = Math.min(this.pendingJumps + 1, 2);
  }

  consumeJumpRequest(): boolean {
    if (this.pendingJumps === 0) return false;
    this.pendingJumps -= 1;
    return true;
  }

  clearJumpRequests(): void { this.pendingJumps = 0; }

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

  consumeLookDelta(deltaSeconds = 0): LookDelta {
    const current = { ...this.lookDelta };
    this.lookDelta = { x: 0, y: 0 };
    const keySpeed = 740 * deltaSeconds;
    current.x += (Number(this.isDown('ArrowRight')) - Number(this.isDown('ArrowLeft'))) * keySpeed;
    current.y += (Number(this.isDown('ArrowDown')) - Number(this.isDown('ArrowUp'))) * keySpeed;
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
    if (event.pointerType === 'touch' || event.button !== 0) {
      return;
    }

    this.dragging = true;
    this.requestPointerLock();
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.target;
    if (!this.pointerLocked) this.handleBlur();
  };

  private readonly handlePointerLockError = (): void => {
    this.pointerLocked = false;
  };

  private readonly handleBlur = (): void => {
    this.dragging = false;
    this.pressed.clear();
    this.clearJumpRequests();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.handleBlur();
  };

  private readonly handleMouseMove = (event: MouseEvent): void => {
    if (event.buttons === 0) this.dragging = false;
    if (!this.pointerLocked && !this.dragging) {
      return;
    }

    this.lookDelta.x += event.movementX;
    this.lookDelta.y += event.movementY;
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Space' && !event.repeat && !this.pressed.has(event.code)) {
      const editing = event.target instanceof Element && event.target.closest('input, textarea, button, select, dialog, [contenteditable=true]');
      if (!editing) {
        event.preventDefault();
        this.requestJump();
      }
    }
    this.pressed.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };
}
