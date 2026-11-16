import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

/** Small, text-free orientation artwork for the map card and Uqair stage intro. */
function UqairArtwork() {
  return <Svg width="100%" height="100%" viewBox="0 0 480 280" preserveAspectRatio="xMidYMid slice">
    <Defs>
      <LinearGradient id="uqair-sky" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#91BBD5" />
        <Stop offset="1" stopColor="#E8D9B7" />
      </LinearGradient>
    </Defs>
    <Rect width="480" height="280" fill="url(#uqair-sky)" />
    <Circle cx="405" cy="38" r="20" fill="#F7D58C" opacity="0.9" />
    <Path d="M0 153 205 144 310 158 480 151 480 280 0 280Z" fill="#D3BA8E" />
    <Path d="M254 163 480 157 480 280 280 280 247 227Z" fill="#39A9A7" />
    <Path d="M280 184 480 178M272 208 480 201M286 236 480 228M319 261 480 253" stroke="#9AD6CB" strokeWidth="3" opacity="0.7" />
    <Path d="M0 157 253 160 285 181 278 196 0 184Z" fill="#B89B6A" />
    <Path d="M55 83 185 70 205 88 205 164 55 159Z" fill="#D6C09A" />
    <Rect x="63" y="91" width="126" height="68" fill="#C8B18A" />
    <Rect x="66" y="83" width="124" height="13" fill="#E4D1AD" />
    <Path d="M72 145v-21a16 16 0 0 1 32 0v22M113 147v-25a16 16 0 0 1 32 0v26M153 149v-20a14 14 0 0 1 28 0v22" fill="#8C7558" />
    <Rect x="67" y="103" width="121" height="5" fill="#B9A17C" />
    <Rect x="70" y="68" width="6" height="17" fill="#B89F77" />
    <Rect x="174" y="64" width="6" height="22" fill="#B89F77" />
    <Rect x="77" y="111" width="98" height="4" fill="#AD9470" />
    <Path d="M48 155 71 130M46 154 51 144M54 148 59 138M63 141 68 132M48 155 70 155" stroke="#806448" strokeWidth="3" />
    <Rect x="254" y="106" width="127" height="49" fill="#DCCAA7" />
    <Rect x="261" y="98" width="112" height="12" fill="#E9DABC" />
    <Path d="M269 155v-19a14 14 0 0 1 28 0v19M306 155v-19a14 14 0 0 1 28 0v19M343 155v-19a14 14 0 0 1 28 0v19" fill="#8C7558" />
    <Rect x="247" y="154" width="145" height="7" fill="#A88D65" />
    <Path d="M217 157h105v6H217z" fill="#71583C" />
    <Path d="M237 166h165M249 173h165M263 180h166" stroke="#8E6D45" strokeWidth="5" />
    <Path d="M337 157 374 156 369 166 347 166Z" fill="#6E4F33" />
    <Path d="M347 153V103" stroke="#604B36" strokeWidth="3" />
    <Polygon points="347,106 378,149 349,149" fill="#F2E4C9" />
    <Path d="M328 157h50l-8 12h-33z" fill="#6E4F33" />
    <Rect x="326" y="163" width="4" height="15" fill="#8D6A43" />
    <Rect x="342" y="163" width="4" height="15" fill="#8D6A43" />
    <Rect x="358" y="163" width="4" height="15" fill="#8D6A43" />
    <Rect x="374" y="163" width="4" height="15" fill="#8D6A43" />
    <Path d="M11 154V82M11 88 0 53 30 70 42 48 37 81 61 74 25 98M12 95 0 91 27 110 44 96 33 123" stroke="#775334" strokeWidth="5" fill="none" />
    <Polygon points="0,54 15,64 21,78 2,68" fill="#4C7044" />
    <Polygon points="17,67 42,48 31,74" fill="#5B7F49" />
    <Polygon points="22,83 61,74 32,96" fill="#537747" />
    <Path d="M449 157V83M449 89 420 61 432 92 404 88 433 105 409 117 444 113M449 91 470 62 462 95 480 91 461 113" stroke="#775334" strokeWidth="5" fill="none" />
    <Polygon points="420,61 449,82 431,83" fill="#4C7044" />
    <Polygon points="404,88 447,97 425,105" fill="#5B7F49" />
    <Polygon points="480,91 450,102 465,112" fill="#537747" />
    <Rect x="20" y="186" width="29" height="20" rx="2" fill="#A8783E" />
    <Rect x="23" y="181" width="25" height="7" fill="#C28D4A" />
    <Path d="M30 187v18M40 187v18" stroke="#75502D" strokeWidth="2" />
    <Rect x="83" y="190" width="29" height="20" rx="2" fill="#A8783E" />
    <Rect x="86" y="185" width="25" height="7" fill="#C28D4A" />
    <Path d="M94 191v18M104 191v18" stroke="#75502D" strokeWidth="2" />
    <Path d="M381 191 430 190 416 205 376 205Z" fill="#76553A" />
    <Path d="M385 189V147" stroke="#554633" strokeWidth="3" />
    <Polygon points="385,149 415,186 387,184" fill="#F4E9D5" />
    <Path d="M370 193 435 192 424 209 380 210Z" fill="#76553A" />
    <Path d="M378 210h48" stroke="#543E2C" strokeWidth="4" />
    <Path d="M0 214 214 206 272 280H0Z" fill="#DCC69D" />
    <Path d="M17 220 170 216M9 245 190 240M0 266 212 261" stroke="#C4AB7D" strokeWidth="2" opacity="0.8" />
  </Svg>;
}

export function UqairMapLandmark({ locked = false }: { locked?: boolean }) {
  return <View pointerEvents="none" style={[s.fill, locked && { opacity: 0.45 }]}><UqairArtwork /></View>;
}

export function UqairSceneArtwork() {
  return <View pointerEvents="none" style={s.fill}><UqairArtwork /></View>;
}

const s = StyleSheet.create({ fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' } });
