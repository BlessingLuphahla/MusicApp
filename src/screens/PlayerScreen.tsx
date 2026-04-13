import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Animated,
  Easing,
  PanResponder,
  StatusBar
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import TrackPlayer, { State, usePlaybackState, useProgress } from 'react-native-track-player';
import LinearGradient from 'react-native-linear-gradient';

import { APP_STYLES as styles } from '../styles/app.styles';
import { COLORS } from '../styles/theme.colors';

const { width, height } = Dimensions.get('window');

interface PlayerScreenProps {
  route: {
    params: {
      track: any;
      tracks: any[];
      currentIndex: number;
    };
  };
}

const PlayerScreen: React.FC<PlayerScreenProps> = ({ route }) => {
  const navigation = useNavigation();
  const { track, tracks, currentIndex } = route.params;

  const [currentTrack, setCurrentTrack] = useState(track);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndexState, setCurrentIndexState] = useState(currentIndex);

  const playbackState = usePlaybackState();
  const progress = useProgress();

  // Animations
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;

  // Pan responder for swipe down to close
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dy) > 20 && Math.abs(gestureState.dx) < 20;
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 100) {
          // Close screen
          Animated.timing(slideAnim, {
            toValue: height,
            duration: 300,
            useNativeDriver: true,
          }).start(() => navigation.goBack());
        } else {
          // Snap back
          Animated.spring(slideAnim, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  );

  useEffect(() => {
    StatusBar.setBarStyle('light-content');
    StatusBar.setBackgroundColor('transparent');
    StatusBar.setTranslucent(true);

    // Enter animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    startRotation();

    return () => {
      StatusBar.setBarStyle('default');
      StatusBar.setBackgroundColor(COLORS.background);
    };
  }, []);

  useEffect(() => {
    const state = playbackState.state;
    setIsPlaying(state === State.Playing);

    if (state === State.Playing) {
      startRotation();
    } else {
      rotateAnim.stopAnimation();
    }
  }, [playbackState]);

  const startRotation = () => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const togglePlayPause = async () => {
    try {
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        await TrackPlayer.play();
      }
    } catch (error) {
      console.log('Toggle play/pause error:', error);
    }
  };

  const skipToNext = async () => {
    try {
      await TrackPlayer.skipToNext();
      const newIndex = await TrackPlayer.getCurrentTrack();
      if (newIndex !== null && tracks[newIndex]) {
        setCurrentTrack(tracks[newIndex]);
        setCurrentIndexState(newIndex);
      }
    } catch (error) {
      console.log('Skip to next error:', error);
    }
  };

  const skipToPrevious = async () => {
    try {
      await TrackPlayer.skipToPrevious();
      const newIndex = await TrackPlayer.getCurrentTrack();
      if (newIndex !== null && tracks[newIndex]) {
        setCurrentTrack(tracks[newIndex]);
        setCurrentIndexState(newIndex);
      }
    } catch (error) {
      console.log('Skip to previous error:', error);
    }
  };

  const seekTo = async (position: number) => {
    try {
      await TrackPlayer.seekTo(position);
    } catch (error) {
      console.log('Seek error:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Animated.View
      style={[styles.playerContainer, { transform: [{ translateY: slideAnim }] }]}
      {...panResponder.current.panHandlers}
    >
      <LinearGradient
        colors={[COLORS.background, COLORS.card, COLORS.background]}
        style={styles.playerGradient}
      >
        <SafeAreaView style={styles.playerSafeArea}>
          {/* Header */}
          <View style={styles.playerHeader}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Icon name="chevron-down" size={28} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.playerHeaderTitle}>Now Playing</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Album Art */}
          <Animated.View
            style={[
              styles.albumArtContainer,
              {
                opacity: fadeAnim,
                transform: [
                  { rotate: spin },
                  { scale: scaleAnim }
                ]
              }
            ]}
          >
            <LinearGradient
              colors={[COLORS.accent + '40', COLORS.accent + '20', COLORS.accent + '40']}
              style={styles.albumArtGradient}
            >
              <Icon name="music-circle" size={120} color={COLORS.accent} />
            </LinearGradient>
          </Animated.View>

          {/* Track Info */}
          <Animated.View style={[styles.trackInfoContainer, { opacity: fadeAnim }]}>
            <Text style={styles.playerTrackTitle} numberOfLines={2}>
              {currentTrack.title}
            </Text>
            <Text style={styles.playerTrackArtist}>
              {currentTrack.artist || 'Unknown Artist'}
            </Text>
          </Animated.View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Text style={styles.timeText}>
              {formatTime(progress.position)}
            </Text>
            <TouchableOpacity
              style={styles.progressBar}
              onPress={(evt) => {
                const { locationX } = evt.nativeEvent;
                const progressWidth = width - 80;
                const newPosition = (locationX / progressWidth) * progress.duration;
                seekTo(newPosition);
              }}
              activeOpacity={1}
            >
              <View style={styles.progressBackground}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      width: progress.duration > 0
                        ? `${(progress.position / progress.duration) * 100}%`
                        : '0%'
                    }
                  ]}
                />
              </View>
              <View
                style={[
                  styles.progressHandle,
                  {
                    left: progress.duration > 0
                      ? `${(progress.position / progress.duration) * 100}%`
                      : '0%'
                  }
                ]}
              />
            </TouchableOpacity>
            <Text style={styles.timeText}>
              {formatTime(progress.duration)}
            </Text>
          </View>

          {/* Controls */}
          <View style={styles.playerControls}>
            <TouchableOpacity
              onPress={skipToPrevious}
              style={styles.playerControlButton}
            >
              <Icon name="skip-previous" size={40} color={COLORS.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={togglePlayPause}
              style={styles.playerPlayButton}
            >
              <Icon
                name={isPlaying ? 'pause' : 'play'}
                size={50}
                color="#FFF"
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={skipToNext}
              style={styles.playerControlButton}
            >
              <Icon name="skip-next" size={40} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Additional Actions */}
          <View style={styles.playerActions}>
            <TouchableOpacity style={styles.actionButton}>
              <Icon name="shuffle" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Icon name="repeat" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Icon name="heart-outline" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Icon name="playlist-music" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Animated.View>
  );
};

export default PlayerScreen;