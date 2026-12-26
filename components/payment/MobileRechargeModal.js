
import React, { useState, useEffect } from "react";

import {
    View,
    Image,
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


const OPERATORS = [
    {
        id: "jio",
        name: "Jio Prepaid",
    },
    {
        id: "airtel",
        name: "Airtel",
    },
    {
        id: "vi",
        name: "Vi (Vodafone)",
    },
];

const RECHARGE_PLANS = {
    jio: [
        {
            id: "jio299",
            amount: 299,
            validity: "28 Days",
            description: "1.5GB/day • Unlimited Calls + 100 SMS/day",
        },
        {
            id: "jio666",
            amount: 666,
            validity: "84 Days",
            description: "1.5GB/day • Unlimited Calls + 100 SMS/day",
        },
        {
            id: "jio899",
            amount: 899,
            validity: "84 Days",
            description: "2GB/day • Unlimited 5G + OTT Benefits",
        },
        {
            id: "jio2999",
            amount: 2999,
            validity: "365 Days",
            description: "2.5GB/day • Annual Plan",
        },
    ],

    airtel: [
        {
            id: "airtel299",
            amount: 299,
            validity: "28 Days",
            description: "1.5GB/day • Unlimited Calls + 100 SMS/day",
        },
        {
            id: "airtel666",
            amount: 666,
            validity: "84 Days",
            description: "1.5GB/day • Unlimited Calls",
        },
        {
            id: "airtel899",
            amount: 899,
            validity: "84 Days",
            description: "2GB/day • Unlimited 5G + OTT Benefits",
        },
        {
            id: "airtel2999",
            amount: 2999,
            validity: "365 Days",
            description: "2.5GB/day • Annual Plan",
        },
    ],

    vi: [
        {
            id: "vi299",
            amount: 299,
            validity: "28 Days",
            description: "1.5GB/day • Unlimited Calls + SMS",
        },
        {
            id: "vi666",
            amount: 666,
            validity: "84 Days",
            description: "1.5GB/day • Unlimited Calls",
        },
        {
            id: "vi899",
            amount: 899,
            validity: "84 Days",
            description: "2GB/day • Data Benefits",
        },
        {
            id: "vi2999",
            amount: 2999,
            validity: "365 Days",
            description: "Annual Recharge Plan",
        },
    ],
};


// =============================================
// FORMAT AMOUNT - INDIA
// =============================================

const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN");
};


// =============================================
// FORMAT INDIAN PHONE NUMBER
// =============================================

