import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  PermissionsAndroid,
  Platform,
  Animated,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import RNFS from 'react-native-fs';
import Sound from 'react-native-sound';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import MusicControl from 'react-native-music-control';
import { styles } from './src/styles/app.styles';

Sound.setCategory('Playback', true);

// Setup music control
MusicControl.enableBackgroundMode(true);
MusicControl.enableControl('play', true);
MusicControl.enableControl('pause', true);
MusicControl.enableControl('stop', false);
MusicControl.enableControl('nextTrack', true);
MusicControl.enableControl('previousTrack', true);
MusicControl.enableControl('seek', true);

interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number;
  path: string;
}

interface ABPoints {
  start: number | null;
  end: number | null;
}

export default function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number | null>(
    null,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Sound | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isABMode, setIsABMode] = useState(false);
  const [aPoints, setAPoints] = useState<ABPoints>({ start: null, end: null });
  const [headphoneMinutes, setHeadphoneMinutes] = useState(0);
  const [showHeadphoneWarning, setShowHeadphoneWarning] = useState(false);

  const playTimeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const headphoneTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const seekableAreaRef = useRef<View>(null);
  const [seekableWidth, setSeekableWidth] = useState(0);

  // Use refs for values needed in callbacks to avoid stale closures
  const isPlayingRef = useRef(isPlaying);
  const isABModeRef = useRef(isABMode);
  const aPointsRef = useRef(aPoints);
  const currentTrackIndexRef = useRef(currentTrackIndex);
  const tracksRef = useRef(tracks);
  const soundRef = useRef(sound);
  const durationRef = useRef(duration);

  // Keep refs in sync with state
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isABModeRef.current = isABMode;
  }, [isABMode]);

  useEffect(() => {
    aPointsRef.current = aPoints;
  }, [aPoints]);

  useEffect(() => {
    currentTrackIndexRef.current = currentTrackIndex;
  }, [currentTrackIndex]);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const loadTracks = useCallback(async () => {
    try {
      const musicPath =
        Platform.OS === 'android'
          ? `${RNFS.ExternalStorageDirectoryPath}/Music`
          : `${RNFS.DocumentDirectoryPath}/Music`;

      const exists = await RNFS.exists(musicPath);
      if (!exists) {
        Alert.alert('Info', 'Music folder not found');
        return;
      }

      const files = await RNFS.readDir(musicPath);
      const musicFiles = files
        .filter(
          file =>
            !file.isDirectory() &&
            /\.(mp3|wav|aac|m4a|ogg|flac)$/i.test(file.name) &&
            !file.name.startsWith('.'),
        )
        .map((file, idx) => ({
          id: `${idx}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          artist: 'Unknown',
          duration: 0,
          path: file.path,
        }));

      setTracks(musicFiles);
    } catch (error) {
      console.error('Error loading tracks:', error);
    }
  }, []);

  const playTrack = useCallback((index: number) => {
    // Stop existing sound
    if (soundRef.current) {
      soundRef.current.stop(() => soundRef.current?.release());
    }
    if (playTimeIntervalRef.current) {
      clearInterval(playTimeIntervalRef.current);
      playTimeIntervalRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (headphoneTimerRef.current) {
      clearInterval(headphoneTimerRef.current);
      headphoneTimerRef.current = null;
    }

    const track = tracksRef.current[index];
    if (!track) return;

    const newSound = new Sound(track.path, '', error => {
      if (error) {
        Alert.alert('Error', 'Could not load track');
        return;
      }

      setSound(newSound);
      const trackDuration = newSound.getDuration();
      setDuration(trackDuration);
      setCurrentTrackIndex(index);
      setCurrentTime(0);
      setIsPlaying(true);
      setHeadphoneMinutes(0);

      // Update music control
      MusicControl.setNowPlaying({
        title: track.title,
        artist: track.artist,
        duration: trackDuration,
        elapsedTime: 0,
      });

      // Start playback
      newSound.play(success => {
        if (success) {
          setIsPlaying(false);
          // Auto-play next track
          if (
            currentTrackIndexRef.current !== null &&
            currentTrackIndexRef.current < tracksRef.current.length - 1
          ) {
            playTrack(currentTrackIndexRef.current + 1);
          }
        }
      });

      // Update progress every 500ms
      const progressInterval = setInterval(() => {
        newSound.getCurrentTime(time => {
          setCurrentTime(time);

          // Update music control elapsed time with current playing state
          MusicControl.updatePlayback({
            elapsedTime: time,
            state: isPlayingRef.current
              ? MusicControl.STATE_PLAYING
              : MusicControl.STATE_PAUSED,
          });

          // Check AB repeat
          if (
            isABModeRef.current &&
            aPointsRef.current.end &&
            time >= aPointsRef.current.end
          ) {
            newSound.setCurrentTime(aPointsRef.current.start || 0);
          }
        });
      }, 500);

      progressIntervalRef.current = progressInterval;

      // Start headphone timer
      const headphoneTimer = setInterval(() => {
        if (isPlayingRef.current) {
          setHeadphoneMinutes(prev => prev + 1);
        }
      }, 60000); // Every minute

      headphoneTimerRef.current = headphoneTimer;
    });
  }, []);

  const togglePlayPause = useCallback(() => {
    if (!soundRef.current) {
      if (tracksRef.current.length > 0) {
        playTrack(0);
      }
      return;
    }

    setIsPlaying(prev => {
      const newIsPlaying = !prev;

      if (newIsPlaying) {
        soundRef.current?.play();
        MusicControl.updatePlayback({
          state: MusicControl.STATE_PLAYING,
        });
      } else {
        soundRef.current?.pause();
        MusicControl.updatePlayback({
          state: MusicControl.STATE_PAUSED,
        });
      }

      return newIsPlaying;
    });
  }, [playTrack]);

  const playNext = useCallback(() => {
    if (
      currentTrackIndexRef.current !== null &&
      currentTrackIndexRef.current < tracksRef.current.length - 1
    ) {
      playTrack(currentTrackIndexRef.current + 1);
    } else if (currentTrackIndexRef.current === tracksRef.current.length - 1) {
      setIsPlaying(false);
    }
  }, [playTrack]);

  const playPrevious = useCallback(() => {
    if (
      currentTrackIndexRef.current !== null &&
      currentTrackIndexRef.current > 0
    ) {
      playTrack(currentTrackIndexRef.current - 1);
    }
  }, [playTrack]);

  const seekTo = useCallback((time: number) => {
    if (soundRef.current) {
      const seekTime = Math.max(0, Math.min(time, durationRef.current));
      soundRef.current.setCurrentTime(seekTime);
      setCurrentTime(seekTime);
    }
  }, []);

  // Refs for MusicControl handlers
  const togglePlayPauseRef = useRef(togglePlayPause);
  const playNextRef = useRef(playNext);
  const playPreviousRef = useRef(playPrevious);
  const seekToRef = useRef(seekTo);

  // Keep handler refs updated
  useEffect(() => {
    togglePlayPauseRef.current = togglePlayPause;
  }, [togglePlayPause]);

  useEffect(() => {
    playNextRef.current = playNext;
  }, [playNext]);

  useEffect(() => {
    playPreviousRef.current = playPrevious;
  }, [playPrevious]);

  useEffect(() => {
    seekToRef.current = seekTo;
  }, [seekTo]);

  // Request permissions and setup music controls - RUNS ONCE
  useEffect(() => {
    (async () => {
      if (Platform.OS === 'android') {
        try {
          const perms =
            Number(Platform.Version) >= 33
              ? [PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO]
              : [
                  PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                  PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                ];

          const granted = await PermissionsAndroid.requestMultiple(perms);
          const hasPermission = Object.values(granted).some(
            g => g === PermissionsAndroid.RESULTS.GRANTED,
          );
          if (hasPermission) loadTracks();
        } catch (err) {
          console.warn(err);
        }
      } else {
        loadTracks();
      }
    })();

    // Music control events - using refs to always get latest handlers

    // Music control events - using refs to always get latest handlers
    // @ts-ignore - MusicControl types may be outdated
    MusicControl.on('play', () => {
      togglePlayPauseRef.current();
    });

    // @ts-ignore
    MusicControl.on('pause', () => {
      togglePlayPauseRef.current();
    });

    // @ts-ignore
    MusicControl.on('nextTrack', () => {
      playNextRef.current();
    });

    // @ts-ignore
    MusicControl.on('previousTrack', () => {
      playPreviousRef.current();
    });

    // @ts-ignore
    MusicControl.on('seek', (pos: number) => {
      seekToRef.current(pos / 1000);
    });

    return () => {
      if (playTimeIntervalRef.current)
        clearInterval(playTimeIntervalRef.current);
      if (progressIntervalRef.current)
        clearInterval(progressIntervalRef.current);
      if (headphoneTimerRef.current) clearInterval(headphoneTimerRef.current);
      soundRef.current?.stop();
      soundRef.current?.release();
      MusicControl.stopControl();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - runs only once

  // Pulse animation when playing
  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isPlaying, pulseAnim]);

  // Monitor headphone usage
  useEffect(() => {
    if (isPlaying && headphoneMinutes >= 40 && !showHeadphoneWarning) {
      setShowHeadphoneWarning(true);
      Alert.alert(
        '⚠️ Headphone Warning',
        "You've been using headphones for over 40 minutes. Consider taking a break to protect your hearing.",
        [{ text: 'Got it', onPress: () => setShowHeadphoneWarning(false) }],
      );
    }
  }, [headphoneMinutes, isPlaying, showHeadphoneWarning]);

  const setAPoint = useCallback(() => {
    setAPoints(prev => ({ ...prev, start: currentTime }));
    Alert.alert('✓ Point A Set', `A: ${formatTime(currentTime)}`);
  }, [currentTime]);

  const setBPoint = useCallback(() => {
    if (aPoints.start === null) {
      Alert.alert('Set Point A First', 'Please set Point A before Point B');
      return;
    }
    setAPoints(prev => ({ ...prev, end: currentTime }));
    Alert.alert('✓ Point B Set', `B: ${formatTime(currentTime)}`);
  }, [aPoints.start, currentTime]);

  const toggleABRepeat = useCallback(() => {
    if (aPoints.start === null || aPoints.end === null) {
      Alert.alert('Incomplete', 'Set both A and B points first');
      return;
    }
    if (!isABMode) {
      seekTo(aPoints.start);
    }
    setIsABMode(!isABMode);
  }, [aPoints.start, aPoints.end, isABMode, seekTo]);

  const clearABPoints = useCallback(() => {
    setAPoints({ start: null, end: null });
    setIsABMode(false);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleSeekPress = useCallback(
    (e: any) => {
      if (seekableWidth > 0) {
        const xPos = e.nativeEvent.locationX;
        const newTime = (xPos / seekableWidth) * duration;
        seekTo(newTime);
      }
    },
    [seekableWidth, duration, seekTo],
  );

  const renderTrack = ({ item, index }: { item: Track; index: number }) => (
    <TouchableOpacity
      style={[
        styles.trackItem,
        currentTrackIndex === index && styles.trackItemActive,
      ]}
      onPress={() => playTrack(index)}
    >
      <Icon
        name={currentTrackIndex === index ? 'music' : 'music-box-outline'}
        size={24}
        color={currentTrackIndex === index ? '#00d4ff' : '#888'}
        style={{ marginRight: 12 }}
      />
      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.trackTitle,
            currentTrackIndex === index && { color: '#00d4ff' },
          ]}
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text
          style={[
            styles.trackArtist,
            currentTrackIndex === index && { color: '#00d4aa' },
          ]}
          numberOfLines={1}
        >
          {item.artist}
        </Text>
      </View>
      {isPlaying && currentTrackIndex === index && (
        <Icon name="volume-high" size={20} color="#00ff88" />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0e27" />

      {/* Header */}
      <LinearGradient colors={['#1a1f3a', '#0a0e27']} style={styles.header}>
        <Text style={styles.headerTitle}>🎵 MusicApp v1.0</Text>
        <TouchableOpacity onPress={loadTracks}>
          <Icon name="refresh" size={24} color="#00d4ff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Track List */}
      {tracks.length === 0 ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Icon name="music-off" size={60} color="#555" />
          <Text style={{ color: '#aaa', marginTop: 10, fontSize: 16 }}>
            No music found
          </Text>
        </View>
      ) : (
        <FlatList
          data={tracks}
          renderItem={renderTrack}
          keyExtractor={item => item.id}
          style={styles.trackList}
        />
      )}

      {/* Now Playing Section */}
      {currentTrackIndex !== null && (
        <LinearGradient
          colors={['#0a0e27', '#1a1f3a']}
          style={styles.nowPlayingSection}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Animated Icon */}
            <View style={styles.animatedIconContainer}>
              <Animated.View
                style={{
                  transform: [{ scale: pulseAnim }],
                }}
              >
                <Icon name="music-circle" size={60} color="#00d4ff" />
              </Animated.View>
            </View>

            {/* Track Info */}
            <Text style={styles.nowPlayingTitle} numberOfLines={1}>
              {tracks[currentTrackIndex]?.title || 'Unknown'}
            </Text>
            <Text style={styles.nowPlayingArtist} numberOfLines={1}>
              {tracks[currentTrackIndex]?.artist || 'Unknown'}
            </Text>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${(currentTime / (duration || 1)) * 100}%` },
                ]}
              />
            </View>

            {/* Time Display */}
            <View style={styles.timeContainer}>
              <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>

            {/* Seekable Area */}
            <TouchableOpacity
              activeOpacity={0.8}
              ref={seekableAreaRef}
              onLayout={e => setSeekableWidth(e.nativeEvent.layout.width)}
              style={styles.seekableArea}
              onPress={handleSeekPress}
            >
              <View style={styles.seekHandle} />
              <Text style={styles.seekText}>← Tap to Seek →</Text>
            </TouchableOpacity>

            {/* Headphone Info */}
            {headphoneMinutes > 0 && (
              <View style={styles.headphoneInfoContainer}>
                <Icon name="headphones" size={14} color="#ff6b6b" />
                <Text style={styles.headphoneInfoText}>
                  {headphoneMinutes}m playing |{' '}
                  {Math.max(0, 40 - headphoneMinutes)}m until warning
                </Text>
              </View>
            )}

            {/* AB Repeat Controls */}
            <View style={styles.abRepeatContainer}>
              <TouchableOpacity
                style={[
                  styles.abButton,
                  aPoints.start !== null && styles.abButtonActive,
                ]}
                onPress={setAPoint}
              >
                <Icon
                  name="alpha-a"
                  size={18}
                  color={aPoints.start !== null ? '#00ff88' : '#00d4ff'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.abButton,
                  aPoints.end !== null && styles.abButtonActive,
                ]}
                onPress={setBPoint}
              >
                <Icon
                  name="alpha-b"
                  size={18}
                  color={aPoints.end !== null ? '#00ff88' : '#00d4ff'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.abButton, isABMode && styles.abButtonActive]}
                onPress={toggleABRepeat}
                disabled={aPoints.start === null || aPoints.end === null}
              >
                <Icon
                  name="repeat"
                  size={18}
                  color={isABMode ? '#ff00ff' : '#00d4ff'}
                />
              </TouchableOpacity>

              <TouchableOpacity style={styles.abButton} onPress={clearABPoints}>
                <Icon name="close" size={18} color="#ff6b6b" />
              </TouchableOpacity>
            </View>

            {/* Playback Controls */}
            <View style={styles.controlsContainer}>
              <TouchableOpacity
                onPress={playPrevious}
                style={styles.controlButton}
              >
                <Icon name="skip-previous" size={32} color="#00d4ff" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={togglePlayPause}
                style={styles.playButton}
              >
                <Icon
                  name={isPlaying ? 'pause' : 'play'}
                  size={40}
                  color="#fff"
                />
              </TouchableOpacity>

              <TouchableOpacity onPress={playNext} style={styles.controlButton}>
                <Icon name="skip-next" size={32} color="#00d4ff" />
              </TouchableOpacity>
            </View>
          </ScrollView>
        </LinearGradient>
      )}
    </SafeAreaView>
  );
}
