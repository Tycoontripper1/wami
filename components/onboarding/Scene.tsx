import React from 'react';
import { Animated, ImageSourcePropType, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/* The three opening pictures, each a small scene: a soft layered city for the
   background (sky, clouds, far and near buildings, a ground line) in the slide's
   colour, with Wami's own drawings standing on the ground and a few pins floating
   above. Everything is flat and quiet so the words below stay the point. */

export type Tint = { sky: string; far: string; near: string; ground: string; accent: string };

export const TEAL_SCENE: Tint = { sky: '#BFEFF6', far: '#9FE3EE', near: '#7FD6E4', ground: '#E6F8FB', accent: '#00BCD4' };
export const AMBER_SCENE: Tint = { sky: '#FFE6A6', far: '#FFD978', near: '#FFCB4D', ground: '#FFF4D6', accent: '#FFB300' };
export const CORAL_SCENE: Tint = { sky: '#FFD2CA', far: '#FFBDB1', near: '#FFA899', ground: '#FFEDE9', accent: '#FF7A66' };

/** Soft background: sky, clouds, two rows of buildings with windows, a pale ground. */
function Backdrop({ width, height, tint }: { width: number; height: number; tint: Tint }) {
  const ground = height * 0.8; // where things stand
  const win = (x: number, y: number, w: number, rows: number, cols: number, fill: string) => {
    const out: React.ReactElement[] = [];
    const cw = w / (cols * 2 + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push(<Rect key={`${x}-${r}-${c}`} x={x + cw + c * cw * 2} y={y + 14 + r * 22} width={cw} height={12} rx={2} fill={fill} />);
      }
    }
    return out;
  };
  const far = [
    { x: 0.02, w: 0.16, h: 0.5 },
    { x: 0.2, w: 0.13, h: 0.4 },
    { x: 0.35, w: 0.17, h: 0.58 },
    { x: 0.55, w: 0.14, h: 0.44 },
    { x: 0.71, w: 0.16, h: 0.52 },
    { x: 0.88, w: 0.14, h: 0.42 },
  ];
  const near = [
    { x: -0.02, w: 0.2, h: 0.34 },
    { x: 0.2, w: 0.14, h: 0.26 },
    { x: 0.62, w: 0.17, h: 0.3 },
    { x: 0.8, w: 0.22, h: 0.38 },
  ];
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`sky${tint.accent}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={tint.sky} />
          <Stop offset="1" stopColor="#FFFFFF" />
        </LinearGradient>
        <LinearGradient id={`ground${tint.accent}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={tint.ground} />
          <Stop offset="1" stopColor="#FFFFFF" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#sky${tint.accent})`} />

      {/* clouds */}
      <G fill="#FFFFFF" opacity={0.85}>
        <Ellipse cx={width * 0.2} cy={height * 0.14} rx={width * 0.1} ry={height * 0.035} />
        <Ellipse cx={width * 0.27} cy={height * 0.12} rx={width * 0.06} ry={height * 0.034} />
        <Ellipse cx={width * 0.78} cy={height * 0.22} rx={width * 0.11} ry={height * 0.034} />
        <Ellipse cx={width * 0.7} cy={height * 0.2} rx={width * 0.055} ry={height * 0.03} />
      </G>

      {/* far buildings */}
      {far.map((b, i) => (
        <G key={`f${i}`}>
          <Rect x={b.x * width} y={ground - b.h * height} width={b.w * width} height={b.h * height} rx={6} fill={tint.far} opacity={0.75} />
          {win(b.x * width, ground - b.h * height, b.w * width, Math.max(2, Math.floor((b.h * height - 20) / 24)), 2, '#FFFFFF55')}
        </G>
      ))}

      {/* near buildings, a little darker */}
      {near.map((b, i) => (
        <G key={`n${i}`}>
          <Rect x={b.x * width} y={ground - b.h * height} width={b.w * width} height={b.h * height} rx={8} fill={tint.near} opacity={0.8} />
          <Path d={`M${b.x * width} ${ground - b.h * height + 6} H${(b.x + b.w) * width}`} stroke="#FFFFFF66" strokeWidth={3} />
          {win(b.x * width, ground - b.h * height, b.w * width, Math.max(1, Math.floor((b.h * height - 20) / 24)), 2, '#FFFFFF66')}
        </G>
      ))}

      {/* the ground fades to the page */}
      <Rect x={0} y={ground} width={width} height={height - ground} fill={`url(#ground${tint.accent})`} />
      <Rect x={0} y={ground - 2} width={width} height={3} fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

type Item = { src: ImageSourcePropType; ratio: number; x: number; w: number; bottom?: number; y?: number };

/* Each scene: where its drawings stand. x is the centre (0..1 of the width), w the width
   (share of the width), `bottom` how far above the ground line the base sits. */
type Config = { tint: Tint; items: Item[]; pins: Array<{ x: number; y: number; s: number; color: string }> };

const img = {
  shop: require('@/assets/onboarding/shop.png'),
  bicycle: require('@/assets/onboarding/bicycle.png'),
  calendar: require('@/assets/onboarding/calendar.png'),
  camera: require('@/assets/onboarding/camera.png'),
  clock: require('@/assets/onboarding/clock.png'),
  chat: require('@/assets/onboarding/chat.png'),
  van: require('@/assets/onboarding/van.png'),
  home: require('@/assets/onboarding/home.png'),
  shield: require('@/assets/onboarding/shield.png'),
  coins: require('@/assets/onboarding/coins.png'),
  parcel: require('@/assets/onboarding/parcel.png'),
  bag: require('@/assets/onboarding/bag.png'),
  pin: require('@/assets/onboarding/pin.png'),
};

export const FIND: Config = {
  tint: TEAL_SCENE,
  items: [
    { src: img.shop, ratio: 353 / 520, x: 0.4, w: 0.62, bottom: 0.02 },
    { src: img.bicycle, ratio: 342 / 520, x: 0.76, w: 0.44, bottom: -0.02 },
    { src: img.chat, ratio: 435 / 520, x: 0.13, w: 0.2, y: 0.5 },
  ],
  pins: [
    { x: 0.4, y: 0.12, s: 1.35, color: '#FF7A66' },
    { x: 0.14, y: 0.3, s: 0.8, color: '#FFB300' },
    { x: 0.86, y: 0.2, s: 0.9, color: '#00838F' },
  ],
};

export const BOOK: Config = {
  tint: AMBER_SCENE,
  items: [
    { src: img.calendar, ratio: 518 / 520, x: 0.5, w: 0.5, bottom: 0.03 },
    { src: img.camera, ratio: 467 / 520, x: 0.17, w: 0.28, bottom: 0.01 },
    { src: img.bag, ratio: 520 / 497, x: 0.84, w: 0.25, bottom: 0.01 },
    { src: img.clock, ratio: 508 / 520, x: 0.78, w: 0.2, y: 0.18 },
  ],
  pins: [
    { x: 0.2, y: 0.2, s: 0.9, color: '#FF7A66' },
    { x: 0.5, y: 0.06, s: 0.8, color: '#00838F' },
  ],
};

export const PAY: Config = {
  tint: CORAL_SCENE,
  items: [
    { src: img.home, ratio: 441 / 520, x: 0.38, w: 0.5, bottom: 0.02 },
    { src: img.van, ratio: 298 / 520, x: 0.78, w: 0.46, bottom: -0.01 },
    { src: img.shield, ratio: 520 / 437, x: 0.4, w: 0.2, y: 0.08 },
    { src: img.coins, ratio: 478 / 520, x: 0.12, w: 0.2, bottom: 0.0 },
  ],
  pins: [{ x: 0.84, y: 0.2, s: 0.9, color: '#FFB300' }],
};

export default function Scene({ config, width, height, rise }: { config: Config; width: number; height: number; rise: Animated.Value }) {
  const ground = height * 0.8;
  return (
    <View style={{ width, height }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Backdrop width={width} height={height} tint={config.tint} />

      {/* a soft shadow under each thing that stands */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {config.items
          .filter((it) => it.bottom !== undefined)
          .map((it, i) => (
            <Ellipse key={i} cx={it.x * width} cy={ground - (it.bottom ?? 0) * height + 4} rx={it.w * width * 0.34} ry={5} fill={config.tint.accent} opacity={0.14} />
          ))}
      </Svg>

      {config.items.map((it, i) => {
        const w = it.w * width;
        const h = w * it.ratio;
        const top = it.y !== undefined ? it.y * height : ground - (it.bottom ?? 0) * height - h;
        return (
          <Animated.Image
            key={i}
            source={it.src}
            resizeMode="contain"
            style={{
              position: 'absolute',
              width: w,
              height: h,
              left: it.x * width - w / 2,
              top,
              opacity: rise.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }),
              transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [26 + (i % 3) * 10, 0] }) }],
            }}
          />
        );
      })}

      {config.pins.map((p, i) => (
        <Animated.View
          key={`p${i}`}
          style={{
            position: 'absolute',
            left: p.x * width - 14 * p.s,
            top: p.y * height,
            opacity: rise.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 1] }),
            transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }],
          }}
        >
          <Svg width={28 * p.s} height={40 * p.s} viewBox="-22 -30 44 66">
            <Path d="M0 30 C-8 16 -22 8 -22 -8 A22 22 0 1 1 22 -8 C22 8 8 16 0 30 Z" fill={p.color} />
            <Path d="M-11 -14 L-5 0 L0 -10 L5 0 L11 -14" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}
