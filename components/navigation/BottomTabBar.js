import React from "react";
import {
    View,
    Text,
    Pressable,
    StyleSheet,
} from "react-native";

import { usePathname, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const tabs = [
    {
        label: "Home",
        route: "/(tabs)",
        activeRoutes: ["/", "/home", "/(tabs)", "/(tabs)/home"],
        icon: "home",
        inactiveIcon: "home-outline",
        library: "ion",
    },
    {
        label: "Payments",
        route: "/(tabs)/payment",
        activeRoutes: ["/payment", "/(tabs)/payment"],
        icon: "send",
        inactiveIcon: "send-outline",
        library: "ion",
    },
    {
        label: "Cards",
        route: "/(tabs)/cards",
        activeRoutes: ["/cards", "/(tabs)/cards"],
        icon: "card",
        inactiveIcon: "card-outline",
        library: "ion",
    },
    {
        label: "Account",
        route: "/(tabs)/account",
        activeRoutes: ["/account", "/(tabs)/account"],
        icon: "bank",
        inactiveIcon: "bank-outline",
        library: "material",
    },
    {
        label: "Profile",
        route: "/(tabs)/profile",
        activeRoutes: ["/profile", "/(tabs)/profile"],
        icon: "person",
        inactiveIcon: "person-outline",
        library: "ion",
    },
];

export default function BottomTabBar() {
    const router = useRouter();
    const pathname = usePathname();
    const insets = useSafeAreaInsets();

    const renderIcon = (tab, active) => {
        const iconName = active ? tab.icon : tab.inactiveIcon;
        const color = active ? "#173F68" : "#718096";

        if (tab.library === "material") {
            return (
                <MaterialCommunityIcons
                    name={iconName}
                    size={25}
                    color={color}
                />
            );
        }

        return (
            <Ionicons
                name={iconName}
                size={25}
                color={color}
            />
        );
    };

    return (
        <View
            style={[
                styles.container,
                {
                    paddingBottom: Math.max(insets.bottom, 10),
                },
            ]}
        >
            {tabs.map((tab) => {
                const active = tab.activeRoutes.includes(pathname);

                return (
                    <Pressable
                        key={tab.label}
                        onPress={() => {
                            if (!active) {
                                router.replace(tab.route);
                            }
                        }}
                        style={styles.tab}
                    >
                        <View
                            style={[
                                styles.iconContainer,
                                active && styles.activeIconContainer,
                            ]}
                        >
                            {renderIcon(tab, active)}
                        </View>

                        <Text
                            style={[
                                styles.label,
                                active && styles.activeLabel,
                            ]}
                        >
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        minHeight: 85,
        backgroundColor: "#FFFFFF",
        borderTopWidth: 1,
        borderTopColor: "#F1F5F9",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingHorizontal: 4,
        paddingTop: 7,
        elevation: 8,
    },

    tab: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },

    iconContainer: {
        width: 65,
        height: 38,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 25,
    },

    activeIconContainer: {
        backgroundColor: "#E8EFF7",
    },

    label: {
        marginTop: 3,
        fontSize: 11,
        color: "#718096",
        fontWeight: "500",
    },

    activeLabel: {
        color: "#173F68",
        fontWeight: "700",
    },
});