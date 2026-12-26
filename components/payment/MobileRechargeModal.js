import React, { useState, useEffect } from "react";

import {
    View,
    Text,
    Modal,
    TextInput,
    TouchableOpacity,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ActivityIndicator,
} from "react-native";

import {
    Smartphone,
    X,
    Circle,
    CircleDot,
    Check,
} from "lucide-react-native";

import api from "../../app/Api/axios";


// =============================================
// NIGERIAN MOBILE NETWORKS
// =============================================

const OPERATORS = [
    {
        id: "Jio",
        name: "Jio Prepaid",
    },
    {
        id: "airtel",
        name: "Airtel",
    },
    {
        id: "vi",
        name: "Vi (Vodafone)",
    } 
];


// =============================================
// RECHARGE PLANS - NGN
// =============================================

const RECHARGE_PLANS = {
    mtn: [
        {
            id: "sms",
            amount: 299,
            validity: "28 Days",
            description: "1.5GB/day . Unlimited Cals + 100 SMS/day",
        },
        {
            id: "disney",
            amount: 666,
            validity: "84 Days",
            description: "1.5GB/day . Unlimited Cals + Disney + Hotstar",
        },
        {
            id: "ott",
            amount: 899,
            validity: "84 Days",
            description: "2.0GB/day . Unlimited 5G + All OTT Apps",
        },
        {
            id: "prime",
            amount: 2999,
            validity: "365 Days",
            description: "2.5GB/day . Annual Plan + Prime Video Mobile",
        },
    ],

    airtel: [
        {
            id: "airtel100",
            amount: 100,
            validity: "Airtime",
            description: "Airtel Nigeria airtime recharge",
        },
        {
            id: "airtel200",
            amount: 200,
            validity: "Airtime",
            description: "Airtel Nigeria airtime recharge",
        },
        {
            id: "airtel500",
            amount: 500,
            validity: "Airtime",
            description: "Airtel Nigeria airtime recharge",
        },
        {
            id: "airtel1000",
            amount: 1000,
            validity: "Airtime",
            description: "Airtel Nigeria airtime recharge",
        },
    ],

    glo: [
        {
            id: "glo100",
            amount: 100,
            validity: "Airtime",
            description: "Glo Nigeria airtime recharge",
        },
        {
            id: "glo200",
            amount: 200,
            validity: "Airtime",
            description: "Glo Nigeria airtime recharge",
        },
        {
            id: "glo500",
            amount: 500,
            validity: "Airtime",
            description: "Glo Nigeria airtime recharge",
        },
        {
            id: "glo1000",
            amount: 1000,
            validity: "Airtime",
            description: "Glo Nigeria airtime recharge",
        },
    ],

    "9mobile": [
        {
            id: "9mobile100",
            amount: 100,
            validity: "Airtime",
            description: "9mobile airtime recharge",
        },
        {
            id: "9mobile200",
            amount: 200,
            validity: "Airtime",
            description: "9mobile airtime recharge",
        },
        {
            id: "9mobile500",
            amount: 500,
            validity: "Airtime",
            description: "9mobile airtime recharge",
        },
        {
            id: "9mobile1000",
            amount: 1000,
            validity: "Airtime",
            description: "9mobile airtime recharge",
        },
    ],
};


// =============================================
// FORMAT NAIRA
// =============================================

const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-NG");
};


// =============================================
// FORMAT PHONE NUMBER
// =============================================

const formatPhone = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);

    if (digits.length <= 4) {
        return digits;
    }

    if (digits.length <= 7) {
        return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    }

    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
};


// =============================================
// FORMAT RECEIPT DATE
// =============================================

