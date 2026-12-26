
import React from "react";
import {
    ActivityIndicator,
    Modal,
    Text,
    View,
} from "react-native";

export default function ProcessingOverlay({ visible }) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => {}}
        >
            <View className="flex-1 items-center justify-center bg-black/60">
                <View className="h-[128px] w-[128px] items-center justify-center rounded-[27px] border border-slate-500/30 bg-[#101A30] shadow-2xl">
                    <ActivityIndicator
                        size="large"
                        color="#FFFFFF"
                    />

                    <Text className="mt-3 text-sm font-bold text-white">
                        Processing
                    </Text>
                </View>
            </View>
        </Modal>
    );
}
