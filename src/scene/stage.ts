import { DirectionalLight, PCFShadowMap, PerspectiveCamera, Quaternion, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Vec2 } from '../params';

/**
 * The stage: everything needed to show a 3D scene in the card.
 *
 *  - renderer: draws into the <canvas>
 *  - camera:   our point of view (a narrow lens, so the apple looks less distorted)
 *  - controls: drag to orbit, scroll to zoom, optional idle spin
 *  - keyLight: only used to cast the shadow on the floor. Our stylized shader
 *              does its own lighting from the same direction.
 *
 * The light stays in the room, like a window: its direction is set on the
 * light pad as seen from the starting view, and stays put as you orbit. Walk
 * round the apple and you see its shadow side, or the light coming from
 * behind it (backlit), and the shadow and window light stay on the table.
 *
 * Painting every frame is costly, so the stage only redraws when something
 * changed: the camera moved, the panel changed (invalidate) or the size changed.
 */
/** Seconds after you last touch the view before the idle spin comes back. */
const SPIN_RESUME = 1.5;
/** Seconds the idle spin takes to ease back up to full speed (no sudden jolt). */
const SPIN_EASE_IN = 1.2;
/** The slow turn is painted again after this long at the soonest (ms): 60 to 90 times a second on any screen. */
const SPIN_FRAME_MS = 10.5;

/**
 * How far the camera starts from the table (scene units). 8.6 until 2026-11-11, when the user
 * zoomed out to about here and asked for it as the default: the room shows round the
 * ingredient. The card framing is still measured from 8.6 (FRAMING_DISTANCE), so every
 * ingredient keeps the size it was tuned at in its room, and the view simply starts further
 * back, like scrolling out.
 */
