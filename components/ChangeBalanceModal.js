
import React, { useEffect, useState } from "react";
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import {
    X,
    Pencil,
    Check,
    AlertCircle,
} from "lucide-react-native";

const PRESETS = [
    { label: "₹1 Lakh", value: 100000 },
    { label: "₹10 Lakh", value: 1000000 },
    { label: "₹5 Crore", value: 50000000 },
];

const formatINR = (value) => {
    const number = Number(value || 0);

    return `₹${number.toLocaleString("en-IN", {
        maximumFractionDigits: 0,
    })}`;
};

export default function ChangeBalanceModal({
    visible,
    onClose,
    currentBalance = 0,
    defaultBalance = 0,
    onSubmit,
}) {
    const [amount, setAmount] = useState(String(currentBalance));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (visible) {
            setAmount(String(currentBalance));
            setError("");
        }
    }, [visible, currentBalance]);

    const selectPreset = (value) => {
        setAmount(String(value));
        setError("");
    };

    const handleSubmit = async () => {
        const newBalance = Number(amount);

        if (
            !amount ||
            !Number.isFinite(newBalance) ||
            !Number.isInteger(newBalance) ||
            newBalance < 0
        ) {
            setError("Enter a valid whole-number balance.");
            return;
        }

        if (!onSubmit) {
            setError("Balance update service is unavailable.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const result = await onSubmit(newBalance);

            if (result?.status !== "success") {
                throw new Error(
                    result?.message || "Unable to update balance."
                );
            }

            onClose?.();
        } catch (err) {
            setError(err.message || "Unable to update balance.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => !loading && onClose?.()}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 justify-center bg-black/60 px-2"
            >
                <View className="bg-white rounded-[30px] px-7 pt-7 pb-7 max-h-[90%]">
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Header */}
                        <View className="flex-row items-center justify-between mb-6">
                            <View className="flex-row items-center flex-1">
                                <View className="w-14 h-14 rounded-full bg-[#EDF3F8] items-center justify-center">
                                    <Pencil size={23} color="#003766" />
                                </View>

                                <View className="ml-4 flex-1">
                                    <Text className="text-[#082D49] text-[19px] font-extrabold">
                                        Change Available Balance
                                    </Text>

                                    <Text className="text-black text-xs mt-1">
                                        Sets balance everywhere across the app
                                    </Text>
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={onClose}
                                disabled={loading}
                                className="ml-2"
                            >
                                <X size={27} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        {/* Current Balance */}
                        <View className="border border-gray-200 bg-[#F8FAFC] rounded-2xl px-5 py-4 flex-row items-center justify-between mb-6">
                            <Text className="text-black text-sm">
                                Current Balance
                            </Text>

                            <Text className="text-[#082D49] text-base font-extrabold">
                                {formatINR(currentBalance)}
                            </Text>
                        </View>

                        {/* New Balance */}
                        <Text className="text-[#082D49] text-sm font-bold mb-3">
                            New Available Balance
                        </Text>

                        <View className="border-2 border-[#475569] rounded-[20px] px-5 py-5 flex-row items-center">
                            <Text className="text-[#003766] text-[25px] font-extrabold mr-3">
                                ₹
                            </Text>

                            <TextInput
                                value={amount}
                                onChangeText={(value) => {
                                    setAmount(value.replace(/[^0-9]/g, ""));
                                    setError("");
                                }}
                                keyboardType="number-pad"
                                editable={!loading}
                                placeholder="Enter new balance"
                                placeholderTextColor="#94A3B8"
                                style={{
                                    borderWidth: 0,
                                    backgroundColor: "transparent",
                                    outlineStyle: "none",
                                }}
                                className="flex-1 text-[#172033] text-[26px] font-extrabold p-0"
                            />
                        </View>

                        {/* Quick Presets */}
                        <Text className="text-black text-sm mt-5 mb-3">
                            Quick Presets
                        </Text>

                        <View className="flex-row flex-wrap gap-2">
                            {PRESETS.map((item) => {
                                const selected =
                                    amount === String(item.value);

                                return (
                                    <TouchableOpacity
                                        key={item.value}
                                        disabled={loading}
                                        onPress={() => selectPreset(item.value)}
                                        className={`rounded-xl border px-3 py-3 ${
                                            selected
                                                ? "border-[#003766] bg-blue-50"
                                                : "border-gray-300 bg-[#F8FAFC]"
                                        }`}
                                    >
                                        <Text className="text-[#003766] text-xs font-extrabold">
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}

                            <TouchableOpacity
                                disabled={loading}
                                onPress={() => selectPreset(defaultBalance)}
                                className="rounded-xl border border-gray-300 bg-[#F8FAFC] px-3 py-3"
                            >
                                <Text className="text-[#003766] text-xs font-extrabold">
                                    Default ({formatINR(defaultBalance)})
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Formatted Preview */}
                        <View className="bg-[#F0FDF4] border-2 border-[#BBF7D0] rounded-2xl px-4 py-4 mt-5 flex-row items-center justify-between">
                            <Text className="text-[#397451] text-sm">
                                Formatted Preview:
                            </Text>

                            <Text className="text-[#287A3D] text-base font-extrabold">
                                {formatINR(amount)}
                            </Text>
                        </View>

                        {!!error && (
                            <View className="bg-red-50 rounded-xl p-3 mt-4 flex-row items-center">
                                <AlertCircle size={18} color="#DC2626" />

                                <Text className="text-red-600 text-xs ml-2 flex-1">
                                    {error}
                                </Text>
                            </View>
                        )}

                        {/* Update Button */}
                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={loading}
                            activeOpacity={0.85}
                            className={`rounded-2xl py-5 flex-row items-center justify-center mt-7 ${
                                loading ? "bg-blue-400" : "bg-[#003766]"
                            }`}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Check size={22} color="white" />
                            )}

                            <Text className="text-white text-base font-extrabold ml-3">
                                {loading
                                    ? "Updating Balance..."
                                    : "Set & Update Available Balance"}
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
