import { Illo } from '@/constants/Illustration';
import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleProp, View, ViewStyle } from 'react-native';

/* Success and failure, told as one short story about reaching a creative.
   Worked: your paper plane loops over and lands on the chat bubbles, which flip
   into colour and burst into light. Didn't: a rain cloud catches the plane, it
   tumbles down bent and the bubbles stay grey. */

const ART = {
  open: require('@/assets/story/chats.png'),
  closed: require('@/assets/story/chats-grey.png'),
  plane: require('@/assets/story/plane.png'),
  bent: require('@/assets/story/bent.png'),
  cloud: require('@/assets/story/cloud.png'),
  check: require('@/assets/story/check.png'),
  heart: require('@/assets/story/heart.png'),
  alert: require('@/assets/story/alert.png'),
};

type Props = {
  kind?: 'success' | 'error';
  /** The scene is a square 1.6 times this. */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

// React Native Web runs a native-driver loop only once.
const LOOP_NATIVE = Platform.OS !== 'web';
const DURATION = { success: 1200, error: 1400 };

/* ── motion ──────────────────────────────────────────────────────────────── */

type Ease = (x: number) => number;
/** [time 0..1, value, how it gets there]. */
type Key = [number, number, Ease?];

const linear: Ease = (x) => x;
const out = Easing.out(Easing.cubic);
const into = Easing.in(Easing.quad);
const smooth = Easing.inOut(Easing.sin);
const over = Easing.out(Easing.back(2.2));

/** Turns keyframes, each with its own easing, into one finely sampled curve. */
function curve(keys: Key[]) {
  const input = [keys[0][0]];
  const output = [keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1];
    const [t1, v1, ease = out] = keys[i];
    for (let step = 1; step <= 8; step++) {
      const x = step / 8;
      input.push(t0 + (t1 - t0) * x);
      output.push(v0 + (v1 - v0) * ease(x));
    }
  }
  return { inputRange: input, outputRange: output };
}

type Point = [number, number];

/** A flight along a bezier curve: where the plane is, and which way it points. */
function flight(p: [Point, Point, Point, Point], from: number, to: number, ease: Ease) {
  const times: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const turns: number[] = [];
  const axis = (s: number, k: 0 | 1) =>
    (1 - s) ** 3 * p[0][k] + 3 * (1 - s) ** 2 * s * p[1][k] + 3 * (1 - s) * s ** 2 * p[2][k] + s ** 3 * p[3][k];
  const STEPS = 24;
  for (let i = 0; i <= STEPS; i++) {
    const s = ease(i / STEPS);
    const near = Math.min(s + 0.01, 1);
    const far = near - 0.01;
    times.push(from + (to - from) * (i / STEPS));
    xs.push(axis(s, 0));
    ys.push(axis(s, 1));
    // The drawing's nose already points 25 degrees upward.
    let turn = (Math.atan2(axis(near, 1) - axis(far, 1), axis(near, 0) - axis(far, 0)) * 180) / Math.PI + 25;
    const last = turns[turns.length - 1];
    if (last !== undefined) turn += Math.round((last - turn) / 360) * 360;
    turns.push(turn);
  }
  return { times, xs, ys, turns };
}

const CONFETTI = [Illo.teal, Illo.amber, Illo.coral, Illo.tealLight, Illo.cloud, Illo.amber, Illo.teal, Illo.coral, Illo.cloud, Illo.tealLight, Illo.amber, Illo.coral];
const RAYS = 10;