const START_DISTANCE = 10.2;
const FRAMING_DISTANCE = 8.6;

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  /** A copy of the camera at the starting view: the card's framing is measured through it. */
  readonly homeCamera: PerspectiveCamera;
  /**
   * The camera the card framing is measured from (framing.ts): nearer than where the view
   * starts, so each ingredient keeps its size in the room while the view starts further back.
   */
  readonly framingCamera: PerspectiveCamera;
  readonly keyLight: DirectionalLight;
  /** Current light direction in world space (points toward the light). */
  readonly lightDirection = new Vector3(0, 1, 0);
  /** Canvas size in CSS pixels. */
  readonly size = { width: 1, height: 1 };
  /** Called with the real pixel size whenever the canvas is resized. */
  onResize: (width: number, height: number) => void = () => {};

  private needsRender = true;
  /** The starting view's orientation. The light pad is read in this frame. */
  private readonly roomFrame = new Quaternion();
  private readonly bufferSize = new Vector2();
  private readonly homeTarget = new Vector3();
  /** Idle spin: switched on, and seconds left before it may come back after a drag. */
  private spinWanted = false;
  private dragging = false;
  /** The view moved this frame (a drag, the spin) or a transition is drawing. */
  moving = false;
  /** The camera itself moved this frame. */
  cameraMoved = false;
  private spinResumeIn = 0;
  /** 0..1: how far the idle spin has eased back up to its full speed. */
  private spinRamp = 1;
  private spinSpeed = 0;
  /** While a transition plays, this draws each frame instead (the spin keeps turning). */
  private frozenDraw: ((delta: number) => void) | null = null;
  private loop: ((now: number) => void) | null = null;
  /** When the last picture was painted (the page's clock, ms). */
  private painted = 0;
  /** Somebody else has the canvas just now (see lend). */
  private lent = false;

  /**
   * `polar`: how far the starting view is from straight overhead, in degrees (75 for the Style Lab:
   * low, nearly level with the table). The dish review starts higher, looking down onto the plate
   * like the dish references.
   */
  constructor(canvas: HTMLCanvasElement, private readonly frame: HTMLElement, polar = 75) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.camera = new PerspectiveCamera(28, 3 / 4, 0.1, 150);
    this.camera.position.setFromSphericalCoords(START_DISTANCE, (polar * Math.PI) / 180, (24 * Math.PI) / 180);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 0.2, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 5;
    // Stay inside the room (the sweep reaches 14 units out, see background.ts).
    this.controls.maxDistance = 11;
    this.controls.minPolarAngle = 0.08 * Math.PI;
    // Stop just above table height, so we never look up through the table.
    this.controls.maxPolarAngle = 0.49 * Math.PI;
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.roomFrame.copy(this.camera.quaternion);
    // Dragging the view pauses the idle spin; it comes back a few seconds after you let go.
    this.controls.addEventListener('start', () => (this.dragging = true));
    this.controls.addEventListener('end', () => {
      this.dragging = false;
      this.spinResumeIn = SPIN_RESUME;
      this.spinRamp = 0;
    });
    // Scrolling to zoom moves the camera inside the scroll event itself, so the loop
    // below would not notice it and the picture would wait (until the spin came back)
    // before showing the new zoom. Any camera change asks for a redraw straight away.
    this.controls.addEventListener('change', () => this.invalidate());
    this.homeCamera = this.camera.clone();
    this.framingCamera = this.camera.clone();
    this.framingCamera.position.copy(this.controls.target).add(
      this.camera.position.clone().sub(this.controls.target).setLength(FRAMING_DISTANCE),
    );
    this.framingCamera.updateMatrixWorld();
    this.homeTarget.copy(this.controls.target);

    this.keyLight = new DirectionalLight(0xffffff, 1);
    this.keyLight.castShadow = true;
    // Fine enough that a sepal's shadow on a small berry has a clean, smooth edge.
    this.keyLight.shadow.mapSize.set(4096, 4096);
    // A clean edge: the softness of a cast shadow comes from the paint (glaze), not a wide
    // shadow-map blur, which frays the edge into a fuzzy fringe.
    this.keyLight.shadow.radius = 2;
    // -0.0008 (was -0.0002): a sheet lying flat right against a block (the butter's paper)
    // caught a row of dark dashes along the block's foot. The other ingredients look the same.
    this.keyLight.shadow.bias = -0.0008;
    // Small biases keep the shadow tucked right under the apple (no gap at the contact).
    this.keyLight.shadow.normalBias = 0.006;
    const shadowCamera = this.keyLight.shadow.camera;
    // Big enough for the long shadows of a low light.
    shadowCamera.left = -6;
    shadowCamera.right = 6;
    shadowCamera.top = 6;
    shadowCamera.bottom = -6;
    shadowCamera.near = 0.5;
    shadowCamera.far = 20;
    this.scene.add(this.keyLight, this.keyLight.target);

    new ResizeObserver(() => this.lent || this.resize()).observe(frame);
  }

  private resize(): void {
    const width = Math.max(1, this.frame.clientWidth);
    const height = Math.max(1, this.frame.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.homeCamera.aspect = width / height;
    this.homeCamera.updateProjectionMatrix();
    this.framingCamera.aspect = width / height;
    this.framingCamera.updateProjectionMatrix();
    this.size.width = width;
    this.size.height = height;
    this.renderer.getDrawingBufferSize(this.bufferSize);
    this.onResize(this.bufferSize.x, this.bufferSize.y);
    this.invalidate();
  }

  /** Ask for a redraw on the next frame (call after any setting changes). */
  invalidate(): void {
    this.needsRender = true;
  }

  /**
   * Turn the light pad (x: left to right, y: down to up, as seen from the
   * starting view) into a world direction, and move the shadow light to match.
   */
  updateLight(pad: Vec2): Vector3 {
    // 0.5 = how much the light also comes from in front. Lower means more side light.
    this.lightDirection.set(pad.x, pad.y, 0.5).normalize().applyQuaternion(this.roomFrame);
    this.keyLight.position.copy(this.controls.target).addScaledVector(this.lightDirection, 8);
    this.keyLight.target.position.copy(this.controls.target);
    return this.lightDirection;
  }

  /** Jump back to the starting view (used when a new ingredient comes on stage). */
  resetView(): void {
    this.camera.position.copy(this.homeCamera.position);
    this.camera.quaternion.copy(this.homeCamera.quaternion);
    this.controls.target.copy(this.homeTarget);
    this.controls.update();
    this.invalidate();
  }

  /**
   * The idle spin: a slow turntable. Switched on or off here (Scene > Idle spin); it
   * pauses while you drag or zoom the view and eases back in shortly after you let go.
   */
  setIdleSpin(enabled: boolean, speed: number): void {
    this.spinWanted = enabled;
    this.spinSpeed = (speed / 100) * 4;
  }

  /**
   * Hand the drawing to a transition: `draw` paints every frame (with the seconds since
   * the last one) until `release`. The idle spin keeps turning the whole time, so the
   * motion never stops; only dragging and zooming wait until it is over.
   */
  takeOver(draw: (delta: number) => void): void {
    this.frozenDraw = draw;
    this.controls.enabled = false;
  }

  /** Back to the live view, carrying on exactly where the transition left the camera. */
  release(): void {
    this.frozenDraw = null;
    this.controls.enabled = true;
    this.invalidate();
  }

  /**
   * Start the loop. Each frame, if anything changed, `update` copies the
   * settings into the scene and `draw` paints the picture.
   */
  start(update: () => void, draw: () => void): void {
    if (!this.lent) this.resize();
    let last = performance.now();
    this.loop = (now) => {
      const elapsed = (now - last) / 1000;
      const delta = Math.min(elapsed, 0.1);
      last = now;
      // The idle spin turns only while switched on, not while you drag, and not until a
      // few seconds after you let go.
      this.spinResumeIn = Math.max(0, this.spinResumeIn - delta);
      const spinning = this.spinWanted && !this.dragging && this.spinResumeIn <= 0;
      // Once it may spin again, ease up to full speed over a second or so (smoothstep).
      if (spinning) this.spinRamp = Math.min(1, this.spinRamp + delta / SPIN_EASE_IN);
      const ease = this.spinRamp * this.spinRamp * (3 - 2 * this.spinRamp);
      this.controls.autoRotate = spinning;
      this.controls.autoRotateSpeed = this.spinSpeed * ease;
      const asked = this.needsRender;
      const cameraMoved = this.controls.update(delta);
      this.moving = cameraMoved || !!this.frozenDraw;
      this.cameraMoved = cameraMoved;
      if (this.frozenDraw) {
        // A transition paints every frame itself, while the camera keeps spinning.
        // (On the clock, up to half a second a frame: on a slow machine a 2.4 s transition at a
        // tenth of a second per frame took a minute, R7.)
        this.frozenDraw(Math.min(elapsed, 0.5));
        return;
      }
      if (!cameraMoved && !this.needsRender) return;
      // Only the slow turn moves: on a fast screen (120 a second) every other frame is painted. It turns less
      // than a third of a pixel in each of those, so nothing is lost but half of the work.
      if (spinning && !asked && now - this.painted < SPIN_FRAME_MS) return;
      this.needsRender = false;
      this.painted = now;
      update();
      draw();
    };
    // (Somebody else has the canvas already: it starts when it is given back.)
    if (!this.lent) this.renderer.setAnimationLoop(this.loop);
  }

  /**
   * Somebody else borrows the canvas and its renderer (the kitchen's endless room, which opens out of the
   * card): nothing is drawn from here until it is given back.
   */
  lend(): void {
    this.lent = true;
    this.renderer.setAnimationLoop(null);
    this.controls.enabled = false;
  }

  /** The canvas at the size it has here again. */
  fit(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.resize();
  }

  /** The canvas is back in its frame: carry on where it was. */
  takeBack(): void {
    this.lent = false;
    this.fit();
    this.controls.enabled = !this.frozenDraw;
    this.renderer.setAnimationLoop(this.loop);
  }
}
