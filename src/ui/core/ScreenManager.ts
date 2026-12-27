export class ScreenManager {
  private active: HTMLElement | null = null;

  public show(id: string): void {
    for (const screen of document.querySelectorAll<HTMLElement>('[data-ui-screen]')) {
      screen.hidden = screen.id !== id;
    }
    this.active = document.getElementById(id);
  }

  public hide(id: string): void {
    const element = document.getElementById(id);
    if (element) element.hidden = true;
  }

  public getActive(): HTMLElement | null {
    return this.active;
  }
}
