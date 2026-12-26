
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
    ReceiptText,
    X,
    Check,
} from "lucide-react-native";

import api from "../../app/Api/axios";


const BILLERS = [
    {
        id: "tata",
        name: "Tata Power - Mumbai",
        amount: 2450,
    },
    {
        id: "adani",
        name: "Adani Electricity",
        amount: 1890,
    },
    {
        id: "mgl",
        name: "Mahanagar Gas Ltd (MGL)",
        amount: 870,
    },
    {
        id: "jio",
        name: "JioFiber Broadband",
        amount: 1179,
    },
    {
        id: "airtel",
        name: "Airtel DTH Digital TV",
        amount: 450,
    },
    {
        id: "fastag",
        name: "NETC FASTag Recharge",
        amount: 1000,
    },
];


const formatAmount = (amount) => {
    return Number(amount).toLocaleString("en-IN");
};


const formatDate = (date) => {
    if (!date) return "Today, Just now";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Today, Just now";
    }

    return parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};


const maskAccount = (accountNumber) => {
    if (!accountNumber) return "••••";

    const clean = String(accountNumber).replace(/\s/g, "");

    return `•••• ${clean.slice(-4)}`;
};


export default function BillPaymentModal({
    visible,
    onClose,
    onProceed,
    account,
}) {

    const [selectedBiller, setSelectedBiller] =
        useState(BILLERS[2]);

    const [accountNumber, setAccountNumber] =
        useState("9001284912");

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    const [screen, setScreen] = useState("form");

    const [receipt, setReceipt] = useState(null);


    useEffect(() => {
        if (visible) {
            setSelectedBiller(BILLERS[2]);
            setAccountNumber("9001284912");
            setError("");
            setLoading(false);
            setScreen("form");
            setReceipt(null);
        }
    }, [visible]);


    const handleSelectBiller = (biller) => {
        setSelectedBiller(biller);
        setError("");
    };


    const handlePayment = async () => {

        if (!accountNumber.trim()) {
            setError(
                "Please enter your consumer / account number."
            );
            return;
        }

        if (loading) return;

        setLoading(true);
        setError("");

        try {

            const response = await api.post(
                "/api/bill-payments",
                {
                    biller_id: selectedBiller.id,
                    consumer_number: accountNumber.trim(),
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to complete payment."
                );
            }

            const payment = response.data.payment;

            const updatedAccount = response.data.account;

            setReceipt({
                amount: payment.amount,
                currency: payment.currency,
                billerName: payment.biller_name,
                reference: payment.reference,
                status: payment.status,
                date: payment.created_at,
                paymentMode: payment.payment_mode,
                debitedAccount:
                    updatedAccount?.account_number ||
                    account?.account_number,
                balance: updatedAccount?.balance,
            });

            // Notify parent to refresh account information.
            onProceed?.({
                payment,
                account: updatedAccount,
            });

            // Replace payment form with receipt.
            setScreen("receipt");

        } catch (err) {

            const message =
                err.response?.data?.errors?.balance?.[0] ||
                err.response?.data?.errors?.account?.[0] ||
                err.response?.data?.errors?.currency?.[0] ||
                err.response?.data?.errors?.consumer_number?.[0] ||
                err.response?.data?.message ||
                err.message ||
                "Payment failed. Please try again.";

            setError(message);

        } finally {
            setLoading(false);
        }
    };


    const handleDone = () => {
        setScreen("form");
        setReceipt(null);
        onClose?.();
    };


    const renderForm = () => (

        <View
            className="bg-white rounded-[32px] px-[33px] pt-[32px] pb-[33px] w-full"
            style={{ maxHeight: "90%" }}
        >

            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
            >

                <View className="flex-row items-center justify-between mb-[21px]">

                    <View className="flex-row items-center flex-1">

                        <View className="w-[54px] h-[54px] rounded-full bg-[#E8EFF7] items-center justify-center">

                            <ReceiptText
                                size={25}
                                color="#003767"
                                strokeWidth={2.5}
                            />

                        </View>

                        <Text className="text-[#092E52] text-[23px] font-extrabold ml-[15px]">
                            Pay Utility Bill
                        </Text>

                    </View>

                    <TouchableOpacity
                        onPress={onClose}
                        className="w-[38px] h-[38px] items-center justify-center ml-2"
                    >
                        <X
                            size={32}
                            color="#667B96"
                        />
                    </TouchableOpacity>

                </View>


                <Text className="text-[#29394E] text-[14px] font-bold mb-[13px]">
                    Select Biller (Bharat BillPay)
                </Text>


                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-[28px]"
                    contentContainerStyle={{
                        paddingRight: 15,
                    }}
                >

                    {BILLERS.map((biller) => {

                        const active =
                            selectedBiller.id === biller.id;

                        return (

                            <TouchableOpacity
                                key={biller.id}
                                onPress={() =>
                                    handleSelectBiller(biller)
                                }
                                className={`mr-3 px-[17px] h-[40px] rounded-[13px] border-[2px] items-center justify-center ${
                                    active
                                        ? "bg-[#003767] border-[#003767]"
                                        : "bg-[#F8FAFC] border-[#CBD6E3]"
                                }`}
                            >

                                <Text
                                    numberOfLines={1}
                                    className={`text-[13px] font-bold ${
                                        active
                                            ? "text-white"
                                            : "text-[#34445B]"
                                    }`}
                                >
                                    {biller.name}
                                </Text>

                            </TouchableOpacity>

                        );

                    })}

                </ScrollView>


                <View className="mb-[20px]">

                    <View className="relative">

                        <View className="absolute left-[17px] -top-[10px] z-10 bg-white px-[7px]">

                            <Text className="text-[#3D4C63] text-[14px] font-semibold">
                                Consumer / Account / CA Number
                            </Text>

                        </View>

                        <TextInput
                            value={accountNumber}
                            onChangeText={(value) => {
                                setAccountNumber(value);
                                setError("");
                            }}
                            placeholder="Enter account number"
                            placeholderTextColor="#9AA4B2"
                            keyboardType="number-pad"
                            className="h-[84px] border-[1.8px] border-[#91A6C2] rounded-[19px] px-[23px] text-[#182438] text-[19px] font-medium"
                        />

                    </View>

                </View>


                <View className="bg-[#E8EFF7] rounded-[19px] px-[21px] py-[19px] flex-row items-center justify-between mb-[20px]">

                    <View className="flex-1 mr-2">

                        <Text className="text-[#71849F] text-[13px] font-semibold mb-[3px]">
                            Fetched Bill Amount
                        </Text>

                        <Text className="text-[#25344A] text-[14px] font-bold">
                            {selectedBiller.name}
                        </Text>

                    </View>

                    <Text className="text-[#003767] text-[27px] font-extrabold">
                        ₹{formatAmount(selectedBiller.amount)}
                    </Text>

                </View>


                {error ? (

                    <Text className="text-red-500 text-[13px] mb-4">
                        {error}
                    </Text>

                ) : null}


                <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={loading}
                    onPress={handlePayment}
                    className="h-[78px] bg-[#003767] rounded-[18px] items-center justify-center"
                >

                    {loading ? (

                        <ActivityIndicator color="#FFFFFF" size="large" />

                    ) : (

                        <Text className="text-white text-[18px] font-extrabold">
                            Pay ₹{formatAmount(selectedBiller.amount)}
                        </Text>

                    )}

                </TouchableOpacity>

            </ScrollView>

        </View>

    );


    // ==========================================
    // SUCCESS RECEIPT - MATCHING YOUR SCREENSHOT
    // ==========================================

    const renderReceipt = () => (

        <View
            className="bg-white rounded-[32px] px-[36px] pt-[32px] pb-[35px] w-full"
            style={{ maxHeight: "90%" }}
        >

            <ScrollView
                showsVerticalScrollIndicator={false}
                bounces={false}
            >

                {/* YES BANK LOGO */}

                <View className="flex-row items-center justify-center mb-[17px]">

                    <Check
                        size={39}
                        color="#C21850"
                        strokeWidth={3}
                    />

                    <Text className="text-[#1D36B9] text-[28px] font-extrabold ml-1">
                        YES BANK
                    </Text>

                </View>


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
                    ₹{formatAmount(receipt?.amount || 0)}
                </Text>

                <Text className="text-[#202735] text-[17px] font-medium text-center mb-[32px]">
                    {receipt?.billerName}
                </Text>


                {/* DIVIDER */}

                <View className="h-[1px] bg-[#E1E4E7] mb-[24px]" />


                {/* TRANSACTION DETAILS */}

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
                        value: receipt?.paymentMode || "Bill Pay",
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
                            style={{ maxWidth: "62%" }}
                        >
                            {item.value}
                        </Text>

                    </View>

                ))}


                {/* DONE BUTTON */}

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
