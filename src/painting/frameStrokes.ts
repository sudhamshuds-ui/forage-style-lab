import {
  BufferGeometry,
  Float32BufferAttribute,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { transitionVertexShader } from './transitionShader';
import { layFragmentShader, putFragmentShader } from './frameStrokesShader';

/**
 * The kitchen's paint transition (transition.ts) between the table and the room, inside the card's frame (the user,
 * 2026-12-26: "first the painting is framed then the paint transition happens", and never over the page's words).
 *
 * The room's canvas lies over the card, and in the frame it is only solid where there is paint:
 *   in    the room is laid on in big strokes, from the ingredients outwards, then smaller ones, then it settles sharp
 *   out   the table's painting is laid on over the room the same way, and as it settles it turns clear: the card
 *         itself is there, already in its place
 *
 * The strokes are worked out in the frame's own space, on a picture of limited size (their cost is per pixel).
 */
const BUDGET = 700_000;
/** Left, bottom, width and height, as shares of the canvas. */
export type Frame = [number, number, number, number];

export class FrameStrokes {
  /** The room as it is now: painted in here, not on the screen, while the strokes are going. */
  readonly room = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  private readonly paint = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly lay: ShaderMaterial;
  private readonly put: ShaderMaterial;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly quad: Mesh;
  /** Where the frame is on the canvas. */
  frame: Frame = [0, 0, 1, 1];
  private warm = false;

  constructor() {
    const shared = { uT: { value: 0 }, uCentre: { value: new Vector2(0.5, 0.5) }, uReach: { value: 1 }, uSeed: { value: new Vector2() }, uFrom: { value: new Vector4(0, 0, 1, 1) }, uResolution: { value: new Vector2(1, 1) } };
    this.lay = new ShaderMaterial({
      uniforms: { ...shared, tNext: { value: null }, uSeconds: { value: 1 } },
      vertexShader: transitionVertexShader,
      fragmentShader: layFragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.put = new ShaderMaterial({
      uniforms: { ...shared, tPaint: { value: this.paint.texture }, tRoom: { value: this.room.texture }, uFrame: { value: new Vector4(0, 0, 1, 1) }, uOut: { value: 0 } },
      vertexShader: transitionVertexShader,
      fragmentShader: putFragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new Mesh(geometry, this.lay);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** Made ready ahead of time, so its first stroke never waits. The caller repaints the screen straight after. */
  warmUp(renderer: WebGLRenderer): void {
    this.step(renderer, 0, false);
    this.warm = true;
  }
  get ready(): boolean {
    return this.warm;
  }

  /** The canvas, in real pixels, and where the frame is on it. */
  setSize(width: number, height: number, frame = this.frame): void {
    this.frame = frame;
    this.room.setSize(width, height);
    const [w, h] = [frame[2] * width, frame[3] * height];
    const scale = Math.min(1, Math.sqrt(BUDGET / Math.max(1, w * h)));
    this.paint.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    (this.lay.uniforms.uResolution.value as Vector2).set(this.paint.width, this.paint.height);
    (this.put.uniforms.uFrame.value as Vector4).set(...frame);
    if (!this.put.uniforms.uOut.value) (this.lay.uniforms.uFrom.value as Vector4).set(...frame);
  }

  /**
   * `card`: the card's own picture to lay on (going out), or null (going in: the room itself). `centre`: where in
   * the frame it starts, 0..1.
   */
  begin(width: number, height: number, frame: Frame, seconds: number, centre: { x: number; y: number }, card: Texture | null): void {
    this.lay.uniforms.uSeconds.value = seconds;
    this.lay.uniforms.tNext.value = card ?? this.room.texture;
    this.put.uniforms.uOut.value = card ? 1 : 0;
    (this.lay.uniforms.uFrom.value as Vector4).set(0, 0, 1, 1);
    this.setSize(width, height, frame);
    (this.lay.uniforms.uCentre.value as Vector2).set(centre.x, centre.y);
    // As far as the furthest corner: the wave takes its whole time to cross the frame, whatever its shape.
    this.lay.uniforms.uReach.value = Math.hypot((Math.max(centre.x, 1 - centre.x) * this.paint.width) / this.paint.height, Math.max(centre.y, 1 - centre.y));
    (this.lay.uniforms.uSeed.value as Vector2).set(Math.random() * 1000, Math.random() * 1000);
  }

  /** One picture of it, on the screen: `t` 0..1. */
  step(renderer: WebGLRenderer, t: number, clear = true): void {
    // (Shared by both: the same numbers.)
    this.lay.uniforms.uT.value = t;
    this.quad.material = this.lay;
    renderer.setRenderTarget(this.paint);
    renderer.render(this.scene, this.camera);
    this.quad.material = this.put;
    renderer.setRenderTarget(null);
    if (clear) {
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
    }
    renderer.render(this.scene, this.camera);
  }

  /** Done: give the memory back. */
  end(): void {
    this.room.setSize(1, 1);
    this.paint.setSize(1, 1);
    this.lay.uniforms.tNext.value = null;
  }
}
