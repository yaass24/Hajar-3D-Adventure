import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { C } from '@/components/home/kit';

const SAND = '#D9BC86', SAND_EDGE = '#8F7748', WATER = '#3A8C93';
const PLOTS = ['#132A1D', '#17321F', '#1B3A24', '#152E22'];
/** Repeatable pseudo-random number for a cell, so the ground looks the same on every visit. */
const noise = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The illustrated ground of the journey map, seen from above: farm plots, palms, a spring canal and the sand road. */
export function MapGround({ width, height, road, travelled, clear }: { width: number; height: number; road: string; travelled: string; /** Centres of the landmark drawings and the radius around them to keep free of palms. */ clear: { at: { x: number; y: number }[]; r: number } }) {
  const { plots, palms, canal } = useMemo(() => {
    const cell = 92, plots = [], palms = [];
    for (let r = 0; r * cell < height; r++) for (let c = 0; c * cell < width; c++) {
      const n = noise(r, c), x = c * cell, y = r * cell;
      plots.push(<Rect key={`${r}-${c}`} x={x + 3} y={y + 3} width={cell - 6} height={cell - 6} fill={PLOTS[Math.floor(n * PLOTS.length)]} />);
      if (n > 0.62) for (let k = 1; k < 4; k++) plots.push(<Path key={`f${r}-${c}-${k}`} d={`M${x + 12} ${y + k * 23}h${cell - 24}`} stroke="#28492F" strokeWidth={3} />);
      else if (n < 0.42) for (let k = 0; k < 3; k++) {
        const px = x + 18 + noise(r + k, c + 9) * 56, py = y + 18 + noise(r + 5, c + k) * 56, q = 8 + noise(k, c) * 5;
        if (clear.at.some(p => Math.hypot(p.x - px, p.y - py) < clear.r)) continue;
        palms.push(<Path key={`p${r}-${c}-${k}`} d={[0, 45, 90, 135].map(a => { const dx = Math.cos(a * Math.PI / 180) * q, dy = Math.sin(a * Math.PI / 180) * q; return `M${px - dx} ${py - dy}L${px + dx} ${py + dy}`; }).join('')} stroke="#4F8A3C" strokeWidth={3} strokeLinecap="round" />);
      }
    }
    let canal = `M ${width * 0.5} 0`;
    for (let y = 0; y < height; y += 260) canal += ` C ${width * 0.62} ${y + 90}, ${width * 0.38} ${y + 170}, ${width * 0.5} ${y + 260}`;
    return { plots, palms, canal };
    // The drawings only move when the map is resized.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);
  return <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
    <G opacity={0.9}>{plots}</G>
    <Path d={canal} stroke="#2A4A3C" strokeWidth={18} fill="none" />
    <Path d={canal} stroke={WATER} strokeWidth={10} fill="none" />
    {palms}
    <Path d={road} stroke={SAND_EDGE} strokeWidth={38} fill="none" strokeLinecap="round" />
    <Path d={road} stroke={SAND} strokeWidth={30} fill="none" strokeLinecap="round" />
    <Path d={road} stroke={SAND_EDGE} strokeWidth={4} strokeDasharray="2 14" fill="none" strokeLinecap="round" />
    <Path d={travelled} stroke={C.ink} strokeWidth={14} fill="none" strokeLinecap="round" />
    <Path d={travelled} stroke={C.yellow} strokeWidth={8} fill="none" strokeLinecap="round" />
  </Svg>;
}
