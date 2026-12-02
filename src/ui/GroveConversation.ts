import { createSouvenirCard, downloadSouvenirCard, prepareSouvenirCard, type SouvenirCardData } from './SouvenirCard';
import './groveConversation.css';

export class GroveConversation {
  private readonly dialog = document.createElement('dialog');
  private readonly occasion = document.createElement('p');
  private readonly speaker = document.createElement('h2');
  private readonly words = document.createElement('p');
  private readonly accept = document.createElement('button');
  private readonly keepsake = document.createElement('button');
  private readonly print = document.createElement('div');
  private readonly feedback = document.createElement('p');
  private card?: SouvenirCardData;

  constructor(parent: HTMLElement, onAccept: () => void, onDismiss: () => void) {
    this.dialog.className = 'grove-conversation';
    this.dialog.setAttribute('aria-labelledby', 'grove-speaker');
    this.dialog.setAttribute('aria-describedby', 'grove-words');
    this.occasion.className = 'grove-occasion';
    this.speaker.id = 'grove-speaker';
    this.words.id = 'grove-words';
    this.print.className = 'grove-print';
    this.feedback.className = 'grove-download-status';
    this.feedback.setAttribute('role', 'status');
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'grove-dismiss';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label', 'Close conversation');
    dismiss.addEventListener('click', onDismiss);
    this.accept.type = this.keepsake.type = 'button';
    this.accept.className = 'grove-answer';
    this.keepsake.className = 'grove-keepsake';
    this.accept.addEventListener('click', onAccept);
    this.keepsake.addEventListener('click', () => {
      if (!this.card) return;
      this.feedback.textContent = downloadSouvenirCard(this.card)
        ? 'Your keepsake is ready in your downloads.'
        : 'The image could not be saved. Try again.';
    });
    this.dialog.addEventListener('cancel', event => { event.preventDefault(); onDismiss(); });
    const actions = document.createElement('div');
    actions.className = 'grove-answers';
    actions.append(this.accept, this.keepsake);
    this.dialog.append(dismiss, this.occasion, this.speaker, this.words, this.print, actions, this.feedback);
    parent.append(this.dialog);
  }

  get isOpen(): boolean { return this.dialog.open; }

  show(occasion: string, speaker: string, line: string, answer: string, card?: SouvenirCardData): void {
    this.occasion.textContent = occasion;
    this.speaker.textContent = speaker;
    this.words.textContent = line;
    this.accept.textContent = answer;
    this.card = card;
    this.print.hidden = this.keepsake.hidden = !card;
    this.keepsake.textContent = 'Save a keepsake';
    this.feedback.textContent = '';
    this.dialog.classList.toggle('with-keepsake', !!card);
    this.dialog.showModal();
    this.accept.focus({ preventScroll: true });
    if (card) {
      void prepareSouvenirCard().then(() => {
        if (!this.dialog.open || this.card !== card) return;
        const canvas = createSouvenirCard(card);
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Festival keepsake for ${card.playerName}, ${card.achievement}`);
        this.print.replaceChildren(canvas);
      }).catch(() => {
        if (this.card === card) this.print.hidden = true;
      });
    }
  }

  hide(): void {
    this.dialog.close();
    this.card = undefined;
    this.print.replaceChildren();
  }

  dispose(): void { this.hide(); this.dialog.remove(); }
}
