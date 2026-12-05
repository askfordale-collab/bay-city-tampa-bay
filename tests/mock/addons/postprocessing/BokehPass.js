export class BokehPass { constructor(s, c, o) { this.enabled = true; this.uniforms = { focus: { value: o.focus }, aperture: { value: o.aperture }, maxblur: { value: o.maxblur } }; } }
