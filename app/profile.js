
import { useCallback, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    Image,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Pressable
} from "react-native";

import {
    useFocusEffect,
    useRouter,
} from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    Bell,
    Check,
    ChevronRight,
    Fingerprint,
    LockKeyhole,
    LogOut,
    Mail,
    MessageSquare,
    MonitorSmartphone,
    ShieldCheck,
    X
} from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import * as LocalAuthentication from "expo-local-authentication";

import api from "../app/Api/axios";

import { useProcessing } from "../context/ProcessingContext";

import Toast from "react-native-toast-message";

const C = {
    navy: "#002B52",
    blue: "#003767",
    background: "#F5F7FA",
    white: "#FFFFFF",
    text: "#253247",
    muted: "#8290A1",
    border: "#E0E6ED",
    green: "#43894F",
    red: "#C83B42",
    orange: "#A66A00",
};

// ======================================================
// INFORMATION ROW YES Biometric
// ======================================================

function InformationRow({
    label,
    value,
    last = false,
    valueColor,
}) {
    return (
        <View
            className="flex-row items-center justify-between py-[12px]"
            style={{
                borderBottomWidth: last ? 0 : 0.7,
                borderBottomColor: "#EDF0F4",
            }}
        >
            <Text
                className="text-[9px] flex-1 mr-3"
                style={{ color: C.muted }}
            >
                {label}
            </Text>

            <Text
                className="text-[9px] font-semibold text-right flex-1"
                style={{
                    color: valueColor || C.text,
                }}
            >
                {value || "Not provided"}
            </Text>
        </View>
    );
}

// ======================================================
// SECTION CARD
// ======================================================

function SectionCard({ title, children }) {
    return (
        <View
            className="mx-[22px] mb-[24px] bg-white rounded-[25px] px-[21px] pt-[22px] pb-[12px]"
            style={{
                borderWidth: 1,
                borderColor: "#E1E6EC",
                elevation: 3,
                shadowColor: "#000",
                shadowOpacity: 0.08,
                shadowRadius: 5,
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
            }}
        >
            <Text className="text-[12px] font-bold text-[#173650] mb-[15px]">
                {title}
            </Text>

            {children}
        </View>
    );
}

// ======================================================
// Log
// ======================================================

function SecuritySwitchRow({
    icon: Icon,
    title,
    subtitle,
    value,
    onValueChange,
    last = false,
    disabled = false,
}) {
    return (
        <View
            className="flex-row items-center py-[15px]"
            style={{
                borderBottomWidth: last ? 0 : 1,
                borderBottomColor: "#E8EDF2",
                opacity: disabled ? 0.55 : 1,
            }}
        >
            <View className="w-[39px] items-start justify-center">
                <Icon size={25} color="#003767" />
            </View>

            <View className="flex-1 ml-[8px] mr-[8px]">
                <Text className="text-[10px] font-semibold text-[#354052]">
                    {title}
                </Text>

                <Text
                    className="text-[10px] font-medium mt-[3px] text-[#8290A1]"
                    style={{ lineHeight: 18 }}
                >
                    {subtitle}
                </Text>
            </View>

  
<Pressable
    onPress={() => onValueChange(!value)}
    disabled={disabled}
    accessibilityRole="switch"
    accessibilityState={{ checked: !!value, disabled }}
    style={{
        width: 60,
        height: 28,
        borderRadius: 25,
        backgroundColor: value ? "#003767" : "#C9D1DB",
        borderWidth: value ? 0 : 2,
        borderColor: value ? "transparent" : "#596575",
        justifyContent: "center",
        paddingHorizontal: 4,
        opacity: disabled ? 0.6 : 1,
    }}
>
    <View
        style={{
            width: 20,
            height: 20,
            borderRadius: 18,
            backgroundColor: "#FFFFFF",
            alignSelf: value ? "flex-end" : "flex-start",
        }}
    />
</Pressable>

        </View>
    );
}

// ======================================================
// CLICKABLE SECURITY ROW
// ======================================================

