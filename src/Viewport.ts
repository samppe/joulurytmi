/** Fits the low-resolution picture to the screen using whole, equally large pixels. */

/** The screen in low-resolution pixels. The safe areas are covered by notches and such. */
export interface ScreenLayout {
  readonly width: number;
  readonly height: number;
  readonly safeTop: number;
  readonly safeBottom: number;
  readonly isPortrait: boolean;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The shorter side of the screen is about this many pixels, like on the PlayStation. */
const SHORT_SIDE_PIXELS = 240;

export class Viewport {
  private readonly canvases: HTMLCanvasElement[];
  private readonly safeAreaProbe: HTMLElement;
  private currentLayout: ScreenLayout;

  /**
   * @param safeAreaProbe an element whose padding is set to the safe area insets in CSS,
   *   because scripts cannot read the insets directly
   */
  constructor(canvases: HTMLCanvasElement[], safeAreaProbe: HTMLElement) {
    this.canvases = canvases;
    this.safeAreaProbe = safeAreaProbe;
    this.currentLayout = this.measure();
  }

  get layout(): ScreenLayout {
    return this.currentLayout;
  }

  /** Converts a position on the page to low-resolution pixels. */
  toPixels({ x, y }: Point): Point {
    const scale = this.currentLayout.width / parseFloat(this.canvases[0].style.width);
    return { x: x * scale, y: y * scale };
  }

  /** Calls back immediately and whenever the size changes. */
  onResize(callback: (layout: ScreenLayout) => void) {
    const update = () => {
      if (!innerWidth || !innerHeight) return;
      this.currentLayout = this.measure();
      callback(this.currentLayout);
    };
    addEventListener('resize', update);
    update();
  }

  private measure(): ScreenLayout {
    const screenWidth = innerWidth * devicePixelRatio;
    const screenHeight = innerHeight * devicePixelRatio;
    const shortSide = Math.min(screenWidth, screenHeight);
    const pixelSize = Math.max(1, Math.round(shortSide / SHORT_SIDE_PIXELS));
    const width = Math.ceil(screenWidth / pixelSize);
    const height = Math.ceil(screenHeight / pixelSize);

    const cssPixelSize = pixelSize / devicePixelRatio;
    for (const canvas of this.canvases) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width * cssPixelSize}px`;
      canvas.style.height = `${height * cssPixelSize}px`;
    }

    const { paddingTop, paddingBottom } = getComputedStyle(this.safeAreaProbe);
    return {
      width,
      height,
      safeTop: Math.ceil((parseFloat(paddingTop) || 0) / cssPixelSize),
      safeBottom: Math.ceil((parseFloat(paddingBottom) || 0) / cssPixelSize),
      isPortrait: height > width,
    };
  }
}