export default function StoryScene({ kind = 'success', size = 130, style }: Props) {
  const t = useRef(new Animated.Value(0)).current;
  const idle = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const rain = useRef(new Animated.Value(0)).current;
  const worked = kind === 'success';

  useEffect(() => {
    let cancelled = false;
    let loops: Animated.CompositeAnimation[] = [];
    t.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        t.setValue(1);
        return;
      }
      Animated.timing(t, { toValue: 1, duration: DURATION[kind], easing: Easing.linear, useNativeDriver: true }).start();
      const breathe = (value: number) => Animated.timing(idle, { toValue: value, duration: 1100, easing: smooth, useNativeDriver: LOOP_NATIVE });
      const round = (value: Animated.Value, duration: number) =>
        Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: LOOP_NATIVE }));
      loops = [Animated.loop(Animated.sequence([breathe(1), breathe(0)])), worked ? round(spin, 14000) : round(rain, 620)];
      loops.forEach((loop) => loop.start());
    });
    return () => {
      cancelled = true;
      loops.forEach((loop) => loop.stop());
    };
  }, [kind, worked, t, idle, spin, rain]);

  const box = size * 1.6;
  /** A fraction of the box, in px. */
  const u = (n: number) => n * box;

  const path = useMemo(
    () =>
      worked
        ? // up from the corner, over the top, and down onto the bubbles
          flight([[-0.12, 0.8], [-0.02, -0.02], [0.52, 0.02], [0.44, 0.7]], 0.08, 0.48, Easing.inOut(Easing.quad))
        : // climbing straight into the cloud
          flight([[-0.12, 0.82], [0.0, 0.62], [0.06, 0.34], [0.27, 0.27]], 0.1, 0.42, into),
    [worked]
  );

  /** A value that follows eased keyframes along the story. */
  const at = (keys: Key[]) => t.interpolate({ ...curve(keys), extrapolate: 'clamp' });
  const degrees = (keys: Key[]) => {
    const c = curve(keys);
    return t.interpolate({ inputRange: c.inputRange, outputRange: c.outputRange.map((v) => `${v}deg`), extrapolate: 'clamp' });
  };
  const follow = (times: number[], values: number[]) => t.interpolate({ inputRange: times, outputRange: values, extrapolate: 'clamp' });
  const float = idle.interpolate({ inputRange: [0, 1], outputRange: [0, -u(0.028)] });

  /** A piece of art, `w` wide, centred on (x, y). */
  const place = (x: number, y: number, w: number, h: number) =>
    ({ position: 'absolute', left: u(x - w / 2), top: u(y - h / 2), width: u(w), height: u(h) }) as const;
  const fill = { width: '100%', height: '100%' } as const;

  // The plane's position, as offsets from the box centre.
  const plane = {
    translateX: follow(path.times, path.xs.map((x) => u(x - 0.5))),
    translateY: follow(path.times, path.ys.map((y) => u(y - 0.5))),
    rotate: t.interpolate({ inputRange: path.times, outputRange: path.turns.map((d) => `${d}deg`), extrapolate: 'clamp' }),
  };

  // The bubbles grow from their floor, so squashing and stretching looks like weight.
  const half = u(0.35);
  const squashX = worked
    ? // turns over like a card when the plane lands, and comes round in colour
      at([[0, 0.5], [0.12, 1.1, out], [0.2, 0.96, smooth], [0.27, 1, smooth], [0.41, 1], [0.48, 0.06, into], [0.57, 1.14, out], [0.66, 0.96, smooth], [0.74, 1, smooth]])
    : at([[0, 0.5], [0.12, 1.1, out], [0.2, 0.96, smooth], [0.27, 1, smooth]]);
  const squashY = worked
    ? at([[0, 0.5], [0.12, 0.9, out], [0.2, 1.06, smooth], [0.27, 1, smooth], [0.46, 0.84, smooth], [0.54, 1.16, out], [0.64, 0.95, smooth], [0.73, 1, smooth]])
    : at([[0, 0.5], [0.12, 0.9, out], [0.2, 1.06, smooth], [0.27, 1, smooth]]);

  return (
    <View style={[{ width: box, height: box }, style]} accessible accessibilityLabel={worked ? 'Success' : 'Something went wrong'} accessibilityRole="image">
      {/* light breaking out behind the bubbles */}
      {worked ? (
        <Animated.View
          style={[
            place(0.55, 0.55, 1.06, 1.06),
            {
              opacity: at([[0.46, 0], [0.54, 0.55, out], [1, 0.3, smooth]]),
              transform: [{ scale: at([[0.46, 0.2], [0.7, 1, over]]) }],
            },
          ]}
        >
          <Animated.View style={[fill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
            {Array.from({ length: RAYS }, (_, i) => (
              <View key={i} style={{ position: 'absolute', left: u(0.505), top: 0, width: u(0.05), height: u(1.06), alignItems: 'center', transform: [{ rotate: `${(i * 180) / RAYS}deg` }] }}>
                <View style={{ width: u(0.035), height: u(0.2), borderRadius: u(0.02), backgroundColor: Illo.cloud }} />
                <View style={{ flex: 1 }} />
                <View style={{ width: u(0.035), height: u(0.2), borderRadius: u(0.02), backgroundColor: Illo.cloud }} />
              </View>
            ))}
          </Animated.View>
        </Animated.View>
      ) : null}

      {/* the soft ground everything stands on */}
      <Animated.View
        style={{
          position: 'absolute',
          left: u(0.14),
          top: u(0.85),
          width: u(0.8),
          height: u(0.1),
          borderRadius: u(0.06),
          backgroundColor: worked ? Illo.teal : '#8FA9B8',
          opacity: at([[0, 0], [0.14, 0.18]]),
          transform: [{ scaleX: squashX }],
        }}
      />

      {/* the chat bubbles */}
      <Animated.View
        style={[
          place(0.55, 0.57, 0.7, 0.7),
          {
            opacity: at([[0, 0], [0.06, 1, linear]]),
            transform: [
              { translateX: worked ? 0 : at([[0.66, 0], [0.71, -u(0.045), smooth], [0.76, u(0.045), smooth], [0.81, -u(0.03), smooth], [0.86, u(0.018), smooth], [0.91, 0, smooth]]) },
              { translateY: half },
              { scaleX: squashX },
              { scaleY: squashY },
              { translateY: -half },
            ],
          },
        ]}
      >
        <Animated.Image source={ART.closed} style={[fill, { position: 'absolute', opacity: worked ? at([[0.475, 1], [0.485, 0, linear]]) : 1 }]} resizeMode="contain" />
        {worked ? <Animated.Image source={ART.open} style={[fill, { position: 'absolute', opacity: at([[0.475, 0], [0.485, 1, linear]]) }]} resizeMode="contain" /> : null}
      </Animated.View>

      {worked ? (
        <>
          {/* the dotted loop the plane leaves behind */}
          {[3, 6, 9, 12, 15, 18, 21].map((i, n) => (
            <Animated.View
              key={i}
              style={[
                place(path.xs[i], path.ys[i], 0.032, 0.032),
                {
                  borderRadius: u(0.02),
                  backgroundColor: n % 2 ? Illo.amber : Illo.teal,
                  opacity: at([[path.times[i], 0], [path.times[i] + 0.03, 1, linear], [path.times[i] + 0.2, 0, into]]),
                  transform: [{ scale: at([[path.times[i], 1.4], [path.times[i] + 0.2, 0.3, linear]]) }],
                },
              ]}
            />
          ))}

          <Animated.Image
            source={ART.plane}
            resizeMode="contain"
            style={[
              place(0.5, 0.5, 0.42, 0.29),
              {
                opacity: at([[0.07, 0], [0.11, 1, linear], [0.45, 1], [0.48, 0, linear]]),
                transform: [
                  { translateX: plane.translateX },
                  { translateY: plane.translateY },
                  { rotate: plane.rotate },
                  { scale: at([[0.1, 1.15], [0.34, 0.95, smooth], [0.48, 0.22, into]]) },
                ],
              },
            ]}
          />

          {/* confetti thrown up, then falling */}
          {CONFETTI.map((colour, i) => {
            const angle = (-Math.PI * (0.06 + (0.88 * i) / (CONFETTI.length - 1))) as number;
            const reach = 0.42 + (i % 3) * 0.09;
            const dx = Math.cos(angle) * reach;
            const dy = Math.sin(angle) * reach;
            const start = 0.49 + (i % 4) * 0.012;
            return (
              <Animated.View
                key={i}
                style={[
                  place(0.48, 0.62, 0.04, i % 2 ? 0.04 : 0.065),
                  {
                    borderRadius: i % 2 ? u(0.02) : u(0.008),
                    backgroundColor: colour,
                    opacity: at([[start, 0], [start + 0.02, 1, linear], [0.84, 1], [0.98, 0, linear]]),
                    transform: [
                      { translateX: at([[start, 0], [0.74, u(dx)], [1, u(dx * 1.18), linear]]) },
                      { translateY: at([[start, 0], [0.72, u(dy)], [1, u(dy + 0.26), into]]) },
                      { rotate: degrees([[start, 0], [1, i % 2 ? 420 : -380, out]]) },
                    ],
                  },
                ]}
              />
            );
          })}

          {/* hearts */}
          {[[0.16, 0.45, 0.14, 0.56], [0.9, 0.47, 0.11, 0.62], [0.3, 0.19, 0.085, 0.68]].map(([x, y, w, start], i) => (
            <Animated.View
              key={i}
              style={[
                place(x, y, w, w),
                {
                  opacity: at([[start, 0], [start + 0.04, 1, linear]]),
                  transform: [
                    { translateY: at([[start, u(0.24)], [start + 0.24, 0]]) },
                    { scale: at([[start, 0.2], [start + 0.2, 1, over]]) },
                  ],
                },
              ]}
            >
              <Animated.Image source={ART.heart} resizeMode="contain" style={[fill, { transform: [{ translateY: float }] }]} />
            </Animated.View>
          ))}

          {/* a ring bursts as the tick lands */}
          <Animated.View
            style={[
              place(0.77, 0.22, 0.36, 0.36),
              {
                borderRadius: u(0.18),
                borderWidth: 3,
                borderColor: Illo.teal,
                opacity: at([[0.7, 0], [0.72, 0.9, linear], [0.96, 0]]),
                transform: [{ scale: at([[0.7, 0.8], [0.96, 1.75]]) }],
              },
            ]}
          />

          {/* the tick shoots out of the bubbles */}
          <Animated.View
            style={[
              place(0.77, 0.22, 0.36, 0.36),
              {
                opacity: at([[0.52, 0], [0.55, 1, linear]]),
                transform: [
                  { translateX: at([[0.52, -u(0.28)], [0.72, 0, smooth]]) },
                  { translateY: at([[0.52, u(0.4)], [0.66, -u(0.08), out], [0.74, 0, smooth]]) },
                  { scale: at([[0.52, 0.15], [0.68, 1.28, out], [0.77, 0.9, smooth], [0.85, 1.04, smooth], [0.92, 1, smooth]]) },
                  { rotate: degrees([[0.52, -200], [0.78, 0, over]]) },
                ],
              },
            ]}
          >
            <Animated.Image source={ART.check} resizeMode="contain" style={[fill, { transform: [{ translateY: float }] }]} />
          </Animated.View>
        </>
      ) : (
        <>
          {/* rain under the cloud */}
          {[0.14, 0.23, 0.32].map((x, i) => (
            <Animated.View key={x} style={[place(x, 0.38 + (i % 2) * 0.03, 0.024, 0.06), { opacity: at([[0.46, 0], [0.56, 1, linear]]) }]}>
              <Animated.View
                style={[
                  fill,
                  {
                    borderRadius: u(0.02),
                    backgroundColor: '#7FB8D6',
                    opacity: rain.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
                    transform: [{ translateY: rain.interpolate({ inputRange: [0, 1], outputRange: [0, u(0.15 + i * 0.025)] }) }],
                  },
                ]}
              />
            </Animated.View>
          ))}

          {/* the cloud slides in, and jolts when the plane hits it */}
          <Animated.View
            style={[
              place(0.25, 0.24, 0.44, 0.26),
              {
                opacity: at([[0.04, 0], [0.12, 1, linear]]),
                transform: [
                  { translateX: at([[0.04, -u(0.36)], [0.3, 0, over], [0.42, 0], [0.47, u(0.05)], [0.55, 0, smooth]]) },
                  { scale: at([[0.41, 1], [0.46, 1.18], [0.53, 0.95, smooth], [0.6, 1, smooth]]) },
                ],
              },
            ]}
          >
            <Animated.Image source={ART.cloud} resizeMode="contain" style={[fill, { transform: [{ translateY: float }] }]} />
          </Animated.View>

          <Animated.Image
            source={ART.plane}
            resizeMode="contain"
            style={[
              place(0.5, 0.5, 0.38, 0.26),
              {
                opacity: at([[0.09, 0], [0.13, 1, linear], [0.41, 1], [0.44, 0, linear]]),
                transform: [{ translateX: plane.translateX }, { translateY: plane.translateY }, { rotate: plane.rotate }],
              },
            ]}
          />
          {/* it tumbles down bent, and bounces */}
          <Animated.Image
            source={ART.bent}
            resizeMode="contain"
            style={[
              place(0.2, 0.81, 0.34, 0.25),
              {
                opacity: at([[0.41, 0], [0.44, 1, linear]]),
                transform: [
                  { translateX: at([[0.42, u(0.08)], [0.52, -u(0.06), smooth], [0.64, u(0.02), smooth], [0.76, 0, smooth]]) },
                  { translateY: at([[0.42, -u(0.54)], [0.47, -u(0.6)], [0.66, 0, into], [0.73, -u(0.09), out], [0.8, 0, into], [0.84, -u(0.025), out], [0.88, 0, into]]) },
                  { rotate: degrees([[0.42, 0], [0.66, 390, linear], [0.82, 375, smooth]]) },
                ],
              },
            ]}
          />

          {/* the warning mark drops in */}
          <Animated.View
            style={[
              place(0.79, 0.22, 0.33, 0.33),
              {
                opacity: at([[0.66, 0], [0.69, 1, linear]]),
                transform: [
                  { translateY: at([[0.66, -u(0.3)], [0.78, 0, into], [0.84, -u(0.06), out], [0.9, 0, into]]) },
                  { scale: at([[0.66, 1], [0.78, 1], [0.8, 1.16], [0.88, 1, smooth]]) },
                  { rotate: degrees([[0.66, -25], [0.8, 14, smooth], [0.88, -8, smooth], [0.96, 0, smooth]]) },
                ],
              },
            ]}
          >
            <Animated.Image source={ART.alert} resizeMode="contain" style={[fill, { transform: [{ translateY: float }] }]} />
          </Animated.View>
        </>
      )}
    </View>
  );
}
