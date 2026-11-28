import { Text } from '@/components/AppText';
import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/* A chat bubble drawn the way iPhone Messages draws it: one outline, a pill for a
   single line, and on the last bubble of a run a tail that grows out of the lower
   side, sweeps down to a point just past the edge and curls back into the bottom.
   Messages from the same person stack tight, with the joined corners tucked in.
   Mine sit on the right in brand teal; theirs on the left in grey.

   The outline is drawn as an SVG path from the bubble's measured size, so the
   tail and the bubble are one shape (no seams, no masks), on any background. */

const R = 18; // outer corner: a single line becomes a pill
const r = 5; // a corner that joins the bubble above or below
const PAD = 8; // room around the shape for the tail

type Tail = 'left' | 'right' | null;

/** A w × h rounded rectangle with its own radius at each corner. */
function rrect(w: number, h: number, c: { tl: number; tr: number; br: number; bl: number }): string {
  const [tl, tr, br, bl] = [c.tl, c.tr, c.br, c.bl].map((x) => Math.min(x, h / 2));
  return (
    `M${tl} 0 H${w - tr} A${tr} ${tr} 0 0 1 ${w} ${tr} V${h - br} A${br} ${br} 0 0 1 ${w - br} ${h} ` +
    `H${bl} A${bl} ${bl} 0 0 1 0 ${h - bl} V${tl} A${tl} ${tl} 0 0 1 ${tl} 0 Z`
  );
}

/* The tail, laid over the rounded end of the bubble in the same colour. Points are
   (outward from the side edge, up from the bottom): it leaves the curve of the
   bubble, sweeps down to a point just past the edge, and curls back under into the
   bottom, as in iPhone Messages. */
const TAIL: Array<[number, number]> = [[-16, -16], [-3, -16], [-2, -6], [2, -1.2], [7, 0], [2.5, 0.8], [-4, 0.2], [-9, -3.2]];

function tailPath(w: number, h: number, side: 'left' | 'right'): string {
  const P = TAIL.map(([a, b]) => [side === 'right' ? w + a : -a, h + b]);
  return (
    `M${P[0][0]} ${P[0][1]} L${P[1][0]} ${P[1][1]} C${P[2][0]} ${P[2][1]} ${P[3][0]} ${P[3][1]} ${P[4][0]} ${P[4][1]} ` +
    `C${P[5][0]} ${P[5][1]} ${P[6][0]} ${P[6][1]} ${P[7][0]} ${P[7][1]} Z`
  );
}

export default function MessageBubble({
  text,
  time,
  mine,
  first,
  last,
  color,
  textColor,
  timeColor,
}: {
  text: string;
  /** Shown under the last bubble of a run. */
  time?: string;
  mine: boolean;
  /** First and last of a run of messages from the same person. */
  first: boolean;
  last: boolean;
  color: string;
  textColor: string;
  timeColor: string;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || Math.abs(size.w - width) > 0.5 || Math.abs(size.h - height) > 0.5) setSize({ w: width, h: height });
  };

  const corners = mine
    ? { tl: R, bl: R, tr: first ? R : r, br: last ? R : r }
    : { tr: R, br: R, tl: first ? R : r, bl: last ? R : r };
  const tail: Tail = last ? (mine ? 'right' : 'left') : null;

  return (
    <View style={[styles.wrap, mine ? styles.mineWrap : styles.theirsWrap]}>
      <View onLayout={onLayout} style={[styles.bubble, !size && { backgroundColor: color, borderRadius: R }]}>
        {size ? (
          <Svg
            width={size.w + PAD * 2}
            height={size.h + PAD}
            viewBox={`${-PAD} 0 ${size.w + PAD * 2} ${size.h + PAD}`}
            style={styles.shape}
            pointerEvents="none"
          >
            <Path d={rrect(size.w, size.h, corners)} fill={color} />
            {tail ? <Path d={tailPath(size.w, size.h, tail)} fill={color} /> : null}
          </Svg>
        ) : null}
        <Text style={[styles.text, { color: textColor }]}>{text}</Text>
      </View>
      {last && time ? <Text style={[styles.time, { color: timeColor }, mine ? { alignSelf: 'flex-end' } : null]}>{time}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: '78%' },
  mineWrap: { alignItems: 'flex-end' },
  theirsWrap: { alignItems: 'flex-start' },
  bubble: { paddingHorizontal: 14, paddingVertical: 8, minHeight: 36, justifyContent: 'center' },
  shape: { position: 'absolute', left: -PAD, top: 0 },
  text: { fontSize: 16, lineHeight: 21 },
  time: { fontSize: 11, marginTop: 4, marginHorizontal: 8 },
});
