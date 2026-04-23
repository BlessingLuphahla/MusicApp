import { StyleSheet, Dimensions } from 'react-native'
import { COLORS } from './theme.colors'

const { width, height } = Dimensions.get('window')

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1f3a',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },

  // Track List
  trackList: {
    flex: 1,
    paddingVertical: 8,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: '#141829',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  trackItemActive: {
    backgroundColor: '#1a2847',
    borderColor: '#00d4ff',
    borderWidth: 2,
  },
  trackInfo: {
    flex: 1,
    marginLeft: 8,
  },
  trackTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ccc',
  },
  trackArtist: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  trackDuration: {
    fontSize: 12,
    color: '#666',
  },

  // Now Playing Section
  nowPlayingSection: {
    height: '45%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#1a1f3a',
  },

  animatedIconContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },

  nowPlayingLabel: {
    fontSize: 11,
    color: '#007acc',
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  nowPlayingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginVertical: 4,
  },
  nowPlayingArtist: {
    fontSize: 14,
    color: '#00d4aa',
    marginBottom: 12,
  },

  // Progress
  progressContainer: {
    height: 4,
    backgroundColor: '#1a1f3a',
    borderRadius: 2,
    marginVertical: 8,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#00d4ff',
    borderRadius: 2,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  timeText: {
    fontSize: 11,
    color: '#888',
  },

  // Seekable Area
  seekableArea: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginHorizontal: -4,
    alignItems: 'center',
  },
  seekHandle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00d4ff',
    marginBottom: 4,
  },
  seekText: {
    fontSize: 10,
    color: '#007acc',
  },

  // Headphone Info
  headphoneInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#ff6b6b20',
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#ff6b6b',
    marginBottom: 8,
  },
  headphoneInfoText: {
    fontSize: 11,
    color: '#ff9999',
  },

  // AB Repeat Controls
  abRepeatContainer: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
    paddingHorizontal: 4,
  },
  abButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#1a1f3a',
    borderWidth: 1,
    borderColor: '#00d4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  abButtonActive: {
    backgroundColor: '#1a3a3a',
    borderColor: '#00ff88',
  },
  abButtonText: {
    fontSize: 11,
    color: '#00d4ff',
    fontWeight: 'bold',
  },

  // Playback Controls
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginVertical: 12,
    paddingBottom: 8,
  },
  controlButton: {
    padding: 8,
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#00d4ff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },

  // Empty State
  emptyText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 40,
    fontSize: 14,
  },

  // Player screen styles
  playerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  playerGradient: {
    flex: 1,
  },
  playerSafeArea: {
    flex: 1,
    paddingTop: 40,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  backButton: {
    padding: 8,
  },
  playerHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  placeholder: {
    width: 40,
  },
  albumArtContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  albumArtGradient: {
    width: 250,
    height: 250,
    borderRadius: 125,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 20,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  trackInfoContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    marginBottom: 40,
  },
  playerTrackTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  playerTrackArtist: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  playerProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  playerTimeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    minWidth: 40,
  },
  playerProgressBar: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    marginHorizontal: 10,
  },
  playerProgressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 2,
  },
  playerControlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  playerControlButton: {
    padding: 16,
  },
  playerPlayButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
    elevation: 8,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
})

// Export both for compatibility
export const APP_STYLES = styles