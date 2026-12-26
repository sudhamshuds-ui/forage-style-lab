import {
  BufferGeometry,
  Camera,
  Color,
  Float32BufferAttribute,
  HalfFloatType,
  Mesh,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { BRUSHES, PATTERNS, type Settings } from '../params';
import { MAX_CONTACTS } from '../scene/background';
import { SteadyShadow } from '../scene/steadyShadow';
import { flowFragmentShader, flowVertexShader } from './flowShader';
import { glazeFragmentShader, glazeVertexShader } from './glazeShader';
import { paintFragmentShader, paintVertexShader } from './paintShader';

/** Things about the current view the glaze pass needs, besides the settings. */
export interface PaintFrame {
  /** Screen direction toward the light, from the light pad (camera relative), normalised. */
  lightScreen: Vector2;
  /** The apple's centre in 0..1 screen coordinates. */
  objectUv: Vector2;
  /** The apple's radius as a fraction of the screen height. */
  objectRadius: number;
  /**
   * Where each piece sits on the card: x, y (0..1) of its contact with the table and its
   * radius (screen heights). One for a solo ingredient, one per member of a cluster.
   */
  pieces: Vector3[];
  /** The ingredient's base colour, reflected into its cast shadow. */
  objectBase: string;
  /**
   * How big a typical piece of food is on screen (its size, as a fraction of the screen height):
   * a solo ingredient filling the view about 0.5, a full plate's pieces about 0.1 (R8). The food's
   * strokes follow it. Left out, the strokes take the full plate's size.
   */
  foodScreen?: number;
  /**
   * Where the room's wall meets its table, as a height on the card (0..1), found from the room
   * itself (`roomHorizonUv`). Null when it is off the card: the hidden Horizon setting is used.
   */
  horizonUv: number | null;
}

/**
 * The Painter turns the 3D render into a painting, in three steps:
 *
 *   1. Underpainting: render the 3D scene (calm tone shapes, glow, marks,
 *      crisp highlights) into a hidden image instead of the screen.
 *   2. Flow: measure which way the edges run in that image (flowShader.ts).
 *   3. Glaze (glazeShader.ts): cast shadow, lost edges, pigment pooling,
 *      paper grain. This is the refined look, painted straight to the screen.
 *   4. Only with Style > Playful strokes: the glazed painting goes into one
 *      more hidden image, and the stroke pass (paintShader.ts) repaints it
 *      with bold brush strokes. Like putting an effect on top of a finished
 *      pre-comp: everything the refined look does is still underneath.
 *
 * Think of it as a pre-comp in After Effects: the 3D scene is the source
 * layer, and the paint pass is an effect that works on the flattened result.
 */
export class Painter {
  private readonly sceneTarget: WebGLRenderTarget;
  private readonly flowTarget: WebGLRenderTarget;
  /** The finished refined painting, kept so the playful strokes can repaint it. */
  private readonly glazeTarget: WebGLRenderTarget;
  /** The strokes at a capped resolution (R7: full-screen strokes froze slower machines), then blown up. */
  private readonly strokeTarget: WebGLRenderTarget;
  private readonly blitScene = new Scene();
  private readonly blitMaterial: ShaderMaterial;
  /** Set by the page each frame: something is moving (a tween, a drag, a transition). */
  moving = false;
  /**
   * Only this part of the picture is seen just now (left, bottom, width and height, as shares of it), so only that
   * is painted: the room while it is a picture in the card's frame. Null: all of it.
   */
  crop: [number, number, number, number] | null = null;
  /** The last strokes were painted at the moving (lower) budget: a settled frame should follow. */
  roughLast = false;
  private readonly flowScene = new Scene();
  private readonly paintScene = new Scene();
  private readonly flowMaterial: ShaderMaterial;
  private readonly paintMaterial: ShaderMaterial;
  private readonly glazeMaterial: ShaderMaterial;
  private readonly paintMesh: Mesh;
  private readonly size = new Vector2(1, 1);
  /**
   * Where the page turns off the renderer's own `shadowMap.autoUpdate` (the kitchen), the shadows are only
   * drawn again when they changed. One for every scene this paints: they share the lamp and its one map.
   */
  readonly shadows = new SteadyShadow();

  /**
   * The hidden image the 3D scene is drawn into. Materials are compiled for where they are
   * drawn, so anything compiling ahead of time (the kitchen's ready-made ingredients) points
   * the renderer here first, or the work is done a second time at the first real frame.
   */
  get underpainting(): WebGLRenderTarget {
    return this.sceneTarget;
  }

  constructor() {
    // Half-float colours keep smooth dark tones without banding. 4x anti-aliasing keeps edges clean.
    this.sceneTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    this.flowTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.glazeTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

    this.flowMaterial = new ShaderMaterial({
      uniforms: {
        tColour: { value: this.sceneTarget.texture },
        uTexel: { value: new Vector2() },
        uRadius: { value: 8 },
      },
      vertexShader: flowVertexShader,
      fragmentShader: flowFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.paintMaterial = new ShaderMaterial({
      uniforms: {
        tColour: { value: this.glazeTarget.texture },
        tFlow: { value: this.flowTarget.texture },
        uResolution: { value: new Vector2() },
        uCell: { value: 20 },
        uFoodCell: { value: 10 },
        uBackdropCell: { value: 60 },
        uLength: { value: 1.5 },
        uLoose: { value: 0.6 },
        uVariation: { value: 0.45 },
        uFollowForm: { value: 1 },
        uSwirl: { value: 0 },
        uTexture: { value: 0.35 },
        uBrush: { value: 0 },
        uPattern: { value: 0 },
        uPatternAmount: { value: 0.5 },
        uHorizon: { value: 0.36 },
        uFrame: { value: 1 },
        uFrameColour: { value: new Color() },
      },
      vertexShader: paintVertexShader,
      fragmentShader: paintFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.glazeMaterial = new ShaderMaterial({
      uniforms: {
        tColour: { value: this.sceneTarget.texture },
        tFlow: { value: this.flowTarget.texture },
        uResolution: { value: new Vector2() },
        uLightScreen: { value: new Vector2(0, 1) },
        uObjectUv: { value: new Vector2(0.5, 0.5) },
        uObjectRadius: { value: 0.2 },
        uPieces: { value: Array.from({ length: MAX_CONTACTS }, () => new Vector3(0.5, 0.3, 0.2)) },
        uPieceCount: { value: 0 },
        uWashBleed: { value: 0.55 },
        uEdgeSoftness: { value: 0.5 },
        uTexture: { value: 0.3 },
        uShadowColour: { value: new Color() },
        uShadowAccent: { value: new Color() },
        uShadowAmount: { value: 0.8 },
        uShadowMix: { value: 0.6 },
        uFrame: { value: 0 },
        uFrameColour: { value: new Color() },
        uKeepLabel: { value: 0 },
      },
      vertexShader: glazeVertexShader,
      fragmentShader: glazeFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.flowScene.add(fullScreenTriangle(this.flowMaterial));
    this.paintMesh = fullScreenTriangle(this.glazeMaterial);
    this.paintScene.add(this.paintMesh);
    this.strokeTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.blitMaterial = new ShaderMaterial({
      uniforms: { tMap: { value: this.strokeTarget.texture } },
      vertexShader: paintVertexShader,
      fragmentShader: /* glsl */ `
uniform sampler2D tMap;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tMap, vUv);
  #include <colorspace_fragment>
}
`,
      depthTest: false,
      depthWrite: false,
    });
    this.blitScene.add(fullScreenTriangle(this.blitMaterial));
  }

  /** Match the hidden images to the canvas size, in real device pixels. */
  setSize(width: number, height: number): void {
    this.size.set(width, height);
    this.sceneTarget.setSize(width, height);
    this.glazeTarget.setSize(width, height);
    this.flowTarget.setSize(Math.max(1, Math.ceil(width / 4)), Math.max(1, Math.ceil(height / 4)));
  }

  /** Keep to `crop` in this image; `around`: and this much round it (shares of its height), for the strokes that read there. */
  private within(target: WebGLRenderTarget | null, around: number): WebGLRenderTarget | null {
    if (!target) return target;
    target.scissorTest = !!this.crop;
    if (this.crop) {
      const [left, bottom, wide, high] = this.crop;
      const more = Math.ceil(around * target.height) + 2;
      const x = Math.max(0, Math.floor(left * target.width) - more);
      const y = Math.max(0, Math.floor(bottom * target.height) - more);
      target.scissor.set(x, y, Math.min(target.width - x, Math.ceil(wide * target.width) + 2 * more), Math.min(target.height - y, Math.ceil(high * target.height) + 2 * more));
    }
    return target;
  }

  /**
   * Paint one frame. `output` null paints to the screen; a hidden image instead lets the
   * Shuffle transition keep a still of the finished painting (in linear colour, like the
   * other hidden images; the transition converts it for the screen).
   */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: Camera,
    settings: Settings,
    frame: PaintFrame,
    output: WebGLRenderTarget | null = null,
  ): void {
    this.updateUniforms(settings, frame);
    this.updateGlaze(settings, frame);
    const playful = settings.brush.classic;

    // 1. Underpainting
    // (A stroke picks its colour up from as far as a big backdrop stroke reaches: that much more is there to read.)
    const reach = 0.2;
    // (And what paints with this picture softens it a little across the edge.)
    const edge = 0.06;
    renderer.setRenderTarget(this.within(this.sceneTarget, reach));
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (!renderer.shadowMap.autoUpdate) {
      scene.updateMatrixWorld();
      if (this.shadows.changed(scene)) renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);

    // 2. Flow
    renderer.setRenderTarget(this.within(this.flowTarget, reach));
    renderer.render(this.flowScene, camera);

    // 3. Glaze: straight to the screen, or into a hidden image for the strokes.
    this.paintMesh.material = this.glazeMaterial;
    const glaze = this.glazeMaterial.uniforms;
    glaze.uKeepLabel.value = playful ? 1 : 0;
    if (playful) glaze.uFrame.value = 0; // the strokes draw the frame
    renderer.setRenderTarget(playful ? this.within(this.glazeTarget, reach) : this.within(output, edge));
    renderer.render(this.paintScene, camera);

    // 4. Playful strokes on top of the finished painting. Their cost is per pixel (every pixel
    // looks at its neighbouring strokes in five layers), so they are painted within a pixel budget,
    // a smaller one while anything moves, and blown up to the screen (R7: the page froze on slower
    // machines with full-screen strokes every frame).
    if (playful) {
      const budget = this.moving ? 420_000 : 1_400_000;
      const scale = Math.min(1, Math.sqrt(budget / Math.max(1, this.size.x * this.size.y)));
      this.roughLast = this.moving && scale < 1;
      const w = Math.max(1, Math.round(this.size.x * scale));
      const h = Math.max(1, Math.round(this.size.y * scale));
      this.paintMesh.material = this.paintMaterial;
      if (scale >= 0.999) {
        renderer.setRenderTarget(this.within(output, edge));
        renderer.render(this.paintScene, camera);
      } else {
        if (this.strokeTarget.width !== w || this.strokeTarget.height !== h) this.strokeTarget.setSize(w, h);
        const paint = this.paintMaterial.uniforms;
        paint.uResolution.value.set(w, h);
        paint.uCell.value *= w / this.size.x;
        paint.uFoodCell.value *= w / this.size.x;
        paint.uBackdropCell.value *= w / this.size.x;
        renderer.setRenderTarget(this.within(this.strokeTarget, edge));
        renderer.render(this.paintScene, camera);
        renderer.setRenderTarget(this.within(output, edge));
        renderer.render(this.blitScene, camera);
      }
    } else this.roughLast = false;
  }

  /**
   * What the very first picture is finished with, compiled ahead for just where each is drawn: all sent off
   * at once, so the graphics chip makes them side by side and the page need not stand still for them.
   */
  prepare(renderer: WebGLRenderer, camera: Camera): Promise<unknown> {
    const before = renderer.getRenderTarget();
    const jobs = ([[this.flowMaterial, this.flowTarget], [this.glazeMaterial, null]] as const).map(([material, target]) => {
      renderer.setRenderTarget(target);
      const scene = new Scene();
      scene.add(fullScreenTriangle(material));
      return renderer.compileAsync(scene, camera).catch(() => undefined);
    });
    renderer.setRenderTarget(before);
    return Promise.all(jobs);
  }

  /**
   * Compile the stroke and glaze shaders ahead, off the main thread where the browser can
   * (R7: the first press of the brush or Cook waited on a long shader compile).
   */
  precompile(renderer: WebGLRenderer, camera: Camera): Promise<unknown> {
    const scene = new Scene();
    for (const material of [this.paintMaterial, this.glazeMaterial, this.flowMaterial, this.blitMaterial]) scene.add(fullScreenTriangle(material));
    return renderer.compileAsync(scene, camera).catch(() => undefined);
  }

  /**
   * The owner's Brush size for the food (0 fine to 100 bold, 50 the tuned middle, R8): halves or
   * doubles the food's strokes at the ends.
   */
  foodBrush = 50;

  /**
   * The food's stroke cell (R8): near the main cell for food that fills the view, about half of it
   * for a full plate's small pieces, between the two as the food's size on screen grows; then the
   * Brush size. (The finest strokes at edges and highlights are half of this, in the shader.)
   */
  foodCell(cell: number, foodScreen = 0.1): number {
    const t = Math.min(1, Math.max(0, (foodScreen - 0.1) / (0.45 - 0.1)));
    const grow = t * t * (3 - 2 * t);
    const share = 0.5 + 0.42 * grow;
    return cell * share * Math.pow(2, (this.foodBrush - 50) / 50);
  }

  /** The size of one stroke cell in device pixels (the Shuffle transition borrows it). */
  strokeCell(settings: Settings): number {
    return (0.012 + (settings.brush.size / 100) * 0.038) * this.size.y;
  }

  private updateUniforms(settings: Settings, frame: PaintFrame): void {
    const height = this.size.y;
    const cell = this.strokeCell(settings);
    // The painter scales the backdrop strokes: 50 keeps the tuned size, 0 is tiny (Seurat's dots).
    const backdropScale = 0.15 + (settings.brush.backdrop / 100) * 1.7;
    const backdropCell = (0.045 + (settings.scene.backdropStrokes / 100) * 0.085) * height * backdropScale;

    const flow = this.flowMaterial.uniforms;
    flow.uTexel.value.set(1 / this.size.x, 1 / this.size.y);
    flow.uRadius.value = cell * 0.5;

    const paint = this.paintMaterial.uniforms;
    paint.uResolution.value.copy(this.size);
    paint.uCell.value = cell;
    paint.uFoodCell.value = this.foodCell(cell, frame.foodScreen);
    paint.uBackdropCell.value = backdropCell;
    paint.uLength.value = 0.9 + (settings.brush.length / 100) * 1.1;
    // The painter sets looseness and broken colour. The hidden Painterly and Colour
    // variation sliders still scale them (at their defaults, 45, they change nothing).
    paint.uLoose.value = (settings.brush.loose / 100) * (settings.paint.painterly / 45);
    paint.uVariation.value = (settings.brush.colourBreak / 100) * 1.8 * (settings.paint.variation / 45);
    paint.uFollowForm.value = settings.brush.followForm / 100;
    paint.uSwirl.value = settings.brush.swirl / 100;
    paint.uTexture.value = settings.brush.texture / 100;
    paint.uBrush.value = BRUSHES.indexOf(settings.brush.type);
    paint.uPattern.value = PATTERNS.indexOf(settings.brush.pattern);
    paint.uPatternAmount.value = settings.brush.patternAmount / 100;
    paint.uHorizon.value = frame.horizonUv ?? settings.scene.horizon / 100;
    paint.uFrame.value = settings.scene.frame ? 1 : 0;
    paint.uFrameColour.value.set(settings.scene.frameColour);
  }

  private updateGlaze(settings: Settings, frame: PaintFrame): void {
    const glaze = this.glazeMaterial.uniforms;
    glaze.uResolution.value.copy(this.size);
    glaze.uLightScreen.value.copy(frame.lightScreen);
    glaze.uObjectUv.value.copy(frame.objectUv);
    glaze.uObjectRadius.value = frame.objectRadius;
    const pieces = frame.pieces.slice(0, MAX_CONTACTS);
    pieces.forEach((piece, i) => (glaze.uPieces.value as Vector3[])[i].copy(piece));
    glaze.uPieceCount.value = pieces.length;
    glaze.uWashBleed.value = settings.paint.washBleed / 100;
    glaze.uEdgeSoftness.value = settings.paint.edgeSoftness / 100;
    glaze.uTexture.value = settings.paint.texture / 100;
    glaze.uShadowColour.value.set(settings.scene.shadowColour);
    // The ingredient's own colour, reflected into its shadow.
    glaze.uShadowAccent.value.set(frame.objectBase);
    glaze.uShadowAmount.value = settings.scene.shadowAmount / 100;
    glaze.uShadowMix.value = settings.lighting.shadowColour / 100;
    glaze.uFrame.value = settings.scene.frame ? 1 : 0;
    glaze.uFrameColour.value.set(settings.scene.frameColour);
  }
}

/** One triangle big enough to cover the whole screen. Its shader ignores the camera. */
function fullScreenTriangle(material: ShaderMaterial): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
