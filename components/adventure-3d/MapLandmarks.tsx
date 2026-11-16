import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from 'react-native-svg';

function QarahArtwork() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 480 280" preserveAspectRatio="xMidYMid slice">
      <Rect width="480" height="280" fill="#D9E3E5" />
      <Circle cx="390" cy="48" r="22" fill="#F1C98D" />
      <Path d="M0 151 44 91 83 130 138 66 188 133 243 82 296 136 354 72 409 127 454 92 480 124V280H0Z" fill="#B89B78" />
      <Path d="M0 175 67 132 107 153 157 108 205 150 262 112 318 151 371 104 420 148 480 121V280H0Z" fill="#967B60" />
      <Path d="M28 171 77 132 113 161 156 114 200 159 258 117 304 159 355 111 399 154 456 122 480 137V221H0Z" fill="#806B59" />
      <Path d="M0 198 55 178 94 183 128 151 157 178 204 169 241 188 280 162 315 181 355 154 392 178 437 146 480 165V280H0Z" fill="#C29E6E" />

      {/* The eroded, naturally layered outcrop and its broad cave opening. */}
      <Path d="M33 187 48 157 84 149 108 125 136 132 154 104 184 111 208 91 235 99 255 77 284 86 305 63 334 76 354 104 391 112 411 143 447 155 465 195 452 229 34 229Z" fill="#A77E53" />
      <Path d="M38 187 75 169 109 166 135 145 164 151 190 127 222 135 247 113 277 123 301 98 332 111 354 136 389 143 409 168 449 178 460 197" fill="none" stroke="#D0AA78" strokeWidth="7" strokeLinecap="round" />
      <Path d="M65 199C72 160 105 136 151 139 174 108 215 101 245 127 272 98 318 108 331 143 370 141 399 163 404 200Z" fill="#443D35" />
      <Path d="M88 197C103 164 130 155 162 159 186 132 215 130 241 151 267 126 300 132 315 160 350 155 376 172 383 198Z" fill="#2D302D" />
      <Path d="M0 222Q118 202 225 222T480 213V280H0Z" fill="#D8BD91" />
      <Path d="M0 240Q132 224 249 239T480 229" fill="none" stroke="#C6A77A" strokeWidth="3" />
      <Path d="M0 260Q108 249 212 261T480 249" fill="none" stroke="#E9D4B1" strokeWidth="3" />
      <Ellipse cx="238" cy="220" rx="93" ry="8" fill="#59483A" opacity="0.28" />
      <Polygon points="18,218 26,193 32,218" fill="#627454" />
      <Polygon points="443,217 453,185 462,217" fill="#627454" />
      <Path d="M26 208 7 197M27 207 42 191M454 205 437 190M454 203 473 190" stroke="#627454" strokeWidth="4" strokeLinecap="round" />
      <Path d="M83 229h26M361 237h34M174 248h21" stroke="#B99466" strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

function PalaceArtwork() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 480 280" preserveAspectRatio="xMidYMid slice">
      <Rect width="480" height="280" fill="#DCE8EA" />
      <Circle cx="396" cy="46" r="22" fill="#F4D49B" />
      <Path d="M0 207 90 193 164 200 251 188 331 197 480 185V280H0Z" fill="#C8B99D" />
      <Path d="M0 231 115 216 232 229 352 211 480 225V280H0Z" fill="#D8C8AA" />

      {/* Ibrahim Palace: the rounded white dome, tall minaret, and crenellated walls. */}
      <Rect x="55" y="93" width="44" height="111" rx="5" fill="#F2EEE3" />
      <Path d="M52 94Q76 72 102 94L99 103H55Z" fill="#E8E1D2" />
      <Rect x="67" y="51" width="19" height="45" rx="5" fill="#F3F0E8" />
      <Path d="M65 53Q76 34 88 53L86 60H67Z" fill="#E9E3D7" />
      <Rect x="72" y="25" width="8" height="12" fill="#E8E2D6" />
      <Path d="M76 20 72 27H80Z" fill="#B79C6F" />
      <Path d="M50 105h54M61 87h30" stroke="#D0C5B1" strokeWidth="4" />
      <Rect x="120" y="151" width="298" height="69" fill="#F0EBDD" />
      <Rect x="110" y="144" width="316" height="12" fill="#E5DDCB" />
      <Path d="M110 144h316M122 132h291" stroke="#CEC2AD" strokeWidth="5" />
      <Path d="M128 132v-13h13v13M169 132v-13h13v13M210 132v-13h13v13M251 132v-13h13v13M292 132v-13h13v13M333 132v-13h13v13M374 132v-13h13v13M405 132v-13h13v13" fill="#E5DDCB" />
      <Rect x="162" y="98" width="194" height="51" rx="22" fill="#F1EDE2" />
      <Path d="M159 107C159 60 205 32 259 31 311 31 359 62 359 107Z" fill="#F7F4EA" stroke="#DDD5C5" strokeWidth="4" />
      <Path d="M251 30 259 20 267 30" fill="#B99A65" />
      <Circle cx="259" cy="19" r="4" fill="#B99A65" />
      <Rect x="197" y="112" width="9" height="25" rx="4" fill="#78624A" />
      <Rect x="239" y="108" width="9" height="29" rx="4" fill="#78624A" />
      <Rect x="281" y="108" width="9" height="29" rx="4" fill="#78624A" />
      <Rect x="323" y="112" width="9" height="25" rx="4" fill="#78624A" />
      <Path d="M149 218v-25a21 21 0 0 1 42 0v25M211 218v-29a21 21 0 0 1 42 0v29M273 218v-29a21 21 0 0 1 42 0v29M335 218v-25a21 21 0 0 1 42 0v25" fill="#6A5947" />
      <Rect x="131" y="216" width="267" height="9" fill="#D3C5AB" />
      <Path d="M0 222h480" stroke="#B6A486" strokeWidth="3" />
      <Path d="M22 237h88M367 242h82" stroke="#C5AD86" strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

function ExhibitionArtwork() {
  return <Image source={require('@/assets/images/map-renders/exhibition.jpg')} style={{ width: '100%', height: '100%' }} resizeMode="cover" />;
}

function MapLandmark({ locked, children }: { locked: boolean; children: React.ReactNode }) {
  return <View pointerEvents="none" style={[styles.fill, locked && styles.locked]}>{children}</View>;
}

export function QarahMapLandmark({ locked = false }: { locked?: boolean }) {
  return <MapLandmark locked={locked}><QarahArtwork /></MapLandmark>;
}

export function PalaceMapLandmark({ locked = false }: { locked?: boolean }) {
  return <MapLandmark locked={locked}><PalaceArtwork /></MapLandmark>;
}

export function ExhibitionMapLandmark({ locked = false }: { locked?: boolean }) {
  return <MapLandmark locked={locked}><ExhibitionArtwork /></MapLandmark>;
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  locked: { opacity: 0.45 },
});
