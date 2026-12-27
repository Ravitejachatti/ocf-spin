import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Text } from 'react-native-paper';
import { createAudioPlayer } from 'expo-audio';
import { assets } from '../constants/assets';

const DURATION_MS = 10000;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const RAY_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);
const ORBITS = [
  { radiusPct: 0.15, duration: 9000, color: '#B9B9B9', size: 5.2 },
  { radiusPct: 0.22, duration: 15000, color: '#E6C98B', size: 7.2 },
  { radiusPct: 0.30, duration: 22000, color: '#4F8FD8', size: 8.0 },
  { radiusPct: 0.39, duration: 32000, color: '#C9603A', size: 6.4 },
  { radiusPct: 0.48, duration: 48000, color: '#D9B27A', size: 12.0 },
] as const;

export function OpeningAnimation() {
  const [visible, setVisible] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const { width, height } = useWindowDimensions();
  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);

  const [progress] = useState(() => new Animated.Value(0));
  const [sunBreath] = useState(() => new Animated.Value(0));
  const [moonDrift] = useState(() => new Animated.Value(0));
  const [raySpin] = useState(() => new Animated.Value(0));
  const [planetSpins] = useState(() => ORBITS.map(() => new Animated.Value(0)));

  useEffect(() => {
    if (!visible) return;

    let player: ReturnType<typeof createAudioPlayer> | null = null;
    try {
      player = createAudioPlayer(assets.omIntro);
      player.volume = 0.85;
      playerRef.current = player;
      const playResult = player.play() as unknown as Promise<void> | undefined;
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(() => setAudioBlocked(true));
      }
    } catch {
      setTimeout(() => setAudioBlocked(true), 0);
    }

    const mainAnim = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: USE_NATIVE_DRIVER,
    });

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sunBreath, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(sunBreath, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );

    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(moonDrift, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(moonDrift, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );

    const rayLoop = Animated.loop(
      Animated.timing(raySpin, { toValue: 1, duration: 40000, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
    );

    const planetLoops = planetSpins.map((val, i) =>
      Animated.loop(
        Animated.timing(val, { toValue: 1, duration: ORBITS[i].duration, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER }),
      ),
    );

    mainAnim.start();
    breathLoop.start();
    driftLoop.start();
    rayLoop.start();
    planetLoops.forEach((loop) => loop.start());

    const fadeTimer = setTimeout(() => {
      try {
        if (playerRef.current) playerRef.current.volume = 0.25;
      } catch {
        // ignore
      }
    }, DURATION_MS - 1200);

    const timer = setTimeout(() => {
      setVisible(false);
    }, DURATION_MS);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(timer);
      mainAnim.stop();
      breathLoop.stop();
      driftLoop.stop();
      rayLoop.stop();
      planetLoops.forEach((loop) => loop.stop());
      try {
        player?.pause();
        player?.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [visible, progress, sunBreath, moonDrift, raySpin, planetSpins]);

  const handleSkip = () => {
    setVisible(false);
  };

  const handleEnableSound = () => {
    const player = playerRef.current;
    if (!player) return;
    try {
      player.volume = 0.85;
      const playResult = player.play() as unknown as Promise<void> | undefined;
      if (playResult && typeof playResult.then === 'function') {
        playResult.then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
      } else {
        setAudioBlocked(false);
      }
    } catch {
      setTimeout(() => setAudioBlocked(true), 0);
    }
  };

  if (!visible) return null;

  const halfWidth = width / 2;
  const medalSize = Math.min(width * 0.66, 300);
  const sysSize = halfWidth * 1.5;
  const leftSunSize = halfWidth * 0.7;
  const moonSize = halfWidth * 0.34;

  const overlayOpacity = progress.interpolate({
    inputRange: [0, 0.93, 1],
    outputRange: [1, 1, 0],
  });

  const leftTranslateX = progress.interpolate({
    inputRange: [0, 0.72, 0.92, 1],
    outputRange: [0, 0, -halfWidth * 1.05, -halfWidth * 1.05],
  });

  const rightTranslateX = progress.interpolate({
    inputRange: [0, 0.72, 0.92, 1],
    outputRange: [0, 0, halfWidth * 1.05, halfWidth * 1.05],
  });

  const centreOpacity = progress.interpolate({
    inputRange: [0, 0.74, 0.86, 1],
    outputRange: [1, 1, 0, 0],
  });

  const medalOpacity = progress.interpolate({
    inputRange: [0, 0.05, 0.18, 1],
    outputRange: [0, 0, 1, 1],
  });

  const medalScale = progress.interpolate({
    inputRange: [0, 0.05, 0.18, 1],
    outputRange: [0.7, 0.7, 1, 1],
  });

  const imageZoom = progress.interpolate({
    inputRange: [0, 0.74, 1],
    outputRange: [1.25, 1.02, 1.02],
  });

  const teOpacity = progress.interpolate({
    inputRange: [0, 0.16, 0.26, 1],
    outputRange: [0, 0, 1, 1],
  });

  const teTranslateY = progress.interpolate({
    inputRange: [0, 0.16, 0.26, 1],
    outputRange: [10, 10, 0, 0],
  });

  const enOpacity = progress.interpolate({
    inputRange: [0, 0.24, 0.34, 1],
    outputRange: [0, 0, 1, 1],
  });

  const sunScale = sunBreath.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const moonTranslateX = moonDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  const moonTranslateY = moonDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const rayRotate = raySpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[styles.overlay, { opacity: overlayOpacity }]}
      accessibilityRole="alert"
      accessibilityLabel="OM"
    >
      {/* Left cream half: breathing sun + drifting moon */}
      <Animated.View
        style={[
          styles.halfLeft,
          { transform: [{ translateX: leftTranslateX }] },
        ]}
      >
        <Animated.View
          style={[
            styles.leftSun,
            {
              width: leftSunSize,
              height: leftSunSize,
              borderRadius: leftSunSize / 2,
              left: -halfWidth * 0.18,
              top: height * 0.14,
              transform: [{ scale: sunScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.moon,
            {
              width: moonSize,
              height: moonSize,
              borderRadius: moonSize / 2,
              left: halfWidth * 0.42,
              top: height * 0.56,
              transform: [{ translateX: moonTranslateX }, { translateY: moonTranslateY }],
            },
          ]}
        >
          <View
            style={[
              styles.moonShadow,
              {
                width: moonSize * 0.88,
                height: moonSize * 0.88,
                borderRadius: (moonSize * 0.88) / 2,
                right: -moonSize * 0.18,
                top: -moonSize * 0.08,
              },
            ]}
          />
        </Animated.View>
      </Animated.View>

      {/* Right dark half: golden sun, rotating rays, orbit rings & planets */}
      <Animated.View
        style={[
          styles.halfRight,
          { transform: [{ translateX: rightTranslateX }] },
        ]}
      >
        <View
          style={[
            styles.solarSystem,
            {
              width: sysSize,
              height: sysSize,
              right: -halfWidth * 0.7,
              top: (height - sysSize) / 2,
            },
          ]}
        >
          {/* Orbit rings */}
          {ORBITS.map((orbit) => {
            const diameter = sysSize * orbit.radiusPct * 2;
            return (
              <View
                key={`ring-${orbit.radiusPct}`}
                style={[
                  styles.orbitRing,
                  {
                    width: diameter,
                    height: diameter,
                    borderRadius: diameter / 2,
                  },
                ]}
              />
            );
          })}

          {/* Rotating rays */}
          <Animated.View
            style={[
              styles.raysLayer,
              {
                width: sysSize,
                height: sysSize,
                transform: [{ rotate: rayRotate }],
              },
            ]}
          >
            {RAY_ANGLES.map((angle, idx) => {
              const rayLen = idx % 2 === 0 ? sysSize * 0.16 : sysSize * 0.1;
              return (
                <View
                  key={`ray-${angle}`}
                  style={[
                    styles.rayWrap,
                    {
                      width: sysSize,
                      height: sysSize,
                      transform: [{ rotate: `${angle}deg` }],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rayLine,
                      {
                        height: rayLen,
                        top: sysSize * 0.02,
                      },
                    ]}
                  />
                </View>
              );
            })}
          </Animated.View>

          {/* Center sun */}
          <View
            style={[
              styles.rightSun,
              {
                width: sysSize * 0.2,
                height: sysSize * 0.2,
                borderRadius: sysSize * 0.1,
              },
            ]}
          />

          {/* Orbiting planets */}
          {ORBITS.map((orbit, idx) => {
            const orbitDiameter = sysSize * orbit.radiusPct * 2;
            const rotate = planetSpins[idx].interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '360deg'],
            });
            return (
              <Animated.View
                key={`planet-${orbit.radiusPct}`}
                style={[
                  styles.planetTrack,
                  {
                    width: orbitDiameter,
                    height: orbitDiameter,
                    transform: [{ rotate }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.planet,
                    {
                      width: orbit.size,
                      height: orbit.size,
                      borderRadius: orbit.size / 2,
                      backgroundColor: orbit.color,
                      top: -orbit.size / 2,
                    },
                  ]}
                />
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>

      {/* Center Ganapathi medal & OM labels */}
      <Animated.View
        pointerEvents="none"
        style={[styles.center, { opacity: centreOpacity }]}
      >
        <Animated.View
          style={[
            styles.medalOuter,
            {
              width: medalSize + 12,
              height: medalSize + 12,
              borderRadius: (medalSize + 12) / 2,
              opacity: medalOpacity,
              transform: [{ scale: medalScale }],
            },
          ]}
        >
          <View
            style={[
              styles.medal,
              {
                width: medalSize,
                height: medalSize,
                borderRadius: medalSize / 2,
              },
            ]}
          >
            <Animated.View style={[styles.imageWrap, { transform: [{ scale: imageZoom }] }]}>
              <Image source={assets.ganapathi} style={styles.image} resizeMode="cover" />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.pillTe,
            { opacity: teOpacity, transform: [{ translateY: teTranslateY }] },
          ]}
        >
          <Text style={styles.omTe}>ఓం</Text>
        </Animated.View>

        <Animated.View style={[styles.pillEn, { opacity: enOpacity }]}>
          <Text style={styles.omEn}>OM</Text>
        </Animated.View>
      </Animated.View>

      {audioBlocked ? (
        <Pressable style={styles.soundBtn} onPress={handleEnableSound} accessibilityRole="button">
          <Text style={styles.soundText}>🔊 Tap for sound / ధ్వని కోసం తాకండి</Text>
        </Pressable>
      ) : null}

      <Pressable style={styles.skipBtn} onPress={handleSkip} accessibilityRole="button">
        <Text style={styles.skipText}>Skip / దాటవేయి</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    overflow: 'hidden',
  },
  halfLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: '#F6F4EA',
    overflow: 'hidden',
  },
  halfRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: '#0B0F0D',
    overflow: 'hidden',
  },
  leftSun: {
    position: 'absolute',
    backgroundColor: '#F2B84B',
    borderWidth: 6,
    borderColor: '#FFE9A8',
    shadowColor: '#F2B84B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 36,
    elevation: 10,
  },
  moon: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  moonShadow: {
    position: 'absolute',
    backgroundColor: '#C9CDBF',
    opacity: 0.45,
  },
  solarSystem: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(232, 184, 74, 0.28)',
  },
  raysLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rayWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  rayLine: {
    position: 'absolute',
    width: 2.5,
    borderRadius: 2,
    backgroundColor: '#E8B84A',
    opacity: 0.85,
  },
  rightSun: {
    position: 'absolute',
    backgroundColor: '#F2B84B',
    borderWidth: 4,
    borderColor: '#FFF3C4',
    shadowColor: '#F2B84B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 24,
    elevation: 8,
  },
  planetTrack: {
    position: 'absolute',
    alignItems: 'center',
  },
  planet: {
    position: 'absolute',
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  medalOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(232, 184, 74, 0.25)',
    shadowColor: '#E8B84A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 28,
    elevation: 12,
  },
  medal: {
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#E8B84A',
    backgroundColor: '#FFFFFF',
  },
  imageWrap: {
    width: '100%',
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  pillTe: {
    backgroundColor: 'rgba(11, 15, 13, 0.72)',
    paddingHorizontal: 26,
    paddingVertical: 6,
    borderRadius: 999,
  },
  omTe: {
    fontSize: 40,
    fontWeight: '700',
    color: '#E8B84A',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  pillEn: {
    backgroundColor: 'rgba(11, 15, 13, 0.72)',
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 999,
  },
  omEn: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 4.5,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  skipBtn: {
    position: 'absolute',
    right: 14,
    bottom: 24,
    zIndex: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  soundBtn: {
    position: 'absolute',
    left: 14,
    bottom: 24,
    zIndex: 2,
    borderWidth: 1,
    borderColor: 'rgba(232, 184, 74, 0.75)',
    backgroundColor: 'rgba(11, 15, 13, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  soundText: {
    color: '#FFE9A8',
    fontSize: 13,
    fontWeight: '600',
  },
});
