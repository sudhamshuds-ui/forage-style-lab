import { BackSide, Color, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { colourGLSL } from '../../shading/chunks/colour.glsl';
import { noiseGLSL } from '../../shading/chunks/noise.glsl';

/**
 * The endless room: a floor with no end and a wall that is only its far distance. One colour all
 * over (the user, 2026-12-23: "a seamless endless bg ... one colour, instead of a huge light source"),
 * with the floor a paler gradient of the same hue near you. The floor's paint is laid in the world, so
 * it slides by as you move; where it meets the wall both are exactly the same colour, so nothing shows.
 * Alpha 0 labels it "backdrop" for the painter, like the kitchen's own room (scene/background.ts).
 */
/** Every dish you can see from above has its soft dark spot where it touches the floor. */
export const SPOTS = 14;
const uniforms = {
  uHue: { value: new Color() }, // the room's one colour
  uContact: { value: new Color() },
  uEye: { value: new Vector3() },
  uAt: { value: new Vector3() },
  uReach: { value: 1 }, // how far off you are: the floor's gradient opens out as you rise
  uSpots: { value: Array.from({ length: SPOTS }, () => new Vector3(0, 0, 0)) },
};
export const roomUniforms = uniforms;

const vertexShader = 'varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const head = `
uniform vec3 uHue, uContact, uEye, uAt; uniform float uReach; uniform vec3 uSpots[${SPOTS}]; varying vec3 vWorld;
${colourGLSL}
${noiseGLSL}
vec3 horizon(){ vec3 lab = linearToOklab(uHue); lab.x += .03; return lab; }
// The floor where you stand: the same hue, lit and a breath warmer, never grey.
vec3 ground(){ vec3 lab = linearToOklab(uHue); lab.x = mix(lab.x, .955, .72); lab.yz = lab.yz * .62 + vec2(.007, .006); return lab; }
`;

export function endlessRoom(groundY: number): { floor: Mesh; wall: Mesh } {
  const floor = new Mesh(
    new PlaneGeometry(420, 420).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `${head}
      void main(){
        vec2 p = vWorld.xz; float away = length(p - uAt.xz), far = length(vWorld - uEye);
        // From the wall's colour far off to the pale floor where you stand: one long, quiet gradient.
        float near = 1. - smoothstep(1. * uReach, 30. * uReach, away + (fbm3(vec3(p * .12 / uReach, 2.)) - .5) * 7. * uReach); near *= near;
        vec3 lab = mix(horizon(), ground(), near);
        // Broad brush passes and slow drifts, as in the kitchen's room.
        lab.x += (fbm3(vec3(p * vec2(.10, .34), 5.)) - .5) * .045 * (1. - smoothstep(14. * uReach, 34. * uReach, far));
        lab.x += (fbm3(vec3(p * vec2(.5, 1.7), 9.)) - .5) * .018 * (1. - smoothstep(8. * uReach, 22. * uReach, far));
        float turn = (fbm3(vec3(p * .09, 7.3)) - .5) * .35; lab.yz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * lab.yz;
        float contact = 0.;
        for (int i = 0; i < ${SPOTS}; i++) if (uSpots[i].z > 0.) contact = max(contact, 1. - smoothstep(.30, .46, length(p - uSpots[i].xy) / uSpots[i].z));
        vec3 dark = linearToOklab(uContact); dark.x -= .08; lab = mix(lab, dark, contact * .55);
        gl_FragColor = vec4(max(oklabToLinear(lab), 0.), 0.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  floor.position.y = groundY;
  const wall = new Mesh(
    new SphereGeometry(205, 48, 32),
    new ShaderMaterial({
      uniforms,
      vertexShader,
      side: BackSide,
      fragmentShader: `${head}
      void main(){
        vec3 d = normalize(vWorld - uEye); float up = max(d.y, 0.);
        vec3 lab = horizon();
        // A shade deeper as it rises, with big soft clouds of paint.
        lab.x -= .055 * smoothstep(0., .42, up);
        lab.yz *= 1. + .22 * smoothstep(0., .4, up);
        lab.x += (fbm3(vec3(d.x * 3.2, d.y * 7., d.z * 3.2)) - .5) * .05 * smoothstep(0., .08, up);
        gl_FragColor = vec4(max(oklabToLinear(lab), 0.), 0.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  return { floor, wall };
}
