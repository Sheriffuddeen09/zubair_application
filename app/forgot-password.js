
import React, { useState, useEffect } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
    ArrowLeft,
    ArrowRight,
    Mail,
    ShieldCheck,
    LockKeyhole,
    CheckCircle2,
    AlertCircle,
} from "lucide-react-native";

import api from "./Api/axios";
import { useProcessing } from "../context/ProcessingContext";

const ForgotPasswordScreen = () => {
    const router = useRouter();
    const { showProcessing, hideProcessing } = useProcessing();

    const [email, setEmail] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const handleSendResetLink = async () => {
        const normalizedEmail = email.trim().toLowerCase();

        setErrorMessage("");
        setSuccessMessage("");

        if (!normalizedEmail) {
            setErrorMessage("Please enter your email address.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            setErrorMessage("Please enter a valid email address.");
            return;
        }

        showProcessing();

        try {
            const response = await api.post(
                "/api/forgot-password",
                {
                    email: normalizedEmail,
                }
            );

            const result = response.data?.data ?? response.data;

            if (result?.success !== true) {
                throw new Error(
                    result?.message || "Unable to send reset link."
                );
            }

            setEmail(normalizedEmail);
            setSubmitted(true);

            setSuccessMessage(
                result.message ||
                "If an account exists for this email, a password reset link has been sent."
            );

        } catch (error) {
            console.log(
                "FORGOT PASSWORD ERROR:",
                error.response?.status,
                error.response?.data || error.message
            );

            setErrorMessage(
                error.response?.data?.message ||
                error.message ||
                "Unable to send password reset link. Please try again."
            );
        } finally {
            hideProcessing();
        }
    };

    useEffect(() => {
    if (!successMessage && !errorMessage) return;

    const timeout = setTimeout(() => {
        setSuccessMessage("");
        setErrorMessage("");
        setSubmitted(false);
    }, 5000);

    return () => clearTimeout(timeout);
}, [successMessage, errorMessage]);

    return (
        <SafeAreaView className="flex-1 bg-[#F4F7FC]">
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#F4F7FC"
            />

            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingHorizontal: 24,
                        paddingBottom: 35,
                    }}
                >
                    {/* HEADER */}

                    <TouchableOpacity
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                        className="w-12 h-12 rounded-2xl bg-white items-center justify-center mt-4"
                        style={{
                            elevation: 2,
                            shadowColor: "#000",
                            shadowOpacity: 0.04,
                            shadowRadius: 5,
                        }}
                    >
                        <ArrowLeft size={21} color="#173B68" />
                    </TouchableOpacity>

                    {/* MAIN CONTENT */}

                    <View className="flex-1 justify-center">

                        {/* ICON */}

                        <View className="items-center mb-8">
                            <View
                                className="w-[112px] h-[112px] rounded-[35px] bg-[#E4EDFF] items-center justify-center"
                            >
                                <View className="w-[78px] h-[78px] rounded-[27px] bg-[#174B91] items-center justify-center">
                                    <LockKeyhole
                                        size={37}
                                        color="#FFFFFF"
                                        strokeWidth={1.8}
                                    />
                                </View>

                                <View className="absolute right-1 bottom-1 w-9 h-9 rounded-full bg-white items-center justify-center">
                                    <ShieldCheck
                                        size={21}
                                        color="#16A36A"
                                    />
                                </View>
                            </View>
                        </View>

                        {/* TITLE */}

                        <Text className="text-[#102B49] text-[19px] font-extrabold text-center">
                            Forgot Password?
                        </Text>

                        <Text className="text-[#718096] text-[11px] text-center leading-6 mt-3 px-3">
                            Don't worry. Enter the email address associated
                            with your account and we'll send you a secure
                            link to reset your password.
                        </Text>

                        {/* SUCCESS */}

                        {submitted && (
                            <View className="bg-[#E8F8EF] border border-[#B9E8CB] rounded-2xl p-4 mt-8">
                                <View className="flex-row items-center">
                                    <CheckCircle2
                                        size={21}
                                        color="#16834A"
                                    />
                                    <Text className="text-[#167442] font-bold ml-2">
                                        Request submitted
                                    </Text>
                                </View>

                                <Text className="text-[#357A53] text-[10px] leading-5 mt-2">
                                    {successMessage}
                                </Text>

                                <Text className="text-[#357A53] text-[10px] mt-2">
                                    Please check your inbox and spam folder.
                                </Text>
                            </View>
                        )}

                        {/* EMAIL INPUT */}

                        <View className="mt-9">
                            <Text className="text-[#173451] text-[13px] font-bold mb-3">
                                Email Address
                            </Text>

                            <View className="h-[60px] bg-white border border-[#DCE4EF] rounded-2xl flex-row items-center px-4">
                                <Mail
                                    size={20}
                                    color="#7186A3"
                                />

                               <TextInput
                                value={email}
                                onChangeText={value => {
                                    setEmail(value);
                                    setErrorMessage("");
                                }}
                                placeholder="Enter your registered email"
                                placeholderTextColor="#A0AEC0"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                autoComplete="off"
                                textContentType="none"
                                importantForAutofill="no"
                                underlineColorAndroid="transparent"
                                selectionColor="#174B91"
                                cursorColor="#174B91"
                                style={{
                                    flex: 1,
                                    marginLeft: 12,
                                    color: "#173451",
                                    fontSize: 14,
                                    borderWidth: 0,
                                    outlineWidth: 0,
                                    backgroundColor: "transparent",
                                    padding: 0,
                                    elevation: 0,
                                }}
                                returnKeyType="send"
                                onSubmitEditing={handleSendResetLink}
                            />
                            </View>

                            {/* ERROR border */}

                            {!!errorMessage && (
                                <View className="flex-row items-start mt-3 px-1">
                                    <AlertCircle
                                        size={16}
                                        color="#DC2626"
                                    />

                                    <Text className="text-red-600 text-[12px] ml-2 flex-1">
                                        {errorMessage}
                                    </Text>
                                </View>
                            )}
                        </View>

                        {/* SUBMIT BUTTON */}

                        <TouchableOpacity
                            onPress={handleSendResetLink}
                            activeOpacity={0.85}
                            className="h-[58px] bg-[#174B91] rounded-2xl flex-row items-center justify-center mt-7"
                        >
                            <Text className="text-white font-extrabold text-[14px]">
                                Send Reset Link
                            </Text>

                            <ArrowRight
                                size={19}
                                color="#FFFFFF"
                                style={{ marginLeft: 10 }}
                            />
                        </TouchableOpacity>

                        {/* BACK TO LOGIN */}

                        <TouchableOpacity
                            onPress={() => router.replace("/")}
                            activeOpacity={0.7}
                            className="flex-row items-center justify-center mt-8"
                        >
                            <ArrowLeft
                                size={16}
                                color="#174B91"
                            />

                            <Text className="text-[#174B91] text-[13px] font-bold ml-2">
                                Back to Login
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* FOOTER */}

                    <View className="items-center mt-8">
                        <View className="flex-row items-center">
                            <ShieldCheck
                                size={15}
                                color="#8A9BB0"
                            />

                            <Text className="text-[#8A9BB0] text-[10px] ml-2">
                                Your account security is our priority
                            </Text>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

export default ForgotPasswordScreen;
