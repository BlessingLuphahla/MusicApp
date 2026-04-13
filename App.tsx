import React from 'react';
import { StatusBar } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/styles/theme.colors';

const App: React.FC = () => {
  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.background}
      />
      <AppNavigator />
    </>
  );
};

export default App;import React, { useEffect, useRef, useState } from 'react'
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
  Easing
} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'
import Sound from 'react-native-sound'
import RNFS from 'react-native-fs'

import { APP_STYLES as styles } from './src/styles/app.styles'
import { COLORS } from './src/styles/theme.colors'
import Header from './src/components/Header'

Sound.setCategory('Playback')

export interface Track {
  id: string
  path: string
  title: string
}

const App: React.FC = () => {

  const [tracks, setTracks] = useState<Track[]>([])
  const [currentSound, setCurrentSound] = useState<Sound | null>(null)
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentIndex, setCurrentIndex] = useState<number>(0)

  const pulseAnim = useRef(new Animated.Value(1)).current
  const rotateAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    requestPermissions()

    return () => {
      currentSound?.release()
    }
  }, [])

  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true
          })
        ])
      ).start()

      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true
        })
      ).start()
    } else {
      pulseAnim.setValue(1)
      rotateAnim.setValue(0)
    }
  }, [isPlaying])

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg','360deg']
  })

  const requestPermissions = async () => {
    if (Platform.OS !== 'android') return scanMusicFiles()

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
  }

  const scanMusicFiles = async () => {

    const dirs = [
      RNFS.ExternalStorageDirectoryPath + '/Music',
      RNFS.DownloadDirectoryPath
    ]

    let found: Track[] = []

    for (const dir of dirs) {

      const exists = await RNFS.exists(dir)
      if (!exists) continue

      const files = await RNFS.readDir(dir)

      const audio = files.filter(f =>
        /\.(mp3|wav|m4a)$/i.test(f.name)
      )

      const mapped: Track[] = audio.map((f,i)=>({
        id:String(found.length+i),
        path:f.path,
        title:f.name.replace(/\.(mp3|wav|m4a)$/i,'')
      }))

      found=[...found,...mapped]
    }

    found.length
      ? setTracks(found)
      : Alert.alert('No Music Found')
  }

  const playTrack = (track:Track,index:number)=>{

    currentSound?.stop()
    currentSound?.release()

    const sound=new Sound(track.path,'',error=>{

      if(error) return Alert.alert('Playback failed')

      sound.play(()=>{
        setIsPlaying(false)
      })

      setIsPlaying(true)
    })

    setCurrentSound(sound)
    setCurrentTrack(track)
    setCurrentIndex(index)
  }

  const togglePlayPause=()=>{

    if(!currentSound) return

    isPlaying
      ? currentSound.pause()
      : currentSound.play(()=>setIsPlaying(false))

    setIsPlaying(!isPlaying)
  }

  const skipToNext=()=>{
    if(currentIndex < tracks.length-1)
      playTrack(tracks[currentIndex+1],currentIndex+1)
  }

  const skipToPrevious=()=>{
    if(currentIndex>0)
      playTrack(tracks[currentIndex-1],currentIndex-1)
  }

  return (

    <View style={styles.container}>
      <SafeAreaView>

        <Header spin={spin}/>

        {currentTrack && (
          <View style={styles.nowPlaying}>
            <Animated.View style={{transform:[{scale:pulseAnim}]}}>
              <Icon name='music-circle'
                    size={80}
                    color={COLORS.accent}/>
            </Animated.View>

            <Text style={styles.trackTitle}>
              {currentTrack.title}
            </Text>
          </View>
        )}

        <View style={styles.controls}>
          <TouchableOpacity onPress={skipToPrevious}>
            <Icon name="skip-previous"
              size={40}
              color={COLORS.accent}/>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlayPause}
            style={styles.playButton}>

            <Icon
              name={isPlaying?'pause':'play'}
              size={50}
              color="#FFF"/>
          </TouchableOpacity>

          <TouchableOpacity onPress={skipToNext}>
            <Icon name="skip-next"
             size={40}
             color={COLORS.accent}/>
          </TouchableOpacity>
        </View>

        {tracks.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 50 }}>
            <Icon name="music-off" size={60} color={COLORS.textSecondary} />
            <Text style={{ color: COLORS.textSecondary, marginTop: 10 }}>No Music Found</Text>
            <TouchableOpacity
              onPress={scanMusicFiles}
              style={{ marginTop: 20, padding: 12, backgroundColor: COLORS.accent, borderRadius: 8 }}>
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Scan Folders</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={tracks}
            keyExtractor={i=>i.id}
            contentContainerStyle={styles.trackList}
            renderItem={({item,index})=>{
              const isActive = currentTrack?.id === item.id;
              return (
                <TouchableOpacity
                  style={[styles.trackItem, isActive && styles.trackItemActive]}
                  onPress={()=>playTrack(item,index)}>

                  <Icon
                    name={isActive ? "music-note" : "music-note-outline"}
                    size={24}
                    color={isActive ? COLORS.accent : COLORS.textSecondary}
                  />

                  <Text style={[styles.trackName, isActive && styles.trackNameActive]}>
                    {item.title}
                  </Text>

                  {isActive && isPlaying && (
                     <Icon name="volume-high" size={20} color={COLORS.accent} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        )}

      </SafeAreaView>
    </View>

  )
}

export default App