function SecurityActionRow({
    icon: Icon,
    title,
    subtitle,
    onPress,
    last = false,
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.75}
            onPress={onPress}
            className="flex-row items-center py-[14px]"
            style={{
                borderBottomWidth: last ? 0 : 1,
                borderBottomColor: "#E8EDF2",
            }}
        >
            <View className="w-[39px] items-start justify-center">
                <Icon size={25} color="#003767" />
            </View>

            <View className="flex-1 ml-[8px]">
                <Text className="text-[10px] font-semibold text-[#354052]">
                    {title}
                </Text>

                <Text
                    className="text-[10px] font-medium mt-[3px] text-[#8290A1]"
                    style={{ lineHeight: 18 }}
                >
                    {subtitle}
                </Text>
            </View>

            <ChevronRight size={23} color="#91A0B0" />
        </TouchableOpacity>
    );
}

// ======================================================
// PROFILE SCREEN
// ======================================================

export default function ProfileScreen() {
    const router = useRouter();

    const {
        showProcessing,
        hideProcessing,
    } = useProcessing();

    // PROFILE
    const [profile, setProfile] = useState(null);

    const [refreshing, setRefreshing] = useState(false);

    // SECURITY SETTINGS
    const [security, setSecurity] = useState({
        biometric_enabled: false,
        sms_alerts: true,
        monthly_statements: true,
        promotions: true,
        has_mpin: false,
    });

    // LINKED DEVICES
    const [devices, setDevices] = useState([]);

    // MODALS
    const [showMpinModal, setShowMpinModal] = useState(false);
    const [showDevicesModal, setShowDevicesModal] = useState(false);

    // MPIN FORM
    const [mpin, setMpin] = useState({
        current_mpin: "",
        new_mpin: "",
        new_mpin_confirmation: "",
    });

    // LOADING
    const [savingMpin, setSavingMpin] = useState(false);
    const [savingSetting, setSavingSetting] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // ==================================================
    // FETCH PROFILE FROM LARAVEL
    // ==================================================

    const fetchProfile = useCallback(async (showOverlay = true) => {
        if (showOverlay) {
            showProcessing();
        }

        try {
            const response = await api.get("/api/profile");

            if (!response.data.success || !response.data.profile) {
                throw new Error(
                    response.data.message || "Unable to retrieve profile."
                );
            }

            setProfile(response.data.profile);
        } catch (error) {
            console.log(
                "PROFILE FETCH ERROR:",
                error.response?.data || error.message
            );

            Toast.show({
                type: "error",
                text1: "Profile unavailable",
                text2:
                    error.response?.data?.message ||
                    "Unable to load your profile.",
            });
        } finally {
            if (showOverlay) {
                hideProcessing();
            }

            setRefreshing(false);
        }
    }, [showProcessing, hideProcessing]);

    // ==================================================
    // FETCH SECURITY SETTINGS
    // ==================================================

    const fetchSecurity = useCallback(async () => {
        try {
            const response = await api.get("/api/profile/security");

            if (response.data.success && response.data.settings) {
                setSecurity(previous => ({
                    ...previous,
                    ...response.data.settings,
                }));
            }
        } catch (error) {
            console.log(
                "SECURITY SETTINGS ERROR:",
                error.response?.data || error.message
            );
        }
    }, []);

    // ==================================================
    // FETCH LINKED DEVICES
    // ==================================================

    const fetchDevices = useCallback(async () => {
        try {
            const response = await api.get(
                "/api/profile/security/devices"
            );

            if (response.data.success) {
                setDevices(response.data.devices || []);
            }
        } catch (error) {
            console.log(
                "DEVICE FETCH ERROR:",
                error.response?.data || error.message
            );
        }
    }, []);

    // ==================================================
    // REFRESH WHEN PROFILE TAB OPENS
    // ==================================================

    useFocusEffect(
        useCallback(() => {
            fetchProfile(true);
            fetchSecurity();
            fetchDevices();
        }, [
            fetchProfile,
            fetchSecurity,
            fetchDevices,
        ])
    );

    // ==================================================
    // UPDATE SECURITY PREFERENCES
    // ==================================================

    const updateSecuritySetting = async (key, value) => {
        if (savingSetting) return;

        // Verify biometric identity before enabling.
        if (key === "biometric_enabled" && value) {
            try {
                const hasHardware =
                    await LocalAuthentication.hasHardwareAsync();

                const isEnrolled =
                    await LocalAuthentication.isEnrolledAsync();

                if (!hasHardware || !isEnrolled) {
                    Alert.alert(
                        "Biometric unavailable",
                        "Your device does not have an enrolled fingerprint or Face ID. Set up biometrics in your device settings first."
                    );

                    return;
                }

                const result =
                    await LocalAuthentication.authenticateAsync({
                        promptMessage: "Verify your identity",
                        cancelLabel: "Cancel",
                        disableDeviceFallback: true,
                    });

                if (!result.success) {
                    return;
                }
            } catch (error) {
                Toast.show({
                    type: "error",
                    text1: "Biometric verification failed",
                    text2: "Please try again.",
                });

                return;
            }
        }

        setSavingSetting(true);

        try {
            const response = await api.put(
                "/api/profile/security/preferences",
                {
                    [key]: value,
                }
            );

            if (response.data.success) {
                setSecurity(previous => ({
                    ...previous,
                    [key]: value,
                }));

                Toast.show({
                    type: "success",
                    text1: "Settings updated",
                    text2: value ? "Enabled successfully." : "Disabled successfully.",
                });
            } else {
                throw new Error(
                    response.data.message || "Unable to update setting."
                );
            }
        } catch (error) {
            Toast.show({
                type: "error",
                text1: "Update failed",
                text2:
                    error.response?.data?.message ||
                    error.message ||
                    "Unable to save this setting.",
            });
        } finally {
            setSavingSetting(false);
        }
    };

    // ==================================================
    // CHANGE / CREATE MPIN
    // ==================================================

    const submitMpin = async () => {
        if (!/^\d{6}$/.test(mpin.new_mpin)) {
            Toast.show({
                type: "error",
                text1: "Invalid MPIN",
                text2: "Your new MPIN must contain exactly six digits.",
            });

            return;
        }

        if (mpin.new_mpin !== mpin.new_mpin_confirmation) {
            Toast.show({
                type: "error",
                text1: "MPIN mismatch",
                text2: "Your new MPIN and confirmation do not match.",
            });

            return;
        }

        if (
            security.has_mpin &&
            !/^\d{6}$/.test(mpin.current_mpin)
        ) {
            Toast.show({
                type: "error",
                text1: "Current MPIN required",
                text2: "Enter your existing six-digit MPIN.",
            });

            return;
        }

        setSavingMpin(true);

        try {
            const payload = {
                new_mpin: mpin.new_mpin,
                new_mpin_confirmation: mpin.new_mpin_confirmation,
            };

            if (security.has_mpin) {
                payload.current_mpin = mpin.current_mpin;
            }

            const response = await api.put(
                "/api/profile/security/mpin",
                payload
            );

            if (response.data.success) {
                setSecurity(previous => ({
                    ...previous,
                    has_mpin: true,
                }));

                setMpin({
                    current_mpin: "",
                    new_mpin: "",
                    new_mpin_confirmation: "",
                });

                setShowMpinModal(false);

                Toast.show({
                    type: "success",
                    text1: "MPIN updated",
                    text2: response.data.message || "Your MPIN was saved.",
                });
            } else {
                throw new Error(
                    response.data.message || "Unable to update your MPIN."
                );
            }
        } catch (error) {
            Toast.show({
                type: "error",
                text1: "MPIN update failed",
                text2:
                    error.response?.data?.message ||
                    error.response?.data?.errors?.current_mpin?.[0] ||
                    error.response?.data?.errors?.new_mpin?.[0] ||
                    error.message ||
                    "Unable to update your MPIN.",
            });
        } finally {
            setSavingMpin(false);
        }
    };

    // ==================================================
    // REMOVE LINKED DEVICE
    // ==================================================

    const removeDevice = (device) => {
        if (device.is_current) {
            Alert.alert(
                "Current device",
                "You cannot disconnect the device you are currently using."
            );

            return;
        }

        Alert.alert(
            "Remove linked device",
            `Are you sure you want to disconnect ${device.name || "this device"}?`,
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Disconnect",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const response = await api.delete(
                                `/api/profile/security/devices/${device.id}`
                            );

                            if (response.data.success) {
                                setDevices(previous =>
                                    previous.filter(
                                        item => item.id !== device.id
                                    )
                                );

                                Toast.show({
                                    type: "success",
                                    text1: "Device disconnected",
                                    text2: response.data.message || "Device removed successfully.",
                                });
                            }
                        } catch (error) {
                            Toast.show({
                                type: "error",
                                text1: "Unable to disconnect device",
                                text2:
                                    error.response?.data?.message ||
                                    "Please try again.",
                            });
                        }
                    },
                },
            ]
        );
    };

    // ==================================================
    // LOGOUT
    // ==================================================

   const handleLogout = () => {
    console.log("LOGOUT BUTTON CLICKED");

    if (loggingOut) return;

    // Expo Web
    if (Platform.OS === "web") {
        const confirmed = window.confirm(
            "Are you sure you want to log out from YES BANK?"
        );

        if (confirmed) {
            performLogout();
        }

        return;
    }

    // Android and iOS
    Alert.alert(
        "Log Out",
        "Are you sure you want to log out from YES BANK?",
        [
            {
                text: "Cancel",
                style: "cancel",
            },
            {
                text: "Log Out",
                style: "destructive",
                onPress: performLogout,
            },
        ],
        { cancelable: true }
    );
};


    const performLogout = async () => {
         

        setLoggingOut(true);

        try {
            // Revoke the current Laravel Sanctum token.
            await api.post("/api/logout");
        } catch (error) {
            console.log(
                "LOGOUT ERROR:",
                error.response?.data || error.message
            );
        } finally {
            try {
                await AsyncStorage.multiRemove([
                    "token",
                    "user",
                ]);
            } catch (error) {
                console.log("STORAGE CLEAR ERROR:", error);
            }

            setLoggingOut(false);

            router.replace("/");
        }
    };

    // ==================================================
    // PULL TO REFRESH
    // ==================================================

    const onRefresh = async () => {
        setRefreshing(true);

        await Promise.all([
            fetchProfile(false),
            fetchSecurity(),
            fetchDevices(),
        ]);

        setRefreshing(false);
    };

    // ==================================================
    // PROFILE VALUES
    // ==================================================

    const fullName = profile?.full_name ||
        profile?.name ||
        "User";

    const initials = fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();

    const kycStatus = String(
        profile?.kyc_status || "pending"
    ).toLowerCase();

    const isVerified = [
        "verified",
        "approved",
        "full_kyc",
    ].includes(kycStatus);

    const formattedKyc = isVerified
        ? "Verified (Full KYC)"
        : kycStatus === "rejected"
            ? "Rejected"
            : "Pending Verification";

    const kycColor = isVerified
        ? C.green
        : kycStatus === "rejected"
            ? C.red
            : C.orange;

    // ==================================================
    // SCREEN
    // ==================================================

    return (
        <SafeAreaView
            className="flex-1"
            style={{ backgroundColor: C.background }}
            edges={["top", "left", "right"]}
        >
            <StatusBar
                backgroundColor="#FFFFFF"
                barStyle="dark-content"
            />

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[C.blue]}
                        tintColor={C.blue}
                    />
                }
            >
                {/* ================================= */}
                {/* PROFILE HEADER YES */}
                {/* ================================= */}

                <View
                    className="bg-white px-[27px] pt-[17px] pb-[22px]"
                    style={{
                        borderBottomWidth: 1,
                        borderBottomColor: "#E1E5EA",
                    }}
                >
                    <View className="flex-row items-center justify-between">
                        <Image
                                    source={require("../assets/images/logo.png")}
                                    style={{
                                        width: 60,
                                        height: 60
                                    }}
                                />

                        <View
                            className="rounded-full px-[14px] py-[9px]"
                            style={{
                                backgroundColor: isVerified
                                    ? "#E8F5E9"
                                    : "#FFF4E5",
                            }}
                        >
                            <Text
                                className="text-[10px] font-bold"
                                style={{ color: kycColor }}
                            >
                                {isVerified
                                    ? "KYC VERIFIED"
                                    : "KYC PENDING"}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-center mt-[25px]">
                        <View
                            className="w-[85px] h-[85px] rounded-full items-center justify-center"
                            style={{ backgroundColor: C.blue }}
                        >
                            <Text className="text-white text-[25px] font-bold">
                                {initials || "U"}
                            </Text>
                        </View>

                        <View className="flex-1 ml-[22px]">
                            <Text
                                className="text-[18px] font-bold"
                                numberOfLines={1}
                                style={{ color: C.navy }}
                            >
                                {fullName.toUpperCase()}
                            </Text>

                            <Text
                                className="text-[10px] mt-[3px]"
                                style={{ color: C.muted }}
                            >
                                Customer ID: {profile?.customer_id || "Not assigned"}
                            </Text>

                            <Text
                                className="text-[10px] font-semibold mt-[5px]"
                                numberOfLines={1}
                                style={{ color: "#315C8E" }}
                            >
                                {profile?.email || "No email registered"}
                            </Text>
                        </View>
                    </View>
                </View>

                {!profile ? (
                    <View className="py-[60px] items-center">
                        <ActivityIndicator
                            size="large"
                            color={C.blue}
                        />
                        <Text className="text-[#8290A1] mt-3">
                            Loading your profile...
                        </Text>
                    </View>
                ) : (
                    <View className="pt-[32px]">

                        {/* ================================= */}
                        {/* PERSONAL INFORMATION */}
                        {/* ================================= */}

                        <SectionCard title="Personal Information">
                            <InformationRow
                                label="Full Name"
                                value={fullName.toUpperCase()}
                            />

                            <InformationRow
                                label="Date of Birth"
                                value={profile.date_of_birth}
                            />

                            <InformationRow
                                label="Customer ID"
                                value={profile.customer_id}
                            />

                            <InformationRow
                                label="Registered Mobile"
                                value={profile.registered_mobile || profile.mobile}
                            />

                            <InformationRow
                                label="Email Address"
                                value={profile.email}
                            />

                            <InformationRow
                                label="PAN Number"
                                value={profile.pan_number}
                            />

                            <InformationRow
                                label="KYC Status"
                                value={formattedKyc}
                                valueColor={kycColor}
                            />

                            <InformationRow
                                label="Home Branch"
                                value={"Bandra Kurla Complex, Mumbai"}
                                last
                            />
                        </SectionCard>

                        {/* ================================= */}
                        {/* ACCOUNT INFORMATION */}
                        {/* ================================= */}

                        <SectionCard title="Account Information">
                            <InformationRow
                                label="Account Number"
                                value={profile.account_number}
                            />

                            <InformationRow
                                label="Account Type"
                                value={profile.account_type}
                            />

                            <InformationRow
                                label="IFSC Code"
                                value={profile.ifsc_code}
                            />

                            <InformationRow
                                label="Account Status"
                                value={profile.account_status}
                                valueColor={
                                    String(profile.account_status || "").toLowerCase() === "active"
                                        ? C.green
                                        : C.orange
                                }
                            />

                            <InformationRow
                                label="Customer ID"
                                value={profile.customer_id}
                                last
                            />
                        </SectionCard>

                        {/* ================================= */}
                        {/* SECURITY from & ACCESS */}
                        {/* ================================= */}

                        <SectionCard title="Security & Access">
                            <SecuritySwitchRow
                                icon={Fingerprint}
                                title="Biometric Login"
                                subtitle="Log in instantly using Fingerprint / Face ID"
                                value={security.biometric_enabled}
                                onValueChange={value =>
                                    updateSecuritySetting("biometric_enabled", value)
                                }
                                disabled={savingSetting}
                            />

                            <SecurityActionRow
                                icon={LockKeyhole}
                                title="Change 6-Digit MPIN"
                                subtitle={
                                    security.has_mpin
                                        ? "Update your fast transaction & login PIN"
                                        : "Create your fast transaction PIN"
                                }
                                onPress={() => setShowMpinModal(true)}
                            />

                            <SecurityActionRow
                                icon={MonitorSmartphone}
                                title="Manage Linked Devices"
                                subtitle={
                                    devices.length > 0
                                        ? `${devices.length} linked device(s)`
                                        : "View and manage your connected devices"
                                }
                                onPress={() => {
                                    fetchDevices();
                                    setShowDevicesModal(true);
                                }}
                                last
                            />
                        </SectionCard>

                        {/* ================================= */}
                        {/* ALERTS & NOTIFICATIONS */}
                        {/* ================================= */}

                        <SectionCard title="Alerts & Notifications">
                            <SecuritySwitchRow
                                icon={MessageSquare}
                                title="SMS Transaction Alerts"
                                subtitle="Instant SMS for debit & credit alerts"
                                value={security.sms_alerts}
                                onValueChange={value =>
                                    updateSecuritySetting("sms_alerts", value)
                                }
                                disabled={savingSetting}
                            />

                            <SecuritySwitchRow
                                icon={Mail}
                                title="Monthly E-Statements"
                                subtitle="Receive monthly PDF statement via email"
                                value={security.monthly_statements}
                                onValueChange={value =>
                                    updateSecuritySetting("monthly_statements", value)
                                }
                                disabled={savingSetting}
                            />

                            <SecuritySwitchRow
                                icon={Bell}
                                title="Promotions & Offers"
                                subtitle="Special pre-approved loans and card discounts"
                                value={security.promotions}
                                onValueChange={value =>
                                    updateSecuritySetting("promotions", value)
                                }
                                disabled={savingSetting}
                                last
                            />
                        </SectionCard>

                        {/* ================================= */}
                        {/* SECURITY NOTICE */}
                        {/* ================================= */}

                        <View
                            className="mx-[22px] mb-[25px] p-[18px] rounded-[19px] flex-row items-center"
                            style={{ backgroundColor: "#EAF0F8" }}
                        >
                            <ShieldCheck
                                size={27}
                                color={C.blue}
                            />

                            <View className="flex-1 ml-[13px]">
                                <Text
                                    className="text-[10px] font-bold"
                                    style={{ color: C.blue }}
                                >
                                    Keep Your Account Secure
                                </Text>

                                <Text
                                    className="text-[10px] mt-[4px]"
                                    style={{
                                        color: C.muted,
                                        lineHeight: 18,
                                    }}
                                >
                                    Never share your password, MPIN or OTP with anyone.
                                </Text>
                            </View>
                        </View>

                        {/* ================================= */}
                        {/* APP SETTINGS Home */}
                        {/* ================================= */}

                        <SectionCard title="App Settings">
                            <InformationRow
                                label="Application Language"
                                value="English (India)"
                            />

                            <InformationRow
                                label="App Version"
                                value="v2.5.0 (Build 2026.10)"
                            />

                            <InformationRow
                                label="Security Protocol"
                                value="256-bit SSL Encrypted"
                                last
                            />
                        </SectionCard>

                        {/* ================================= */}
                        {/* LOG OUT BUTTON */}
                        {/* ================================= */}

                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={handleLogout}
                            disabled={loggingOut}
                            className="mx-[22px] mb-[35px] rounded-[19px] flex-row items-center justify-center"
                            style={{
                                backgroundColor: "#FDEBED",
                                minHeight: 60,
                                opacity: loggingOut ? 0.7 : 1,
                            }}
                        >
                            {loggingOut ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#B4232D"
                                />
                            ) : (
                                <>
                                    <LogOut
                                        size={27}
                                        color="#B4232D"
                                        strokeWidth={2.5}
                                    />

                                    <Text
                                        className="text-[12px] font-bold ml-[14px]"
                                        style={{ color: "#B4232D" }}
                                    >
                                        Log Out from YES BANK
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>

            {/* ========================================= */}
            {/* CHANGE / CREATE MPIN MODAL */}
            {/* ========================================= */}

            <Modal
                visible={showMpinModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowMpinModal(false)}
            >
                <KeyboardAvoidingView
                    className="flex-1 justify-center px-[22px]"
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    style={{
                        backgroundColor: "rgba(0,0,0,0.55)",
                    }}
                >
                    <View className="bg-white rounded-[25px] p-[24px]">
                        <View className="flex-row items-center justify-between mb-[22px]">
                            <Text className="text-[20px] font-bold text-[#002B52]">
                                {security.has_mpin
                                    ? "Change 6-Digit MPIN"
                                    : "Create 6-Digit MPIN"}
                            </Text>

                            <TouchableOpacity
                                onPress={() => setShowMpinModal(false)}
                            >
                                <X size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        {security.has_mpin && (
                            <TextInput
                                placeholder="Current 6-digit MPIN"
                                placeholderTextColor="#94A3B8"
                                value={mpin.current_mpin}
                                onChangeText={value =>
                                    setMpin(previous => ({
                                        ...previous,
                                        current_mpin: value.slice(0, 6),
                                    }))
                                }
                                keyboardType="number-pad"
                                secureTextEntry
                                maxLength={6}
                                className="border border-[#DCE3ED] rounded-[15px] px-[17px] py-[17px] mb-[15px] text-[#253247]"
                            />
                        )}

                        <TextInput
                            placeholder="New 6-digit MPIN"
                            placeholderTextColor="#94A3B8"
                            value={mpin.new_mpin}
                            onChangeText={value =>
                                setMpin(previous => ({
                                    ...previous,
                                    new_mpin: value.slice(0, 6),
                                }))
                            }
                            keyboardType="number-pad"
                            secureTextEntry
                            maxLength={6}
                            className="border border-[#DCE3ED] rounded-[15px] px-[17px] py-[17px] mb-[15px] text-[#253247]"
                        />

                        <TextInput
                            placeholder="Confirm new 6-digit MPIN"
                            placeholderTextColor="#94A3B8"
                            value={mpin.new_mpin_confirmation}
                            onChangeText={value =>
                                setMpin(previous => ({
                                    ...previous,
                                    new_mpin_confirmation: value.slice(0, 6),
                                }))
                            }
                            keyboardType="default"
                            secureTextEntry
                            maxLength={6}
                            className="border border-[#DCE3ED] rounded-[15px] px-[17px] py-[17px] mb-[22px] text-[#253247]"
                        />

                        <TouchableOpacity
                            onPress={submitMpin}
                            disabled={savingMpin}
                            className="rounded-[16px] py-[19px] items-center justify-center"
                            style={{
                                backgroundColor: C.blue,
                                opacity: savingMpin ? 0.7 : 1,
                            }}
                        >
                            {savingMpin ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text className="text-white font-bold text-[16px]">
                                    {security.has_mpin
                                        ? "Update MPIN"
                                        : "Create MPIN"}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* ========================================= */}
            {/* LINKED DEVICES Log Customer*/}
            {/* ========================================= */}

            <Modal
                visible={showDevicesModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowDevicesModal(false)}
            >
                <View
                    className="flex-1 justify-end"
                    style={{
                        backgroundColor: "rgba(0,0,0,0.5)",
                    }}
                >
                    <View
                        className="bg-white rounded-t-[28px] px-[22px] pt-[25px] pb-[35px]"
                        style={{ maxHeight: "75%" }}
                    >
                        <View className="flex-row items-center justify-between mb-[22px]">
                            <View>
                                <Text className="text-[20px] font-bold text-[#002B52]">
                                    Linked Devices
                                </Text>

                                <Text className="text-[10px] text-[#8290A1] mt-1">
                                    Manage devices connected to your account.
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => setShowDevicesModal(false)}
                            >
                                <X size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {devices.length === 0 ? (
                                <View className="items-center py-[35px]">
                                    <MonitorSmartphone
                                        size={42}
                                        color="#8290A1"
                                    />

                                    <Text className="text-[#354052] font-semibold mt-3">
                                        No linked devices found
                                    </Text>
                                </View>
                            ) : (
                                devices.map(device => (
                                    <View
                                        key={String(device.id)}
                                        className="flex-row items-center py-[17px] border-b border-[#E8EDF2]"
                                    >
                                        <View className="w-[45px] h-[45px] rounded-full bg-[#EAF0F8] items-center justify-center">
                                            <MonitorSmartphone
                                                size={23}
                                                color={C.blue}
                                            />
                                        </View>

                                        <View className="flex-1 ml-3">
                                            <Text className="text-[14px] font-bold text-[#253247]">
                                                {device.name || "Unknown device"}
                                            </Text>

                                            <Text className="text-[10px] text-[#8290A1] mt-1">
                                                {device.is_current
                                                    ? "This device • Current session"
                                                    : device.last_active || "Linked device"}
                                            </Text>
                                        </View>

                                        {device.is_current ? (
                                            <View className="bg-[#E8F5E9] px-3 py-2 rounded-full">
                                                <Text className="text-[10px] font-bold text-[#43894F]">
                                                    CURRENT
                                                </Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                onPress={() => removeDevice(device)}
                                                className="px-3 py-2 rounded-xl bg-[#FDEBED]"
                                            >
                                                <Text className="text-[11px] font-bold text-[#B4232D]">
                                                    Remove
                                                </Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                ))
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
