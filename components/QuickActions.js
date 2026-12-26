import React from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from "react-native";

import {
    Send,
    Wallet,
    ReceiptText,
    QrCode,
    CreditCard,
    SlidersHorizontal,
    CirclePlus,
} from "lucide-react-native";

const firstRow = [
    {
        title: "Send Money",
        action: "send-money",
        icon: Send,
        color: "#0C345A",
        bg: "#E8EEF5",
    },
    {
        title: "UPI",
        action: "upi",
        icon: Wallet,
        color: "#0C345A",
        bg: "#E8EEF5",
    },
    {
        title: "Pay Bills",
        action: "pay-bills",
        icon: ReceiptText,
        color: "#0C345A",
        bg: "#E8EEF5",
    },
    {
        title: "Scan & Pay",
        action: "scan-pay",
        icon: QrCode,
        color: "#D93640",
        bg: "#FDEBED",
    },
];

const secondRow = [
    {
        title: "Digital Card",
        action: "digital-card",
        icon: CreditCard,
        color: "#0C345A",
        bg: "#E8EEF5",
    },
    {
        title: "Card Controls",
        action: "card-controls",
        icon: SlidersHorizontal,
        color: "#0C345A",
        bg: "#E8EEF5",
    },
    {
        title: "Add Money",
        action: "add-money",
        icon: CirclePlus,
        color: "#FFFFFF",
        bg: "#E8F5E9",
        iconBg: "#348344",
    },
];

export default function QuickActions({ onActionPress }) {
    const renderAction = (item) => {
        const Icon = item.icon;

        return (
            <TouchableOpacity
                key={item.title}
                activeOpacity={0.75}
                style={styles.actionCard}
                onPress={() => onActionPress?.(item.action)}
            >
                <View
                    style={[
                        styles.iconCircle,
                        { backgroundColor: item.bg },
                    ]}
                >
                    {item.iconBg ? (
                        <View style={styles.addIconCircle}>
                            <Icon
                                size={27}
                                color={item.color}
                                strokeWidth={2.8}
                            />
                        </View>
                    ) : (
                        <Icon
                            size={27}
                            color={item.color}
                            strokeWidth={2.8}
                        />
                    )}
                </View>

                <Text
                    style={styles.actionTitle}
                    numberOfLines={1}
                >
                    {item.title}
                </Text>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>
                Quick Actions
            </Text>

            <View style={styles.row}>
                {firstRow.map(renderAction)}
            </View>

            <View style={styles.row}>
                {secondRow.map(renderAction)}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        paddingHorizontal: 22,
        paddingTop: 12,
        paddingBottom: 10,
        backgroundColor: "#F7F8FC",
        gap: 14,
    },

    heading: {
        fontSize: 18,
        fontWeight: "800",
        color: "#173451",
        marginBottom: 6,
    },

    row: {
        flexDirection: "row",
        gap: 12,
    },

    actionCard: {
        flex: 1,
        height: 126,
        backgroundColor: "#FFFFFF",
        borderWidth: 1.5,
        borderColor: "#E1E7EF",
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
        paddingVertical: 12,
    },

    iconCircle: {
        width: 62,
        height: 62,
        borderRadius: 31,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 11,
    },

    addIconCircle: {
        width: 27,
        height: 27,
        borderRadius: 14,
        backgroundColor: "#348344",
        alignItems: "center",
        justifyContent: "center",
    },

    actionTitle: {
        fontSize: 13,
        fontWeight: "600",
        color: "#303B4B",
        letterSpacing: 0.3,
        textAlign: "center",
        includeFontPadding: false,
    },
});