const formatDate = (date) => {
    if (!date) return "Today, Just now";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Today, Just now";
    }

    const today = new Date();

    if (parsed.toDateString() === today.toDateString()) {
        return "Today, " + parsed.toLocaleTimeString("en-NG", {
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    return parsed.toLocaleString("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};


// =============================================
// MASK ACCOUNT NUMBER
// =============================================

const maskAccount = (number) => {
    if (!number) return "••••";

    const digits = String(number).replace(/\D/g, "");

    return `•••• ${digits.slice(-4)}`;
};


// =============================================
// MOBILE RECHARGE MODAL
// =============================================

export default function MobileRechargeModal({
    visible,
    onClose,
    onProceed,
    account,
}) {

    const [mobileNumber, setMobileNumber] =
        useState("0803 123 4567");

    const [selectedOperator, setSelectedOperator] =
        useState("mtn");

    const [selectedPlan, setSelectedPlan] =
        useState("mtn500");

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    const [screen, setScreen] = useState("form");

    const [receipt, setReceipt] = useState(null);


    // =========================================
    // RESET WHEN MODAL OPENS
    // =========================================

    useEffect(() => {
        if (visible) {
            setMobileNumber("0803 123 4567");
            setSelectedOperator("mtn");
            setSelectedPlan("mtn500");
            setError("");
            setLoading(false);
            setScreen("form");
            setReceipt(null);
        }
    }, [visible]);


    // =========================================
    // CURRENT PLANS
    // =========================================

    const currentPlans =
        RECHARGE_PLANS[selectedOperator] || [];

 
    const activePlan =
        currentPlans.find(
            (plan) => plan.id === selectedPlan
        ) || currentPlans[0];


    // =========================================
    // SELECT NETWORK
    // =========================================

    const handleOperatorChange = (operatorId) => {

        setSelectedOperator(operatorId);

        const plans = RECHARGE_PLANS[operatorId];

        setSelectedPlan(plans[0].id);

        setError("");
    };


    // =========================================
    // PHONE NUMBER INPUT
    // =========================================

    const handleMobileNumberChange = (value) => {

        setMobileNumber(formatPhone(value));

        setError("");
    };


    // =========================================
    // PROCESS RECHARGE
    // =========================================

    const handleRecharge = async () => {

        const digits = mobileNumber.replace(/\D/g, "");

        if (!/^0[0-9]{10}$/.test(digits)) {
            setError(
                "Please enter a valid 11-digit Nigerian mobile number."
            );
            return;
        }

        if (!activePlan) {
            setError("Please select a recharge plan.");
            return;
        }

        if (loading) return;

        setLoading(true);
        setError("");

        try {

            const response = await api.post(
                "/api/mobile-recharges",
                {
                    mobile_number: digits,
                    operator: selectedOperator,
                    plan_id: activePlan.id,
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to complete recharge."
                );
            }

            const data = response.data.recharge;

            const updatedAccount = response.data.account;

            // =================================
            // SAVE RECEIPT INFORMATION
            // =================================

            setReceipt({
                amount: data.amount,
                currency: "NGN",
                mobileNumber: data.mobile_number,
                operatorName: data.operator_name,
                reference: data.reference,
                status: data.status,
                date: data.created_at,
                paymentMode: data.payment_mode,
                debitedAccount: updatedAccount?.account_number,
            });

            // =================================
            // UPDATE PARENT ACCOUNT BALANCE
            // =================================

            onProceed?.({
                recharge: data,
                account: updatedAccount,
            });

            // =================================
            // SHOW SUCCESS RECEIPT
            // =================================

            setScreen("receipt");

        } catch (err) {

            const errors = err.response?.data?.errors;

            const message =
                errors?.balance?.[0] ||
                errors?.account?.[0] ||
                errors?.currency?.[0] ||
                errors?.mobile_number?.[0] ||
                errors?.operator?.[0] ||
                errors?.plan_id?.[0] ||
                err.response?.data?.message ||
                err.message ||
                "Recharge failed. Please try again.";

            setError(message);

        } finally {

            setLoading(false);

        }
    };


    // =========================================
    // CLOSE RECEIPT
    // =========================================

    const handleDone = () => {

        setScreen("form");

        setReceipt(null);

        onClose?.();
    };


    // =========================================
    // RECHARGE FORM
    // =========================================

    const renderForm = () => (

        <View
            className="bg-white w-full rounded-[32px] px-[33px] pt-[32px] pb-[32px]"
            style={{
                maxHeight: "94%",
            }}
        >

            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
            >

                {/* HEADER */}

                <View className="flex-row items-center justify-between mb-[26px]">

                    <View className="flex-row items-center flex-1">

                        <View className="w-[54px] h-[54px] rounded-full bg-[#E8EFF7] items-center justify-center">

                            <Smartphone
                                size={25}
                                color="#003767"
                                strokeWidth={2.5}
                            />

                        </View>

                        <Text className="text-[#092E52] text-[23px] font-extrabold ml-[15px]">
                            Mobile Recharge
                        </Text>

                    </View>

                    <TouchableOpacity
                        onPress={onClose}
                        className="w-[38px] h-[38px] items-center justify-center ml-2"
                    >

                        <X
                            size={32}
                            color="#71839A"
                        />

                    </TouchableOpacity>

                </View>


                {/* MOBILE NUMBER */}

                <View className="mb-[20px]">

                    <View className="relative">

                        <View className="absolute left-[17px] -top-[10px] z-10 bg-white px-[7px]">

                            <Text className="text-[#3D4C63] text-[14px] font-semibold">
                                11-Digit Nigerian Mobile Number
                            </Text>

                        </View>

                        <TextInput
                            value={mobileNumber}
                            onChangeText={handleMobileNumberChange}
                            keyboardType="number-pad"
                            maxLength={13}
                            placeholder="0803 123 4567"
                            placeholderTextColor="#9AA4B2"
                            className="h-[84px] border-[1.8px] border-[#91A6C2] rounded-[19px] px-[23px] text-[#182438] text-[19px] font-medium"
                            style={{
                                backgroundColor: "transparent",
                                paddingTop: 8,
                            }}
                        />

                    </View>

                </View>


                {/* NETWORK SELECTOR */}

                <Text className="text-[#29394E] text-[14px] font-bold mb-[12px]">
                    Select Network
                </Text>

                <View className="flex-row justify-between mb-[22px]">

                    {OPERATORS.map((operator) => {

                        const active =
                            selectedOperator === operator.id;

                        return (

                            <TouchableOpacity
                                key={operator.id}
                                activeOpacity={0.8}
                                onPress={() =>
                                    handleOperatorChange(operator.id)
                                }
                                className={`h-[40px] rounded-[13px] border-[2px] items-center justify-center px-2 ${
                                    active ? "bg-[#003767] border-[#003767]"
                                        : "bg-[#FAFBFD] border-[#D0D8E1]"
                                }`}
                                style={{
                                    minWidth: "23%",
                                }}
                            >

                                <Text
                                    numberOfLines={1}
                                    className={`text-[12px] font-bold ${
                                        active
                                            ? "text-white"
                                            : "text-[#34445B]"
                                    }`}
                                >
                                    {operator.name === "MTN Nigeria"
                                        ? "MTN"
                                        : operator.name === "Airtel Nigeria"
                                            ? "Airtel"
                                            : operator.name}
                                </Text>

                            </TouchableOpacity>

                        );

                    })}

                </View>


                {/* PLAN HEADING */}

                <Text className="text-[#29394E] text-[14px] font-bold mb-[11px]">
                    Select Recharge Amount
                </Text>


                {/* RECHARGE PLANS */}

                <View className="mb-[22px]">

                    {currentPlans.map((plan) => {

                        const active =
                            selectedPlan === plan.id;

                        return (

                            <TouchableOpacity
                                key={plan.id}
                                activeOpacity={0.8}
                                onPress={() => {
                                    setSelectedPlan(plan.id);
                                    setError("");
                                }}
                                className={`min-h-[83px] rounded-[17px] border-[2px] px-[13px] py-[15px] flex-row items-center justify-between mb-[9px] ${
                                    active
                                        ? "bg-[#E9EEF7] border-[#003767]"
                                        : "bg-[#FAFBFD] border-[#E3E7EC]"
                                }`}
                            >

                                <View className="flex-1 mr-3">

                                    <Text className="text-[#003767] text-[22px] font-extrabold mb-[4px]">
                                        ₦{formatAmount(plan.amount)}
                                    </Text>

                                    <Text className="text-[#778393] text-[13px]">
                                        {plan.description}
                                    </Text>

                                </View>

                                <View className="w-[32px] h-[32px] items-center justify-center">

                                    {active ? (

                                        <CircleDot
                                            size={32}
                                            color="#003767"
                                            strokeWidth={2.5}
                                        />

                                    ) : (

                                        <Circle
                                            size={32}
                                            color="#CBD4DF"
                                            strokeWidth={2}
                                        />

                                    )}

                                </View>

                            </TouchableOpacity>

                        );

                    })}

                </View>


                {/* ERROR */}

                {error ? (

                    <Text className="text-red-500 text-[13px] mb-4">
                        {error}
                    </Text>

                ) : null}


                {/* PROCEED BUTTON */}

                <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={loading}
                    onPress={handleRecharge}
                    className="h-[58px] bg-[#003767] rounded-[17px] items-center justify-center"
                >

                    {loading ? (

                        <ActivityIndicator
                            size="large"
                            color="#FFFFFF"
                        />

                    ) : (

                        <Text className="text-white text-[18px] font-extrabold">
                            Recharge ₦{formatAmount(activePlan?.amount || 0)}
                        </Text>

                    )}

                </TouchableOpacity>

            </ScrollView>

        </View>

    );


    // =========================================
    // SUCCESS RECEIPT
    // =========================================

    const renderReceipt = () => (

        <View
            className="bg-white w-full rounded-[32px] px-[36px] pt-[32px] pb-[35px]"
            style={{
                maxHeight: "90%",
            }}
        >

            <ScrollView
                showsVerticalScrollIndicator={false}
                bounces={false}
            >

                {/* YES BANK BRAND */}

                <View className="flex-row items-center justify-center mb-[17px]">

                    <View className="mr-[5px]">

                        <Check
                            size={40}
                            color="#C21850"
                            strokeWidth={3}
                        />

                    </View>

                    <Text className="text-[#1D36B9] text-[28px] font-extrabold">
                        YES BANK
                    </Text>

                </View>


                {/* SUCCESS ICON */}

                <View className="items-center mb-[19px]">

                    <View className="w-[90px] h-[90px] rounded-full bg-[#DDF9E8] items-center justify-center">

                        <View className="w-[45px] h-[45px] rounded-full bg-[#278044] items-center justify-center">

                            <Check  size={32}
                                color="#FFFFFF"
                                strokeWidth={3.5}
                            />

                        </View>

                    </View>

                </View>


                {/* SUCCESS MESSAGE */}

                <Text className="text-[#367F46] text-[19px] font-extrabold text-center mb-[3px]">
                    Transaction Successful
                </Text>

                <Text className="text-[#7B8491] text-[14px] text-center mb-[29px]">
                    YES BANK E-Receipt
                </Text>


                {/* AMOUNT */}

                <Text className="text-[#003767] text-[35px] font-extrabold text-center">
                    ₦{formatAmount(receipt?.amount)}
                </Text>

                <Text className="text-[#202735] text-[17px] font-medium text-center mb-[32px]">
                    {receipt?.operatorName} Recharge
                </Text>


                {/* DIVIDER */}

                <View className="h-[1px] bg-[#E1E4E7] mb-[24px]" />


                {/* RECEIPT DETAILS */}

                {[
                    {
                        label: "Status",
                        value: receipt?.status || "COMPLETED",
                        green: true,
                    },
                    {
                        label: "Reference / UTR",
                        value: receipt?.reference || "—",
                    },
                    {
                        label: "Date & Time",
                        value: formatDate(receipt?.date),
                    },
                    {
                        label: "Payment Mode",
                        value: receipt?.paymentMode || "Instant",
                    },
                    {
                        label: "Debited Account",
                        value: `YES BANK ${maskAccount(
                            receipt?.debitedAccount
                        )}`,
                    },
                ].map((item, index) => (

                    <View
                        key={index}
                        className="flex-row items-center justify-between mb-[19px]"
                    >

                        <Text className="text-[#7B8491] text-[14px] flex-1">
                            {item.label}
                        </Text>

                        <Text
                            numberOfLines={1}
                            className={`text-[14px] font-medium text-right ml-3 ${
                                item.green
                                    ? "text-[#367F46] font-bold"
                                    : "text-[#252B36]"
                            }`}
                            style={{
                                maxWidth: "62%",
                            }}
                        >
                            {item.value}
                        </Text>

                    </View>

                ))}


                {/* DONE */}

                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleDone}
                    className="h-[75px] bg-[#003767] rounded-[18px] items-center justify-center mt-[43px]"
                >

                    <Text className="text-white text-[18px] font-extrabold">
                        Done
                    </Text>

                </TouchableOpacity>

            </ScrollView>

        </View>

    );


    // =========================================
    // MAIN MODAL
    // =========================================

    return (

        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={
                screen === "receipt"
                    ? handleDone
                    : onClose
            }
        >

            <View className="flex-1 justify-center bg-black/60">

                {/* BACKDROP */}

                <Pressable
                    className="absolute inset-0"
                    onPress={
                        loading
                            ? undefined
                            : screen === "receipt"
                                ? handleDone
                                : onClose
                    }
                />


                <KeyboardAvoidingView
                    behavior={
                        Platform.OS === "ios"
                            ? "padding"
                            : undefined
                    }
                    className="w-full"
                >

                    {screen === "receipt"
                        ? renderReceipt()
                        : renderForm()
                    }

                </KeyboardAvoidingView>

            </View>

        </Modal>

    );

}