const formatPhone = (value) => {
    const digits = String(value || "")
        .replace(/\D/g, "")
        .slice(0, 10);

    if (digits.length <= 5) {
        return digits;
    }

    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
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
        return "Today, " + parsed.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    return parsed.toLocaleString("en-IN", {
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

    const [mobileNumber, setMobileNumber] = useState("");

    const [fetchingNumber, setFetchingNumber] = useState(false);

    const [selectedOperator, setSelectedOperator] = useState("jio");

    const [selectedPlan, setSelectedPlan] = useState("jio299");

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    const [screen, setScreen] = useState("form");

    const [receipt, setReceipt] = useState(null);


    // =========================================
    // FETCH REGISTERED MOBILE NUMBER
    // =========================================

    const fetchRegisteredMobile = async () => {

        setFetchingNumber(true);

        try {

            const response = await api.get("/api/card-console");

            const registeredNumber =
                response.data?.user?.mobile_number;

            if (registeredNumber) {

                let digits = String(registeredNumber)
                    .replace(/\D/g, "");

                // Remove India's country code if stored with +91.
                if (digits.length > 10 && digits.startsWith("91")) {
                    digits = digits.slice(2);
                }

                // Keep the last 10 digits.
                digits = digits.slice(-10);

                setMobileNumber(formatPhone(digits));

                setError("");

            } else {

                setMobileNumber("");

                setError(
                    "No registered mobile number was found."
                );

            }

        } catch (err) {

            console.log(
                "FETCH MOBILE ERROR:",
                err.response?.data || err.message
            );

            setMobileNumber("");

            setError(
                err.response?.data?.message ||
                "Unable to fetch your registered mobile number."
            );

        } finally {

            setFetchingNumber(false);

        }
    };


    // =========================================
    // HANDLE MOBILE NUMBER CHANGE
    // =========================================

    const handleMobileNumberChange = (value) => {

        setMobileNumber(formatPhone(value));

        setError("");
    };


    // =========================================
    // RESET WHEN MODAL OPENS
    // =========================================

    useEffect(() => {

        if (visible) {

            setMobileNumber("");

            setSelectedOperator("jio");

            setSelectedPlan("jio299");

            setError("");

            setLoading(false);

            setScreen("form");

            setReceipt(null);

            fetchRegisteredMobile();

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
        ) ||
        currentPlans[0] ||
        null;


    // =========================================
    // HANDLE OPERATOR CHANGE
    // =========================================

    const handleOperatorChange = (operatorId) => {

        const plans = RECHARGE_PLANS[operatorId] || [];

        setSelectedOperator(operatorId);

        setSelectedPlan(plans[0]?.id || "");

        setError("");
    };


    // =========================================
    // PROCESS RECHARGE
    // =========================================

    const handleRecharge = async () => {

        if (loading || fetchingNumber) return;

        const digits = mobileNumber.replace(/\D/g, "");

        // Validate 10-digit Indian mobile number.
        if (!/^[6-9]\d{9}$/.test(digits)) {

            setError(
                "Please enter a valid 10-digit Indian mobile number."
            );

            return;
        }

        if (!activePlan) {

            setError("Please select a recharge plan.");

            return;
        }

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

            if (!data) {
                throw new Error(
                    "Recharge response did not contain transaction details."
                );
            }

            // =================================
            // SAVE RECEIPT INFORMATION
            // =================================

            setReceipt({

                amount: data.amount,

                currency: "INR",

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

            console.log(
                "MOBILE RECHARGE ERROR:",
                err.response?.data || err.message
            );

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
                maxHeight: "74%",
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
                        disabled={loading}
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
                                10-Digit Indian Mobile Number (+91)
                            </Text>

                        </View>

                        <TextInput
                            value={mobileNumber}
                            onChangeText={handleMobileNumberChange}
                            keyboardType="number-pad"
                            maxLength={11}
                            editable={!fetchingNumber && !loading}
                            placeholder=""
                            placeholderTextColor="#9AA4B2"
                            className="h-[84px] border-[1.8px] border-[#91A6C2] rounded-[19px] px-[23px] text-[#182438] text-[19px] font-medium"
                            style={{
                                backgroundColor: "transparent",
                                paddingTop: 8,
                            }}
                        />

                    </View>

                </View>


                {/* OPERATORS */}

                <View className="flex-row justify-between mb-[22px]">

                    {OPERATORS.map((operator) => {

                        const active = selectedOperator === operator.id;

                        return (
                            <TouchableOpacity
                                key={operator.id}
                                activeOpacity={0.8}
                                onPress={() => handleOperatorChange(operator.id)}
                                disabled={loading}
                                className={`flex-1 mx-[4px] text-[10px] px-1 py-2 rounded-lg border-[2px] items-center justify-center ${
                                    active
                                        ? "bg-[#003767] border-[#003767]"
                                        : "bg-[#FAFBFD] border-[#D0D8E1]"
                                }`}
                            >
                                <Text
                                    numberOfLines={1}
                                    className={`text-[11px] font-bold ${
                                        active ? "text-white" : "text-[#34445B]"
                                    }`}
                                >
                                    {operator.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}

                </View>


                <View className="flex-row items-center justify-between mb-[12px]">

                    <Text className="text-[#29394E] text-[14px] font-bold">
                        Select Plan
                    </Text>

                </View>


                {/* RECHARGE PLANS */}

                <View className="mb-[22px]">

                    {currentPlans.length > 0 ? (

                        currentPlans.map((plan) => {

                            const active = selectedPlan === plan.id;

                            return (

                                <TouchableOpacity
                                    key={plan.id}
                                    activeOpacity={0.8}
                                    onPress={() => {
                                        setSelectedPlan(plan.id);
                                        setError("");
                                    }}
                                    disabled={loading}
                                    className={`rounded-[17px] border-[2px] px-[15px] py-[16px] flex-row items-center justify-between mb-[10px] ${
                                        active
                                            ? "bg-[#E9EEF7] border-[#003767]"
                                            : "bg-[#FAFBFD] border-[#E3E7EC]"
                                    }`}
                                >

                                    <View className="flex-1 mr-3">

                                        <Text className="text-[#003767] text-[22px] font-extrabold mb-[5px]">
                                            ₹{formatAmount(plan.amount)}
                                        </Text>

                                        <Text className="text-black text-[13px] mb-[5px]">
                                            {plan.description}
                                        </Text>

                                        <Text className="text-[#003767] text-[11px] font-bold">
                                            Validity: {plan.validity}
                                        </Text>

                                    </View>

                                    <View className="w-[32px] h-[32px] items-center justify-center">

                                        {active ? (

                                            <CircleDot
                                                size={30}
                                                color="#003767"
                                                strokeWidth={2.5}
                                            />

                                        ) : (

                                            <Circle
                                                size={30}
                                                color="#CBD4DF"
                                                strokeWidth={2}
                                            />

                                        )}

                                    </View>

                                </TouchableOpacity>

                            );

                        })

                    ) : (

                        <View className="bg-[#FFF7ED] border border-[#FED7AA] rounded-[15px] p-4">

                            <Text className="text-[#9A3412] text-[13px] font-semibold">
                                No recharge plans are currently available for this network.
                            </Text>

                        </View>

                    )}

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
                    disabled={loading || fetchingNumber}
                    onPress={handleRecharge}
                    className="h-[58px] bg-[#003767] rounded-[17px] items-center justify-center"
                >

                    {loading || fetchingNumber ? (

                        <ActivityIndicator
                            size="large"
                            color="#FFFFFF"
                        />

                    ) : (

                        <Text className="text-white text-[18px] font-extrabold">
                            Recharge ₹{formatAmount(activePlan?.amount || 0)}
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

                 <Image
                            source={require("../../assets/images/logo.png")}
                            style={{
                                width: 60,
                                height: 60
                            }}
                        />

                {/* SUCCESS ICON */}

                <View className="items-center mb-[19px]">

                    <View className="w-[90px] h-[90px] rounded-full bg-[#DDF9E8] items-center justify-center">

                        <View className="w-[45px] h-[45px] rounded-full bg-[#278044] items-center justify-center">

                            <Check
                                size={32}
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
                    ₹{formatAmount(receipt?.amount)}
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
    // MAIN MODAL YES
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
