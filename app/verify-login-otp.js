
import React, {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    Keyboard,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    SafeAreaView,
    ScrollView,
} from "react-native";

import {
    useLocalSearchParams,
    useRouter,
} from "expo-router";

import {
    ArrowLeft,
    Lock,
    Mail,
    RefreshCw,
    ShieldCheck,
} from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

import api from "../app/Api/axios";
import { useProcessing } from "../context/ProcessingContext";

const C = {
    navy: "#002B52",
    blue: "#003767",
    background: "#F5F7FA",
    white: "#FFFFFF",
    muted: "#737D89",
    border: "#DCE3ED",
    red: "#C83B42",
};

const RESEND_DELAY = 5 * 60;

export default function VerifyLoginOtpScreen() {
    const router = useRouter();

    const { username, email } = useLocalSearchParams();

    const { showProcessing, hideProcessing } = useProcessing();

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);

    const [countdown, setCountdown] = useState(RESEND_DELAY);
    const [canResend, setCanResend] = useState(false);

    const [resendAt, setResendAt] = useState(
        Date.now() + RESEND_DELAY * 1000
    );

    const [error, setError] = useState("");

    // --------------------------------------------------
    // COUNTDOWN /home
    // --------------------------------------------------

    useEffect(() => {
        const updateCountdown = () => {
            const remaining = Math.max(
                0,
                Math.ceil((resendAt - Date.now()) / 1000)
            );

            setCountdown(remaining);
            setCanResend(remaining === 0);
        };

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);
    }, [resendAt]);

    // --------------------------------------------------
    // FORMAT COUNTDOWN
    // --------------------------------------------------

    const formatCountdown = useCallback(() => {
        const minutes = Math.floor(countdown / 60);
        const seconds = countdown % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            seconds
        ).padStart(2, "0")}`;
    }, [countdown]);

    // --------------------------------------------------
    // START COUNTDOWN
    // --------------------------------------------------

    const startResendCountdown = useCallback((seconds = RESEND_DELAY) => {
        const safeSeconds = Math.max(
            1,
            Math.ceil(Number(seconds) || RESEND_DELAY)
        );

        setResendAt(Date.now() + safeSeconds * 1000);
        setCountdown(safeSeconds);
        setCanResend(false);
    }, []);

    // --------------------------------------------------
    // VERIFY OTP
    // --------------------------------------------------

    const handleVerifyOtp = async () => {
        Keyboard.dismiss();

        if (loading) return;

        if (!username) {
            setError("Your login session has expired. Please log in again.");
            return;
        }

        if (!otp || otp.length !== 6) {
            setError("Enter your complete 6-digit verification code.");
            return;
        }

        setLoading(true);
        setError("");

        showProcessing();

        try {
            const response = await api.post(
                "/api/verify-login-otp",
                {
                    username,
                    otp,
                }
            );

            const data = response.data;

            if (!data.success || !data.token) {
                setError(
                    data.message || "Verification failed."
                );
                return;
            }

            // SAVE AUTHENTICATION TOKEN
            await AsyncStorage.setItem(
                "token",
                data.token
            );

            // SAVE AUTHENTICATED USER
            if (data.user) {
                await AsyncStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );
            }

            Toast.show({
                type: "success",
                text1: "Verification successful",
                text2: "Welcome back!",
                visibilityTime: 2000,
            });

            router.replace("/(tabs)/home");

        } catch (err) {
            console.log(
                "OTP VERIFICATION ERROR:",
                err.response?.data || err.message
            );

            const message =
                err.response?.data?.message ||
                "Unable to verify your code.";

            setError(message);

            Toast.show({
                type: "error",
                text1: "OTP verification failed",
                text2: message,
            });

        } finally {
            hideProcessing();
            setLoading(false);
        }
    };

    // --------------------------------------------------
    // RESEND OTP
    // --------------------------------------------------

    const handleResendOtp = async () => {
        if (!canResend || loading) return;

        if (!username) {
            setError("Your login session has expired. Please log in again.");
            return;
        }

        Keyboard.dismiss();

        setLoading(true);
        setError("");

        showProcessing();

        try {
            const response = await api.post(
                "/api/resend-login-otp",
                {
                    username,
                }
            );

            const data = response.data;

            if (!data.success) {
                throw new Error(
                    data.message || "Unable to resend OTP."
                );
            }

            // CLEAR OLD OTP
            setOtp("");

            // START A NEW FIVE-MINUTE COUNTDOWN
            startResendCountdown(RESEND_DELAY);

            Toast.show({
                type: "success",
                text1: "New code sent",
                text2: "Check your email for the new OTP.",
                visibilityTime: 3000,
            });

        } catch (err) {
            console.log(
                "RESEND OTP ERROR:",
                err.response?.data || err.message
            );

            const message =
                err.response?.data?.message ||
                err.message ||
                "Unable to resend OTP.";

            // Respect backend retry_after if provided.
            const retryAfter = Number(
                err.response?.data?.retry_after
            );

            if (
                Number.isFinite(retryAfter) &&
                retryAfter > 0
            ) {
                startResendCountdown(retryAfter);
            }

            Toast.show({
                type: "error",
                text1: "Resend failed",
                text2: message,
                visibilityTime: 3500,
            });

        } finally {
            hideProcessing();
            setLoading(false);
        }
    };

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <SafeAreaView
            className="flex-1"
            style={{ backgroundColor: C.background }}
        >
            <StatusBar
                backgroundColor={C.navy}
                barStyle="light-content"
            />

            {/* HEADER */}

            <View
                className="px-[25px] pt-[25px] pb-[35px]"
                style={{ backgroundColor: C.navy }}
            >
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="w-[46px] h-[46px] rounded-full items-center justify-center"
                    style={{
                        backgroundColor: "rgba(255,255,255,0.12)",
                    }}
                >
                    <ArrowLeft size={23} color="#FFFFFF" />
                </TouchableOpacity>

                <Text className="text-white text-[27px] font-bold mt-[30px]">
                    Verify Your Identity
                </Text>

                <Text className="text-[#DCE8F4] text-[14px] mt-[7px]">
                    One more step to securely access your account.
                </Text>
            </View>

            {/* SCROLLABLE CONTENT */}

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingHorizontal: 25,
                    paddingTop: 35,
                    paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
            >
                <View
                    className="bg-white rounded-[28px] px-[25px] py-[32px]"
                    style={{
                        elevation: 7,
                        shadowColor: "#000",
                        shadowOpacity: 0.08,
                        shadowRadius: 12,
                        shadowOffset: {
                            width: 0,
                            height: 5,
                        },
                    }}
                >
                    {/* SECURITY ICON */}

                    <View
                        className="w-[85px] h-[85px] rounded-full items-center justify-center self-center"
                        style={{ backgroundColor: "#EAF0F8" }}
                    >
                        <ShieldCheck size={43} color={C.blue} />
                    </View>

                    <Text
                        className="text-center text-[24px] font-bold mt-[25px]"
                        style={{ color: C.blue }}
                    >
                        Enter OTP Code
                    </Text>

                    <Text
                        className="text-center text-[14px] mt-[10px]"
                        style={{
                            color: C.muted,
                            lineHeight: 23,
                        }}
                    >
                        We have sent a 6-digit verification code to your
                        registered email address.
                    </Text>

                    {/* EMAIL */}

                    <View
                        className="flex-row items-center justify-center mt-[22px] px-[15px] py-[14px] rounded-[14px]"
                        style={{ backgroundColor: "#F1F5F9" }}
                    >
                        <Mail size={19} color={C.blue} />

                        <Text
                            className="ml-[10px] text-[14px] font-semibold"
                            style={{ color: C.blue }}
                        >
                            {email || "Your registered email"}
                        </Text>
                    </View>

                    {/* OTP INPUT */}

                    <Text
                        className="text-[14px] font-semibold mt-[30px] mb-[12px]"
                        style={{ color: C.blue }}
                    >
                        Verification Code
                    </Text>

                    <TextInput
                        value={otp}
                        onChangeText={(value) => {
                            setOtp(
                                value.replace(/\D/g, "").slice(0, 6)
                            );

                            setError("");
                        }}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholder="000000"
                        placeholderTextColor="#A3AFBC"
                        textContentType="oneTimeCode"
                        autoComplete="one-time-code"
                        autoFocus
                        selectTextOnFocus
                        style={{
                            height: 75,
                            borderWidth: 1.5,
                            borderColor: error ? C.red : C.border,
                            borderRadius: 17,
                            backgroundColor: "#FFFFFF",
                            textAlign: "center",
                            fontSize: 29,
                            fontWeight: "bold",
                            letterSpacing: 13,
                            color: C.blue,
                        }}
                    />

                    {!!error && (
                        <Text className="text-red-600 text-[12px] mt-[10px]">
                            {error}
                        </Text>
                    )}

                    {/* OTP EXPIRY INFORMATION */}

                    <View className="flex-row items-center justify-center mt-[25px]">
                        <Lock size={16} color={C.muted} />

                        <Text
                            className="ml-[8px] text-[13px]"
                            style={{ color: C.muted }}
                        >
                            Code expires after 5 minutes
                        </Text>
                    </View>

                    {/* VERIFY BUTTON */}

                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleVerifyOtp}
                        disabled={loading}
                        className="flex-row items-center justify-center rounded-[18px] py-[21px] mt-[30px]"
                        style={{
                            backgroundColor: C.blue,
                            opacity: loading ? 0.7 : 1,
                        }}
                    >
                        <ShieldCheck size={22} color="#FFFFFF" />

                        <Text className="text-white text-[17px] font-bold ml-[10px]">
                            Verify & Continue
                        </Text>
                    </TouchableOpacity>

                    {/* RESEND OTP */}

                    <View className="items-center mt-[27px]">
                        <Text
                            className="text-[13px]"
                            style={{ color: C.muted }}
                        >
                            Didn't receive your code?
                        </Text>

                        {canResend ? (
                            <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={handleResendOtp}
                                disabled={loading}
                                className="flex-row items-center mt-[12px]"
                                style={{
                                    opacity: loading ? 0.5 : 1,
                                }}
                            >
                                <RefreshCw
                                    size={17}
                                    color={C.blue}
                                />

                                <Text
                                    className="ml-[8px] text-[14px] font-bold"
                                    style={{ color: C.blue }}
                                >
                                    Resend OTP
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <View className="flex-row items-center mt-[12px]">
                                <Lock size={16} color="#A3AFBC" />

                                <Text
                                    className="ml-[8px] text-[14px] font-semibold"
                                    style={{ color: "#A3AFBC" }}
                                >
                                    Resend code in {formatCountdown()}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* SECURITY NOTE */}

                <View className="flex-row items-center justify-center mt-[28px] px-[10px]">
                    <ShieldCheck size={19} color={C.blue} />

                    <Text
                        className="ml-[9px] text-[12px]"
                        style={{ color: C.muted }}
                    >
                        Never share your verification code with anyone.
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
