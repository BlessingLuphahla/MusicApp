import React from 'react';
import { View, Text, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { APP_STYLES as styles } from '../styles/app.styles'
import { COLORS } from '../styles/theme.colors'


const Header = ({ spin }) => {

  return (
    <View style={styles.header}>
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <Icon name="music" size={30} color={COLORS.accent} />
      </Animated.View>
      <Text style={styles.title}>REDD AXE</Text>
      <Icon name="music" size={30} color={COLORS.accent} />
    </View>
  );

};

export default Header;

