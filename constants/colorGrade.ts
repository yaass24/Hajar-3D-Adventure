/**
 * Colour-grading presets for the stylized look (pure data; no React / three imports).
 * Applied in the tone-mapping step of every material (see SceneRendering → RendererSetup), so
 * they cost no extra render pass and work in the native app as well as on the web.
 *
 * Grade order per pixel: ACES Filmic → white balance → saturation → contrast (in display space).
 */
export type GradeKey = 'vibrant' | 'warm' | 'cinematic';

export interface GradePreset {
  key: GradeKey;
  label: string;
  exposure: number;
  /** 1 = unchanged. */
  saturation: number;
  /** 1 = unchanged; pivot at mid grey. */
  contrast: number;
  /** RGB multipliers after tone mapping (white balance). */
  whiteBalance: [number, number, number];
  hemisphere: { sky: string; ground: string; intensity: number };
  ambient: number;
  sun: { color: string; intensity: number };
  /** Shadowless bounce light from the side opposite the sun. */
  fill: number;
  fog: { color: string; near: number; far: number };
}

export const GRADES: Record<GradeKey, GradePreset> = {
  vibrant: {
    key: 'vibrant', label: 'Vibrant Stylized', exposure: 1.18, saturation: 1.3, contrast: 1.1, whiteBalance: [1.02, 1.0, 0.97],
    hemisphere: { sky: '#DDEBFA', ground: '#D9B57A', intensity: 1.05 }, ambient: 0.12,
    sun: { color: '#FFF0D6', intensity: 3.3 }, fill: 0.55, fog: { color: '#CFE3F2', near: 45, far: 120 },
  },
  warm: {
    key: 'warm', label: 'Warm Adventure', exposure: 1.16, saturation: 1.24, contrast: 1.08, whiteBalance: [1.07, 1.0, 0.89],
    hemisphere: { sky: '#E6EBF0', ground: '#E0B272', intensity: 1.05 }, ambient: 0.12,
    sun: { color: '#FFE0AE', intensity: 3.3 }, fill: 0.5, fog: { color: '#EADBC0', near: 42, far: 115 },
  },
  cinematic: {
    key: 'cinematic', label: 'Rich Cinematic Daylight', exposure: 1.06, saturation: 1.2, contrast: 1.17, whiteBalance: [1.0, 1.0, 0.98],
    hemisphere: { sky: '#D3E4F5', ground: '#C99E62', intensity: 0.9 }, ambient: 0.05,
    sun: { color: '#FFF3E0', intensity: 3.6 }, fill: 0.4, fog: { color: '#C9DDEE', near: 50, far: 130 },
  },
};

export const DEFAULT_GRADE: GradeKey = 'vibrant';

export function isGradeKey(v: unknown): v is GradeKey {
  return v === 'vibrant' || v === 'warm' || v === 'cinematic';
}

/** GLSL for three's CustomToneMapping hook with this preset's constants baked in. */
export function gradeGLSL(g: GradePreset) {
  const f = (n: number) => n.toFixed(4);
  return `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color );
  c *= vec3( ${f(g.whiteBalance[0])}, ${f(g.whiteBalance[1])}, ${f(g.whiteBalance[2])} );
  vec3 p = pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
  float l = dot( p, vec3( 0.2126, 0.7152, 0.0722 ) );
  p = mix( vec3( l ), p, ${f(g.saturation)} );
  p = ( p - 0.5 ) * ${f(g.contrast)} + 0.5;
  return pow( clamp( p, 0.0, 1.0 ), vec3( 2.2 ) );
}`;
}
