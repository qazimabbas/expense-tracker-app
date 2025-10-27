import { Platform, StyleSheet, Text, View } from 'react-native'
import { Dimensions } from 'react-native';
import React from 'react'
import { ScreenWrapperProps } from '@/types'
import { colors } from '@/constants/theme';
import { StatusBar } from 'expo-status-bar';

const ScreenWrapper = ({style,children}:ScreenWrapperProps) => {
    const { height } = Dimensions.get('window');
    let paddingTop = Platform.OS === 'ios'? height * 0.06 : 50;
  return (
    <View style={[
        {
        paddingTop,
        flex:1,
        backgroundColor: colors.neutral900,
        },
        style,
    ]}>
        {children}
        <StatusBar style="light" />
    </View>
  )
}

export default ScreenWrapper

const styles = StyleSheet.create({})