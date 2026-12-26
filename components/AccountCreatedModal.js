
import React from "react";

import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StatusBar,
    ScrollView,
} from "react-native";

import {
    Check,
    BadgeCheck,
    LogIn,
} from "lucide-react-native";

const C = {
    navy: "#002B52",
    blue: "#003767",
    green: "#27813B",
    greenLight: "#E8F5E9",
    background: "#F5F7FA",
    text: "#253247",
    muted: "#647894",
    border: "#DFE7F1",
    white: "#FFFFFF",
};

function AccountDetailRow({ label, value, highlight }) {
    return (
        <View className="flex-row items-center justify-between py-[17px] border-b border-[#DFE7F1]">
            <Text
                className="text-[14px] font-semibold"
                style={{ color: C.muted }}
            >
                {label}
            </Text>

            <Text
                className="text-[15px] font-semibold text-right flex-1 ml-3"
                style={{
                    color: highlight ? C.blue : C.text,
                    fontWeight: highlight ? "900" : "600",
                }}
            >
                {value || "—"}
            </Text>
        </View>
    );
}

export default function AccountCreatedModal({
    visible,
    account,
    onProceed,
}) {
    if (!account) return null;

    const status = String(
        account.account_status || "active"
    ).toLowerCase();

    const isActive = status === "active";

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => {}}
        >
            <StatusBar
                backgroundColor="#000000"
                barStyle="light-content"
            />

            <View
                className="flex-1 justify-center items-center px-[20px]"
                style={{
                    backgroundColor: "rgba(0,0,0,0.62)",
                }}
            >
                <View
                    className="w-full overflow-hidden rounded-[32px]"
                    style={{
                        maxWidth: 460,
                        maxHeight: "94%",
                        backgroundColor: C.white,
                        elevation: 20,
                    }}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        {/* SUCCESS HEADER */}

                        <View
                            className="items-center justify-center px-[20px] pt-[38px] pb-[34px]"
                            style={{
                                backgroundColor: C.navy,
                            }}
                        >
                            <View
                                className="w-[114px] h-[114px] rounded-full items-center justify-center"
                                style={{
                                    backgroundColor: "#385A78",
                                }}
                            >
                                <View
                                    className="w-[82px] h-[82px] rounded-full items-center justify-center"
                                    style={{
                                        backgroundColor: C.green,
                                    }}
                                >
                                    <Check
                                        size={52}
                                        color="#FFFFFF"
                                        strokeWidth={3}
                                    />
                                </View>
                            </View>

                            <Text className="text-white text-center text-[24px] font-bold mt-[24px]">
                                Account Created Successfully!
                            </Text>

                            <Text className="text-[#DCE8F4] text-center text-[15px] mt-[7px]">
                                Welcome to Al-Islami
                            </Text>
                        </View>

                        {/* ACCOUNT DETAILS */}

                        <View className="px-[25px] pt-[30px] pb-[20px]">

                            {/* STATUS */}

                            <View
                                className="self-center flex-row items-center justify-center rounded-full px-[18px] py-[12px] mb-[24px]"
                                style={{
                                    backgroundColor: isActive
                                        ? C.greenLight
                                        : "#FFF4E5",
                                }}
                            >
                                <BadgeCheck
                                    size={21}
                                    color={isActive ? C.green : "#A66A00"}
                                    fill={isActive ? C.green : "transparent"}
                                />

                                <Text
                                    className="text-[13px] font-bold ml-[9px]"
                                    style={{
                                        color: isActive
                                            ? C.green
                                            : "#A66A00",
                                    }}
                                >
                                    {isActive
                                        ? "Account Active"
                                        : `Account ${status}`}
                                </Text>
                            </View>

                            {/* DETAILS CARD */}

                            <View
                                className="rounded-[24px] px-[22px] py-[8px]"
                                style={{
                                    backgroundColor: "#F8FAFC",
                                    borderWidth: 2,
                                    borderColor: C.border,
                                }}
                            >
                                <AccountDetailRow
                                    label="Account Holder"
                                    value={account.account_holder}
                                />

                                <AccountDetailRow
                                    label="Customer ID"
                                    value={account.customer_id}
                                    highlight
                                />

                                <AccountDetailRow
                                    label="Account Number"
                                    value={account.account_number}
                                />

                                <AccountDetailRow
                                    label="Account Type"
                                    value={account.account_type}
                                />

                                <View className="flex-row items-center justify-between py-[17px]">
                                    <Text
                                        className="text-[14px] font-semibold"
                                        style={{ color: C.muted }}
                                    >
                                        IFSC Code
                                    </Text>

                                    <Text
                                        className="text-[15px] font-semibold text-right flex-1 ml-3"
                                        style={{ color: C.text }}
                                    >
                                        {account.ifsc_code || "—"}
                                    </Text>
                                </View>
                            </View>

                            {/* INFORMATION */}

                            <Text
                                className="text-center text-[14px] mt-[18px] mb-[26px]"
                                style={{
                                    color: C.muted,
                                    lineHeight: 22,
                                }}
                            >
                                Your Customer ID has been generated for secure
                                access to your Al-Islami account.
                            </Text>

                            {/* PROCEED BUTTON */}

                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={onProceed}
                                className="flex-row items-center justify-center rounded-[19px] py-[22px]"
                                style={{
                                    backgroundColor: C.blue,
                                }}
                            >
                                <LogIn
                                    size={24}
                                    color="#FFFFFF"
                                />

                                <Text className="text-white text-[17px] font-bold ml-[12px]">
                                    Proceed to Login
                                </Text>
                            </TouchableOpacity>

                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}
