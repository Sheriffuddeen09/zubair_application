
import React from "react";
import { View } from "react-native";
import { Slot } from "expo-router";
import BottomTabBar from "../../components/navigation/BottomTabBar";

export default function TabsLayout() {
    return (
        <View className="flex-1 bg-white">
            <View className="flex-1">
                <Slot />
            </View>

            <BottomTabBar />
        </View>
    );
}
