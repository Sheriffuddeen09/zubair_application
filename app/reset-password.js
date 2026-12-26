
import React, { useState } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import {
    ArrowLeft,
    ArrowRight,
    LockKeyhole,
    Eye,
    EyeOff,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    KeyRound,
} from "lucide-react-native";

import api from "./Api/axios";
import { useProcessing } from "../context/ProcessingContext";

const ResetPasswordScreen = () => {
    const router = useRouter();

    const { token, email } = useLocalSearchParams();

    const { showProcessing, hideProcessing } = useProcessing();

    const resetToken = Array.isArray(token) ? token[0] : token;
    const resetEmail = Array.isArray(email) ? email[0] : email;

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [errorMessage, setErrorMessage] = useState("");
    const [success, setSuccess] = useState(false);

    const passwordValid = password.length >= 8;
    const passwordsMatch =
        password.length > 0 &&
        password === confirmPassword;

    const handleResetPassword = async () => {
        setErrorMessage("");

        if (!resetToken || !resetEmail) {
            setErrorMessage(
                "Your password reset link is incomplete. Please request a new reset link."
            );
            return;
        }

        if (!password) {
            setErrorMessage("Please enter your new password.");
            return;
        }

        if (password.length < 8) {
            setErrorMessage(
                "Your password must contain at least 8 characters."
            );
            return;
        }

        if (password !== confirmPassword) {
            setErrorMessage("Your passwords do not match.");
            return;
        }

        showProcessing();

        try {
            const response = await api.post(
                "/api/reset-password",
                {
                    token: resetToken,
                    email: resetEmail,
                    password,
                    password_confirmation: confirmPassword,
                }
            );

            const result = response.data?.data ?? response.data;

            if (result?.success !== true) {
                throw new Error(
                    result?.message || "Unable to reset your password."
                );
            }

            setSuccess(true);
            setPassword("");
            setConfirmPassword("");

        } catch (error) {
            console.log(
                "RESET PASSWORD ERROR:",
                error.response?.status,
                error.response?.data || error.message
            );

            const validationErrors =
                error.response?.data?.errors;

            const firstValidationError =
                validationErrors
                    ? Object.values(validationErrors).flat()[0]
                    : null;

            setErrorMessage(
                firstValidationError ||
                error.response?.data?.message ||
                error.message ||
                "Unable to reset your password. Please try again."
            );

        } finally {
            hideProcessing();
        }
    };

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
                    {/* BACK BUTTON */}

                    <TouchableOpacity
                        onPress={() => router.replace("/")}
                        activeOpacity={0.7}
                        className="w-12 h-12 rounded-2xl bg-white items-center justify-center mt-4"
                    >
                        <ArrowLeft size={21} color="#173B68" />
                    </TouchableOpacity>

                    <View className="flex-1 justify-center">

                        {/* ICON */}

                        <View className="items-center mb-8">
                            <View className="w-[112px] h-[112px] rounded-[35px] bg-[#E4EDFF] items-center justify-center">
                                <View className="w-[78px] h-[78px] rounded-[27px] bg-[#174B91] items-center justify-center">
                                    <KeyRound
                                        size={36}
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

                        {/* SUCCESS SCREEN */}

                        {success ? (
                            <View className="items-center">
                                <CheckCircle2
                                    size={54}
                                    color="#16A36A"
                                />

                                <Text className="text-[#102B49] text-[19px] font-extrabold text-center mt-5">
                                    Password Reset!
                                </Text>

                                <Text className="text-[#718096] text-[10px] text-center leading-6 mt-3">
                                    Your password has been changed
                                    successfully. You can now log in
                                    using your new password.
                                </Text>

                                <TouchableOpacity
                                    onPress={() => router.replace("/")}
                                    activeOpacity={0.85}
                                    className="h-[58px] bg-[#174B91] rounded-2xl flex-row items-center justify-center w-full mt-9"
                                >
                                    <Text className="text-white font-extrabold text-[14px]">
                                        Continue to Login
                                    </Text>

                                    <ArrowRight
                                        size={19}
                                        color="#FFFFFF"
                                        style={{ marginLeft: 10 }}
                                    />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <>
                                {/* TITLE */}

                                <Text className="text-[#102B49] text-[19px] font-extrabold text-center">
                                    Create New Password
                                </Text>

                                <Text className="text-[#718096] text-[10px] text-center leading-6 mt-3 px-3">
                                    Choose a strong password that you
                                    haven't used before to protect
                                    your account.
                                </Text>

                                {/* EMAIL */}

                                <View className="mt-8 bg-[#E7EEF9] rounded-xl px-4 py-3">
                                    <Text className="text-[#718096] text-[10px] font-bold">
                                        RESETTING PASSWORD FOR
                                    </Text>

                                    <Text className="text-[#173451] text-[13px] font-bold mt-1">
                                        {resetEmail || "Email not provided"}
                                    </Text>
                                </View>

                                {/* NEW PASSWORD */}

                                <View className="mt-7">
                                    <Text className="text-[#173451] text-[10px] font-bold mb-3">
                                        New Password
                                    </Text>

                                    <View className="h-[60px] bg-white border border-[#DCE4EF] rounded-2xl flex-row items-center px-4">
                                        <LockKeyhole
                                            size={19}
                                            color="#7186A3"
                                        />

                                        <TextInput
                                            value={password}
                                            onChangeText={value => {
                                                setPassword(value);
                                                setErrorMessage("");
                                            }}
                                            placeholder="Enter new password"
                                            placeholderTextColor="#A0AEC0"
                                            secureTextEntry={!showPassword}
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            autoComplete="new-password"
                                            className="flex-1 ml-3 text-[#173451] text-[14px]"
                                        />

                                        <TouchableOpacity
                                            onPress={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            hitSlop={10}
                                        >
                                            {showPassword ? (
                                                <EyeOff size={20} color="#7186A3" />
                                            ) : (
                                                <Eye size={20} color="#7186A3" />
                                            )}
                                        </TouchableOpacity>
                                    </View>

                                    <View className="flex-row items-center mt-2">
                                        <CheckCircle2
                                            size={14}
                                            color={passwordValid ? "#16A36A" : "#A0AEC0"}
                                        />

                                        <Text
                                            className={`text-[10px] ml-2 ${
                                                passwordValid
                                                    ? "text-[#16A36A]"
                                                    : "text-[#8A9BB0]"
                                            }`}
                                        >
                                            At least 8 characters
                                        </Text>
                                    </View>
                                </View>

                                {/* CONFIRM PASSWORD */}

                                <View className="mt-5">
                                    <Text className="text-[#173451] text-[10px] font-bold mb-3">
                                        Confirm New Password
                                    </Text>

                                    <View className="h-[60px] bg-white border border-[#DCE4EF] rounded-2xl flex-row items-center px-4">
                                        <LockKeyhole
                                            size={19}
                                            color="#7186A3"
                                        />

                                        <TextInput
                                            value={confirmPassword}
                                            onChangeText={value => {
                                                setConfirmPassword(value);
                                                setErrorMessage("");
                                            }}
                                            placeholder="Confirm new password"
                                            placeholderTextColor="#A0AEC0"
                                            secureTextEntry={!showConfirmPassword}
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            autoComplete="new-password"
                                            className="flex-1 ml-3 text-[#173451] text-[14px]"
                                        />

                                        <TouchableOpacity
                                            onPress={() =>
                                                setShowConfirmPassword(!showConfirmPassword)
                                            }
                                            hitSlop={10}
                                        >
                                            {showConfirmPassword ? (
                                                <EyeOff size={20} color="#7186A3" />
                                            ) : (
                                                <Eye size={20} color="#7186A3" />
                                            )}
                                        </TouchableOpacity>
                                    </View>

                                    {confirmPassword.length > 0 && (
                                        <View className="flex-row items-center mt-2">
                                            <CheckCircle2
                                                size={14}
                                                color={passwordsMatch ? "#16A36A" : "#DC2626"}
                                            />

                                            <Text
                                                className={`text-[11px] ml-2 ${
                                                    passwordsMatch
                                                        ? "text-[#16A36A]"
                                                        : "text-red-500"
                                                }`}
                                            >
                                                {passwordsMatch
                                                    ? "Passwords match"
                                                    : "Passwords do not match"}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                {/* ERROR */}

                                {!!errorMessage && (
                                    <View className="flex-row items-start mt-4 bg-red-50 border border-red-100 rounded-xl p-3">
                                        <AlertCircle
                                            size={17}
                                            color="#DC2626"
                                        />

                                        <Text className="text-red-600 text-[12px] ml-2 flex-1">
                                            {errorMessage}
                                        </Text>
                                    </View>
                                )}

                                {/* SUBMIT */}

                                <TouchableOpacity
                                    onPress={handleResetPassword}
                                    activeOpacity={0.85}
                                    disabled={!resetToken || !resetEmail}
                                    className={`h-[58px] bg-[#174B91] rounded-2xl flex-row items-center justify-center mt-8 ${
                                        !resetToken || !resetEmail
                                            ? "opacity-50"
                                            : ""
                                    }`}
                                >
                                    <Text className="text-white font-extrabold text-[14px]">
                                        Reset Password
                                    </Text>

                                    <ArrowRight
                                        size={19}
                                        color="#FFFFFF"
                                        style={{ marginLeft: 10 }}
                                    />
                                </TouchableOpacity>

                                {!resetToken || !resetEmail ? (
                                    <TouchableOpacity
                                        onPress={() => router.replace("/forgot-password")}
                                        className="items-center mt-5"
                                    >
                                        <Text className="text-[#174B91] text-[13px] font-bold">
                                            Request a new reset link
                                        </Text>
                                    </TouchableOpacity>
                                ) : null}
                            </>
                        )}
                    </View>

                    <View className="items-center mt-8">
                        <View className="flex-row items-center">
                            <ShieldCheck size={15} color="#8A9BB0" />

                            <Text className="text-[#8A9BB0] text-[10px] ml-2">
                                Secure password protection
                            </Text>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

export default ResetPasswordScreen;
