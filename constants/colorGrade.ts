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
    key: 'vibrant', label: 'Vibrant Stylized', exposure: 1.2, saturation: 1.22, contrast: 1.06, whiteBalance: [0.99, 1.0, 1.02],
    hemisphere: { sky: '#D8E9FB', ground: '#D6C29A', intensity: 1.1 }, ambient: 0.14,
    sun: { color: '#FFF6E6', intensity: 3.2 }, fill: 0.55, fog: { color: '#CFE3F2', near: 45, far: 120 },
  },
  warm: {
    key: 'warm', label: 'Warm Adventure', exposure: 1.17, saturation: 1.16, contrast: 1.06, whiteBalance: [1.04, 1.0, 0.93],
    hemisphere: { sky: '#E3EAF1', ground: '#DCC291', intensity: 1.08 }, ambient: 0.14,
    sun: { color: '#FFE8C2', intensity: 3.2 }, fill: 0.5, fog: { color: '#E8DDC8', near: 42, far: 115 },
  },
  cinematic: {
    key: 'cinematic', label: 'Rich Cinematic Daylight', exposure: 1.08, saturation: 1.12, contrast: 1.15, whiteBalance: [1.0, 1.0, 1.0],
    hemisphere: { sky: '#D0E2F6', ground: '#C7AE82', intensity: 0.95 }, ambient: 0.06,
    sun: { color: '#FFF4E4', intensity: 3.6 }, fill: 0.42, fog: { color: '#C9DDEE', near: 50, far: 130 },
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
