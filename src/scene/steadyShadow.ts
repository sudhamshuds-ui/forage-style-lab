import { Mesh, type DirectionalLight, type InstancedMesh, type Object3D } from 'three';

/**
 * The big shadow map (4096 by 4096: over thirty times the pixels of the painting on a phone) used to be
 * drawn again for every picture, even while only the camera turned and not a single shadow could have
 * moved. This looks whether it would come out any different: whether something that casts a shadow moved,
 * came, went or changed its shape, or the lamp did. Only then is it drawn again.
 */
export class SteadyShadow {
  /** Everything the map depended on when it was last drawn, one number after another. */
  private readonly drawn: number[] = [];

  /** True when the map has to be drawn again for this scene. (Its places must be up to date.) */
  changed(scene: Object3D): boolean {
    let at = 0;
    let changed = false;
    const see = (value: number): void => {
      if (this.drawn[at] !== value) {
        this.drawn[at] = value;
        changed = true;
      }
      at++;
    };
    const place = ({ matrixWorld: { elements } }: Object3D): void => {
      for (let i = 0; i < 16; i++) see(elements[i]);
    };
    scene.traverseVisible((object) => {
      if (!object.castShadow) return;
      if (object instanceof Mesh) {
        const { position } = object.geometry.attributes;
        see(object.id);
        see(object.geometry.id);
        see(position.version ?? 0);
        see((object as InstancedMesh).instanceMatrix?.version ?? 0);
        place(object);
      } else if ((object as DirectionalLight).isDirectionalLight) {
        const { target, shadow } = object as DirectionalLight;
        const { left, right, top, bottom, near, far } = shadow.camera;
        see(object.id);
        place(object);
        place(target);
        for (const side of [left, right, top, bottom, near, far, shadow.mapSize.x, shadow.mapSize.y]) see(side);
      }
    });
    if (this.drawn.length !== at) {
      this.drawn.length = at;
      changed = true;
    }
    return changed;
  }

  /** The map is gone (the browser took the graphics away and gave them back): draw it whatever happens. */
  forget(): void {
    this.drawn.length = 0;
  }
}
