export class RenderPass { constructor(s, c) { this.scene = s; this.camera = c; this.enabled = true; } render(r) { r.render(this.scene, this.camera); } }
