import { UniformsUtils } from '../../three.module.js';
export class ShaderPass { constructor(sh) { if (!sh.uniforms || !sh.fragmentShader) throw new Error('bad shader'); this.uniforms = UniformsUtils.clone(sh.uniforms); this.enabled = true; } }
