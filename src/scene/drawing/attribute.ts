import * as THREE from 'three';

/** What an attribute holds once it is on the graphics card, where nobody but the shader asks for it any more. */
const GONE = new Uint8Array(0);
const isSent = function (this: THREE.BufferAttribute): void {
  this.array = GONE;
};

/** Something on the corners of a solid that nobody reads after the graphics card has it: not even the mouse can find the solid then. */
export const attribute = (array: THREE.TypedArray, size: number, normalized = false): THREE.BufferAttribute => new THREE.BufferAttribute(array, size, normalized).onUpload(isSent);
