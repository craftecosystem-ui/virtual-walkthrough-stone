import * as THREE from 'three'
import { image, type Asking } from './again'

/** A picture file as a texture, as three.js' own loader makes it, but asked for again when it is lost on the way. */
export async function texture(url: string, o?: Asking): Promise<THREE.Texture> { const t = new THREE.Texture(await image(url, o)); t.needsUpdate = true; return t }
