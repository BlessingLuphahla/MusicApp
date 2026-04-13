import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  PermissionsAndroid,
  Platform,
  FlatList,
  Alert,
  SafeAreaView,
  Animated,
  Easing,
  Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import TrackPlayer, { State, usePlaybackState, useProgress } from 'react-native-track-player';
import RNFS from 'react-native-fs';

import { APP_STYLES as styles } from '../styles/app.styles';
import { COLORS } from '../styles/theme.colors';
import Header from '../components/Header';

export interface Track {
  id: string;
  path: string;
  title: string;
  artist?: string;
  duration?: number;
}

const { width } = Dimensions.get('window');

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const playbackState = usePlaybackState();
  const progress = useProgress();

  useEffect(() => {
    setupPlayer();
    requestPermissions();

    return () => {
      TrackPlayer.destroy();
    };
  }, []);

  useEffect(() => {
    const state = playbackState.state;
    setIsPlaying(state === State.Playing);
  }, [playbackState]);

  useEffect(() => {
    if (isPlaying) {
      startAnimations();
    } else {
      stopAnimations();
    }
  }, [isPlaying]);

  const setupPlayer = async () => {
    await TrackPlayer.setupPlayer();
    TrackPlayer.updateOptions({
      capabilities: [
        TrackPlayer.CAPABILITY_PLAY,
        TrackPlayer.CAPABILITY_PAUSE,
        TrackPlayer.CAPABILITY_SKIP_TO_NEXT,
        TrackPlayer.CAPABILITY_SKIP_TO_PREVIOUS,
        TrackPlayer.CAPABILITY_STOP,
      ],
      compactCapabilities: [
        TrackPlayer.CAPABILITY_PLAY,
        TrackPlayer.CAPABILITY_PAUSE,
      ],
      notificationCapabilities: [
        TrackPlayer.CAPABILITY_PLAY,
        TrackPlayer.CAPABILITY_PAUSE,
        TrackPlayer.CAPABILITY_SKIP_TO_NEXT,
        TrackPlayer.CAPABILITY_SKIP_TO_PREVIOUS,
      ],
    });
  };

  const startAnimations = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();

    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    }).start();
  };

  const stopAnimations = () => {
    pulseAnim.setValue(1);
    slideAnim.setValue(0);
  };

  const requestPermissions = async () => {
    if (Platform.OS !== 'android') return scanMusicFiles();

    try {
      let granted;

      if (Number(Platform.Version) >= 33) {
        granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
        );
      } else {
        granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
        );
      }

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        scanMusicFiles();
      } else {
        Alert.alert(
          'Permission Denied',
          'This app needs access to your storage to find music files. Please enable it in settings.',
          [{ text: 'OK' }]
        );
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const scanMusicFiles = async () => {
    const dirs = [
      RNFS.ExternalStorageDirectoryPath + '/Music',
      RNFS.DownloadDirectoryPath,
      RNFS.ExternalStorageDirectoryPath + '/Download'
    ];

    let found: Track[] = [];

    for (const dir of dirs) {
      try {
        const exists = await RNFS.exists(dir);
        if (!exists) continue;

        const files = await RNFS.readDir(dir);

        // Filter out hidden files and system files
        const audio = files.filter(f =>
          /\.(mp3|wav|m4a|flac|aac)$/i.test(f.name) &&
          !f.name.startsWith('.') &&
          !f.name.includes('AUD-') && // Android system audio files
          !f.name.includes('Record') // Recording files
        );

        const mapped: Track[] = audio.map((f, i) => ({
          id: String(found.length + i),
          path: f.path,
          title: f.name.replace(/\.(mp3|wav|m4a|flac|aac)$/i, ''),
          artist: 'Unknown Artist'
        }));

        found = [...found, ...mapped];
      } catch (error) {
        console.log(`Error scanning ${dir}:`, error);
      }
    }

    if (found.length > 0) {
      setTracks(found);
      await TrackPlayer.add(found.map(track => ({
        id: track.id,
        url: `file://${track.path}`,
        title: track.title,
        artist: track.artist,
      })));
    } else {
      Alert.alert('No Music Found', 'No audio files found in Music or Downloads folders.');
    }
  };

  const playTrack = async (track: Track, index: number) => {
    try {
      await TrackPlayer.skip(index);
      await TrackPlayer.play();
      setCurrentTrack(track);
      setCurrentIndex(index);
    } catch (error) {
      Alert.alert('Playback Error', 'Failed to play the selected track.');
    }
  };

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
      const currentTrackIndex = await TrackPlayer.getCurrentTrack();
      if (currentTrackIndex !== null && tracks[currentTrackIndex]) {
        setCurrentTrack(tracks[currentTrackIndex]);
        setCurrentIndex(currentTrackIndex);
      }
    } catch (error) {
      console.log('Skip to next error:', error);
    }
  };

  const skipToPrevious = async () => {
    try {
      await TrackPlayer.skipToPrevious();
      const currentTrackIndex = await TrackPlayer.getCurrentTrack();
      if (currentTrackIndex !== null && tracks[currentTrackIndex]) {
        setCurrentTrack(tracks[currentTrackIndex]);
        setCurrentIndex(currentTrackIndex);
      }
    } catch (error) {
      console.log('Skip to previous error:', error);
    }
  };

  const openPlayer = () => {
    if (currentTrack) {
      navigation.navigate('Player', { track: currentTrack, tracks, currentIndex });
    }
  };

  const renderTrackItem = ({ item, index }: { item: Track; index: number }) => {
    const isActive = currentTrack?.id === item.id;

    return (
      <Animated.View
        style={{
          transform: [{ translateX: slideAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [width, 0]
          })}],
          opacity: slideAnim
        }}
      >
        <TouchableOpacity
          style={[styles.trackItem, isActive && styles.trackItemActive]}
          onPress={() => playTrack(item, index)}
          activeOpacity={0.7}
        >
          <View style={styles.trackIcon}>
            <Icon
              name={isActive ? "music-note" : "music-note-outline"}
              size={24}
              color={isActive ? COLORS.accent : COLORS.textSecondary}
            />
          </View>

          <View style={styles.trackInfo}>
            <Text style={[styles.trackName, isActive && styles.trackNameActive]} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.trackArtist} numberOfLines={1}>
              {item.artist}
            </Text>
          </View>

          {isActive && isPlaying && (
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Icon name="volume-high" size={20} color={COLORS.accent} />
            </Animated.View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Header />

        {currentTrack && (
          <TouchableOpacity
            style={styles.miniPlayer}
            onPress={openPlayer}
            activeOpacity={0.8}
          >
            <Animated.View style={[styles.miniPlayerContent, { transform: [{ scale: pulseAnim }] }]}>
              <Icon name='music-circle' size={40} color={COLORS.accent} />
              <View style={styles.miniPlayerInfo}>
                <Text style={styles.miniPlayerTitle} numberOfLines={1}>
                  {currentTrack.title}
                </Text>
                <Text style={styles.miniPlayerArtist}>
                  {currentTrack.artist}
                </Text>
              </View>
              <TouchableOpacity onPress={togglePlayPause} style={styles.miniPlayButton}>
                <Icon
                  name={isPlaying ? 'pause' : 'play'}
                  size={24}
                  color={COLORS.background}
                />
              </TouchableOpacity>
            </Animated.View>
          </TouchableOpacity>
        )}

        <View style={styles.controls}>
          <TouchableOpacity
            onPress={skipToPrevious}
            style={styles.controlButton}
            disabled={!currentTrack}
          >
            <Icon name="skip-previous" size={32} color={currentTrack ? COLORS.accent : COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlayPause}
            style={[styles.playButton, !currentTrack && styles.playButtonDisabled]}
            disabled={!currentTrack}
          >
            <Icon
              name={isPlaying ? 'pause' : 'play'}
              size={40}
              color="#FFF"
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={skipToNext}
            style={styles.controlButton}
            disabled={!currentTrack}
          >
            <Icon name="skip-next" size={32} color={currentTrack ? COLORS.accent : COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {tracks.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="music-off" size={80} color={COLORS.textSecondary} />
            <Text style={styles.emptyStateText}>No Music Found</Text>
            <TouchableOpacity
              onPress={scanMusicFiles}
              style={styles.scanButton}
            >
              <Icon name="refresh" size={20} color="#FFF" />
              <Text style={styles.scanButtonText}>Scan Folders</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={tracks}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.trackList}
            renderItem={renderTrackItem}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
    </View>
  );
};

export default HomeScreen;