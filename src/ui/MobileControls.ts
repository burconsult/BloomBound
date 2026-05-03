import type { Input } from '../core/Input';
import { prefersTouchControls } from '../utils/device';

interface MobileControlsCallbacks {
  onActivate: () => void;
  onInteract: () => void;
  onPulse: () => void;
  onGuide: () => void;
}

const JOYSTICK_RADIUS = 46;
const LOOK_SENSITIVITY = 1.15;

export class MobileControls {
  private readonly root = document.createElement('section');
  private readonly stick = document.createElement('div');
  private readonly knob = document.createElement('div');
  private readonly lookPad = document.createElement('div');
  private activeStickPointer: number | null = null;
  private activeLookPointer: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private visible = false;
  private active = true;

  constructor(
    parent: HTMLElement,
    private readonly input: Input,
    private readonly callbacks: MobileControlsCallbacks,
  ) {
    this.root.className = 'mobile-controls';
    this.root.setAttribute('aria-label', 'Mobile touch controls');

    this.lookPad.className = 'mobile-look-pad';
    this.lookPad.setAttribute('aria-label', 'Drag to look around');

    const moveCluster = document.createElement('div');
    moveCluster.className = 'mobile-move-cluster';
    this.stick.className = 'mobile-stick';
    this.knob.className = 'mobile-stick-knob';
    this.stick.appendChild(this.knob);
    const moveLabel = document.createElement('div');
    moveLabel.className = 'mobile-control-label';
    moveLabel.textContent = 'Move';
    moveCluster.append(this.stick, moveLabel);

    const buttons = document.createElement('div');
    buttons.className = 'mobile-action-cluster';
    buttons.append(
      this.createHoldButton('Dash', 'ShiftLeft', callbacks.onActivate),
      this.createTapButton('Jump', 'Space', callbacks.onActivate),
      this.createActionButton('Use', callbacks.onInteract, true),
      this.createActionButton('Pulse', callbacks.onPulse),
      this.createActionButton('Guide', callbacks.onGuide),
    );

    this.root.append(this.lookPad, moveCluster, buttons);
    parent.appendChild(this.root);

    this.bindStick();
    this.bindLookPad();
    this.setVisible(prefersTouchControls());
  }

  setActive(active: boolean): void {
    if (this.active === active) {
      return;
    }

    this.active = active;
    this.root.classList.toggle('is-disabled', !active);
    this.root
      .querySelectorAll<HTMLButtonElement>('button')
      .forEach((button) => {
        button.disabled = !active;
      });

    if (!active) {
      this.resetStick();
      this.resetLook();
      this.input.setVirtualKey('ShiftLeft', false);
      this.input.setVirtualKey('Space', false);
    }
  }

  get isVisible(): boolean {
    return this.visible;
  }

  dispose(): void {
    document.body.classList.remove('touch-controls');
    this.root.remove();
  }

  private setVisible(visible: boolean): void {
    this.visible = visible;
    document.body.classList.toggle('touch-controls', visible);
    this.root.classList.toggle('is-visible', visible);
  }

  private bindStick(): void {
    this.stick.addEventListener('pointerdown', (event) => {
      if (!this.visible || !this.active) {
        return;
      }
      event.preventDefault();
      this.callbacks.onActivate();
      this.activeStickPointer = event.pointerId;
      this.stick.setPointerCapture(event.pointerId);
      this.updateStick(event);
    });

    this.stick.addEventListener('pointermove', (event) => {
      if (!this.active || event.pointerId !== this.activeStickPointer) {
        return;
      }
      event.preventDefault();
      this.updateStick(event);
    });

    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.stick.addEventListener(eventName, () => {
        this.resetStick();
      });
    }
  }

  private bindLookPad(): void {
    this.lookPad.addEventListener('pointerdown', (event) => {
      if (!this.visible || !this.active) {
        return;
      }
      event.preventDefault();
      this.callbacks.onActivate();
      this.activeLookPointer = event.pointerId;
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
      this.lookPad.setPointerCapture(event.pointerId);
    });

    this.lookPad.addEventListener('pointermove', (event) => {
      if (!this.active || event.pointerId !== this.activeLookPointer) {
        return;
      }
      event.preventDefault();
      this.input.addLookDelta(
        (event.clientX - this.lastLookX) * LOOK_SENSITIVITY,
        (event.clientY - this.lastLookY) * LOOK_SENSITIVITY,
      );
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
    });

    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.lookPad.addEventListener(eventName, () => {
        this.resetLook();
      });
    }
  }

  private updateStick(event: PointerEvent): void {
    const bounds = this.stick.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const rawX = event.clientX - centerX;
    const rawY = event.clientY - centerY;
    const distance = Math.min(JOYSTICK_RADIUS, Math.hypot(rawX, rawY));
    const angle = Math.atan2(rawY, rawX);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;

    this.knob.style.transform = `translate(${x}px, ${y}px)`;
    this.input.setVirtualMove(x / JOYSTICK_RADIUS, -y / JOYSTICK_RADIUS);
  }

  private resetStick(): void {
    this.activeStickPointer = null;
    this.knob.style.transform = 'translate(0, 0)';
    this.input.setVirtualMove(0, 0);
  }

  private resetLook(): void {
    this.activeLookPointer = null;
  }

  private createHoldButton(
    label: string,
    keyCode: string,
    onActivate: () => void,
  ): HTMLButtonElement {
    const button = this.createButton(label);
    button.addEventListener('pointerdown', (event) => {
      if (!this.active) {
        return;
      }
      event.preventDefault();
      onActivate();
      button.setPointerCapture(event.pointerId);
      this.input.setVirtualKey(keyCode, true);
    });
    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(eventName, () => {
        this.input.setVirtualKey(keyCode, false);
      });
    }
    return button;
  }

  private createTapButton(
    label: string,
    keyCode: string,
    onActivate: () => void,
  ): HTMLButtonElement {
    const button = this.createButton(label);
    button.addEventListener('pointerdown', (event) => {
      if (!this.active) {
        return;
      }
      event.preventDefault();
      onActivate();
      this.input.setVirtualKey(keyCode, true);
      window.setTimeout(() => {
        this.input.setVirtualKey(keyCode, false);
      }, 160);
    });
    return button;
  }

  private createActionButton(
    label: string,
    action: () => void,
    primary = false,
  ): HTMLButtonElement {
    const button = this.createButton(label);
    button.classList.toggle('is-primary', primary);
    button.addEventListener('click', (event) => {
      if (!this.active) {
        return;
      }
      event.preventDefault();
      action();
    });
    return button;
  }

  private createButton(label: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mobile-control-button';
    button.textContent = label;
    return button;
  }
}
