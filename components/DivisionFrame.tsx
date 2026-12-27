import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { divisionStyle } from '../constants/divisions';
import { AppText } from './AppText';

interface DivisionFrameProps {
  /** 0 = I (mejor), 1 = II, 2 = III, 3 = IV. */
  division: number;
  /** Número de puesto que se muestra dentro, sin foto. */
  place: number;
  size?: number;
  textColor?: string;
  label?: string;
}

/** Marco de división de la clasificación: lleva el número de puesto, nunca una foto. */
export const DivisionFrame: React.FC<DivisionFrameProps> = ({
  division,
  place,
  size = 40,
  textColor = '#FFFFFF',
  label,
}) => {
  const style = divisionStyle(division);
  const pad = Math.max(6, Math.round(size * 0.2));
  const box = size + pad * 2;
  const edge = Math.max(2, Math.round(size * 0.1));
  const gid = `division-frame-${style.roman}`;
  const corner = (x: number, y: number, dx: number, dy: number) =>
    `M ${x} ${y + dy} L ${x} ${y} L ${x + dx} ${y}`;
  const inner = pad - edge;
  const placeSize = place > 99 ? Math.round(size * 0.38) : Math.round(size * 0.5);

  return (
    <View
      style={[styles.wrap, { width: box, height: box }]}
      accessibilityLabel={label}
      pointerEvents="none"
    >
      <Svg width={box} height={box} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={style.light} />
            <Stop offset="45%" stopColor={style.metal} />
            <Stop offset="100%" stopColor={style.dark} />
          </LinearGradient>
        </Defs>
        <Rect
          x={inner}
          y={inner}
          width={box - inner * 2}
          height={box - inner * 2}
          rx={edge + 6}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={edge}
        />
        <Rect
          x={inner + edge * 0.9}
          y={inner + edge * 0.9}
          width={box - (inner + edge * 0.9) * 2}
          height={box - (inner + edge * 0.9) * 2}
          rx={edge + 3}
          fill="none"
          stroke={style.light}
          strokeWidth={0.9}
          opacity={0.55}
        />
        <Path
          d={corner(inner + 1, inner + 1, edge * 2.4, edge * 2.4)}
          stroke={style.light}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={corner(box - inner - 1, inner + 1, -edge * 2.4, edge * 2.4)}
          stroke={style.light}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={corner(inner + 1, box - inner - 1, edge * 2.4, -edge * 2.4)}
          stroke={style.dark}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={corner(box - inner - 1, box - inner - 1, -edge * 2.4, -edge * 2.4)}
          stroke={style.dark}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <AppText style={[styles.place, { color: textColor, fontSize: placeSize }]} numberOfLines={1}>
        {place}
      </AppText>
      <View style={[styles.badge, { backgroundColor: style.metal, borderColor: style.light }]}>
        <AppText style={[styles.badgeText, { color: style.ink }]} numberOfLines={1}>
          {style.roman}
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: {
    fontWeight: '800',
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    minWidth: 22,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
