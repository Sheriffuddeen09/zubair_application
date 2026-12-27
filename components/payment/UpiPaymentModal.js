import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    Modal,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    Alert,
    Pressable,
    ScrollView,
    ActivityIndicator,
} from "react-native";

import {
    Wallet,
    X,
    CheckCircle2,
    Clock,
} from "lucide-react-native";

import api from "../../app/Api/axios";


const FloatingInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = "default",
    prefix,
    processing = false,
}) => (
    <View className="mb-7">
        <View className="absolute -top-[11px] left-[17px] z-10 bg-white px-2">
            <Text className="text-[#344054] text-[14px] font-medium">
                {label}
            </Text>
        </View>

        <View className="h-[84px] border-2 border-[#A0ACBC] rounded-[18px] flex-row items-center px-5">
            {prefix && (
                <Text className="text-[#003568] text-[25px] font-extrabold mr-3">
                    {prefix}
                </Text>
            )}

            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#344054"
                keyboardType={keyboardType}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!processing}
                className="flex-1 text-[#172033] text-[17px] p-0"
            />
        </View>
    </View>
);
    
export default function UpiPaymentModal({
    visible,
    onClose,
    onProceed,
    onPaymentComplete,

    initialRecipient = "",
    initialAmount = "",
    initialMessage = "UPI payment",
}) {
    const [screen, setScreen] = useState("form");

    const [recipient, setRecipient] = useState(initialRecipient);
    const [amount, setAmount] = useState(initialAmount);
    const [message, setMessage] = useState(initialMessage);

    const [processing, setProcessing] = useState(false);
    const [receipt, setReceipt] = useState(null);

    const showMessage = (title, message) => {
        if (Platform.OS === "web") {
            window.alert(`${title}\n\n${message}`);
        } else {
            Alert.alert(title, message);
        }
    };

    useEffect(() => {
        if (visible) {
            setScreen("form");
            setRecipient(initialRecipient);
            setAmount(initialAmount);
            setMessage(initialMessage);
            setProcessing(false);
            setReceipt(null);
        }
    }, [
        visible,
        initialRecipient,
        initialAmount,
        initialMessage,
    ]);

    const closeModal = () => {
        if (processing) return;

        setScreen("form");
        setRecipient("");
        setAmount("");
        setMessage("");
        setReceipt(null);

        onClose?.();
    };

    const handleAmountChange = (value) => {
        const cleaned = value.replace(/[^0-9.]/g, "");
        const parts = cleaned.split(".");

        if (parts.length > 2) return;

        setAmount(
            parts.length === 2
                ? `${parts[0]}.${parts[1].slice(0, 2)}`
                : cleaned
        );
    };

    const money = (value) => {
        return `₹${Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        })}`;
    };

    const getDateTime = (value) => {
        if (!value) return "Today, Just now";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Today, Just now";
        }

        const today = new Date();

        const sameDay =
            date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear();

        if (sameDay) {
            return `Today, ${date.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
            })}`;
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const handlePayment = async () => {
        if (processing) return;

        const cleanRecipient = recipient.trim();
        const numericAmount = Number(amount);

        const validUpi =
            /^[^\s@]+@[^\s@]+$/.test(cleanRecipient);

        const cleanMobile = cleanRecipient.replace(/[\s-]/g, "");

        const validMobile = /^\+?\d{10,15}$/.test(cleanMobile);

        if (!validUpi && !validMobile) {
            showMessage(
                "Invalid Recipient",
                "Enter a valid UPI ID or mobile number."
            );
            return;
        }

        if (
            !Number.isFinite(numericAmount) ||
            numericAmount <= 0
        ) {
            showMessage(
                "Invalid Amount",
                "Please enter a valid payment amount."
            );
            return;
        }

        setProcessing(true);

        try {
            const response = await api.post(
                "/api/upi/payments",
                {
                    recipient: cleanRecipient,
                    amount: numericAmount,
                    message: message.trim(),
                }
            );

            if (!response.data?.success || !response.data?.payment) {
                throw new Error(
                    response.data?.message ||
                    "Unable to submit UPI payment."
                );
            }

            const payment = response.data.payment;
            const account = response.data.debited_account || {};

            const completed =
                String(payment.status).toLowerCase() === "completed";

            const receiptData = {
                id: payment.id,
                recipient: payment.recipient,
                amount: payment.amount,
                currency: payment.currency || "INR",
                reference: payment.reference,
                status: payment.status,
                paymentMode: payment.payment_mode || "UPI",
                dateTime: payment.completed_at || payment.created_at,
                last4: account.last4 || "----",
                accountType: account.account_type || "Savings A/C",
            };

            setReceipt(receiptData);
            setScreen("receipt");

            onPaymentComplete?.(payment);

            onProceed?.({
                recipient: payment.recipient,
                amount: Number(payment.amount),
                message: payment.message || "",
                paymentType: "upi",
                transaction: payment,
            });

            if (!completed) {
                showMessage(
                    "Payment Submitted",
                    "Your UPI payment request has been submitted and is awaiting confirmation."
                );
            }
        } catch (error) {
            console.error(
                "UPI payment error:",
                error.response?.data || error.message
            );

            showMessage(
                "UPI Payment",
                error.response?.data?.errors?.recipient?.[0] ||
                error.response?.data?.errors?.amount?.[0] ||
                error.response?.data?.message ||
                error.message ||
                "Unable to process your payment."
            );
        } finally {
            setProcessing(false);
        }
    };

    // response
    
    const ReceiptRow = ({
        label,
        value,
        color = "#172033",
    }) => (
        <View className="flex-row items-center justify-between mb-[19px]">
            <Text className="text-[#667085] text-[14px] flex-1">
                {label}
            </Text>

            <Text
                className="text-[14px] font-semibold text-right flex-1"
                style={{ color }}
                numberOfLines={2}
            >
                {value}
            </Text>
        </View>
    );

    const isCompleted =
        String(receipt?.status || "").toLowerCase() === "completed";

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={closeModal}
        >
            <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle="light-content"
            />

            <Pressable
                className="flex-1 bg-black/60 justify-center"
                onPress={closeModal}
            >
                <KeyboardAvoidingView
                    behavior={
                        Platform.OS === "ios"
                            ? "padding"
                            : undefined
                    }
                    className="w-full"
                >
                    <Pressable
                        onPress={() => {}}
                        className="bg-white rounded-[32px] px-[33px] pt-[32px] pb-[32px] w-full max-h-[90%]"
                    >
                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            bounces={false}
                        >
                            {/* PAYMENT FORM */}
                            {screen === "form" && (
                                <>
                                    <View className="flex-row items-center justify-between mb-[35px]">
                                        <View className="flex-row items-center flex-1">
                                            <View className="w-[53px] h-[53px] rounded-full bg-[#E8EFF7] items-center justify-center">
                                                <Wallet
                                                    size={27}
                                                    color="#003568"
                                                    fill="#003568"
                                                    strokeWidth={2}
                                                />
                                            </View>

                                            <Text className="text-[#092D50] text-[21px] font-extrabold ml-4">
                                                Pay via UPI
                                            </Text>
                                        </View>

                                        <TouchableOpacity
                                            onPress={closeModal}
                                            disabled={processing}
                                            className="w-9 h-9 items-center justify-center"
                                        >
                                            <X
                                                size={29}
                                                color="#64748B"
                                                strokeWidth={2.5}
                                            />
                                        </TouchableOpacity>
                                    </View>

                                    <FloatingInput
                                        processing={processing}
                                        label="Recipient UPI ID / Mobile Number"
                                        value={recipient}
                                        onChangeText={setRecipient}
                                        placeholder="Enter UPI ID or Mobile Number"
                                    />

                                    <FloatingInput
                                        processing={processing}
                                        label="Amount"
                                        value={amount}
                                        onChangeText={handleAmountChange}
                                        placeholder="Enter amount"
                                        keyboardType="decimal-pad"
                                        prefix="₹"
                                    />

                                    <FloatingInput
                                        processing={processing}
                                        label="Add a message"
                                        value={message}
                                        onChangeText={setMessage}
                                        placeholder="Add a message"
                                    />

                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        disabled={processing}
                                        onPress={handlePayment}
                                        className="h-[78px] bg-[#003568] rounded-[18px] items-center justify-center mt-[1px]"
                                    >
                                        {processing ? (
                                            <View className="flex-row items-center">
                                                <ActivityIndicator color="#FFFFFF" />
                                                <Text className="text-white font-extrabold ml-3">
                                                    Submitting Payment...
                                                </Text>
                                            </View>
                                        ) : (
                                            <Text className="text-white text-[17px] font-extrabold">
                                                Pay {money(amount)} via UPI
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                </>
                            )}

                            {/* PAYMENT RECEIPT */}
                            {screen === "receipt" && receipt && (
                                <View className="pt-1">
                                    {/* BANK BRAND */}
                                    <View className="items-center mb-5">
                                        <Text className="text-[#203EBA] text-[30px] font-extrabold tracking-tight">
                                            <Text className="text-[#C21855]">✓ </Text>
                                            YES BANK
                                        </Text>
                                    </View>

                                    {/* SUCCESS ICON */}
                                    <View className="items-center mb-5">
                                        <View
                                            className={`w-[90px] h-[90px] rounded-full items-center justify-center ${
                                                isCompleted
                                                    ? "bg-[#DDF9E7]"
                                                    : "bg-[#FFF2D6]"
                                            }`}
                                        >
                                            {isCompleted ? (
                                                <CheckCircle2
                                                    size={53}
                                                    color="#238343"
                                                    fill="#238343"
                                                    stroke="white"
                                                    strokeWidth={2}
                                                />
                                            ) : (
                                                <Clock
                                                    size={49}
                                                    color="#D18A00"
                                                    strokeWidth={2.5}
                                                />
                                            )}
                                        </View>
                                    </View>

                                    {/* TITLE */}
                                    <Text
                                        className={`text-[20px] font-extrabold text-center ${
                                            isCompleted
                                                ? "text-[#38834B]"
                                                : "text-[#A65B13]"
                                        }`}
                                    >
                                        {isCompleted
                                            ? "Transaction Successful"
                                            : "Payment Under Processing"}
                                    </Text>

                                    <Text className="text-[#667085] text-[14px] text-center mt-1">
                                        YES BANK E-Receipt
                                    </Text>

                                    {/* AMOUNT */}
                                    <Text className="text-[#003568] text-[36px] font-extrabold text-center mt-7">
                                        {money(receipt.amount)}
                                    </Text>

                                    <Text className="text-[#172033] text-[16px] font-medium text-center mt-1 mb-8">
                                        UPI to {receipt.recipient}
                                    </Text>

                                    {/* DIVIDER */}
                                    <View className="h-[1px] bg-[#D9DDE3] mb-8" />

                                    {/* TRANSACTION DETAILS */}
                                    <ReceiptRow
                                        label="Status"
                                        value={
                                            isCompleted
                                                ? "COMPLETED"
                                                : "UNDER PROCESSING"
                                        }
                                        color={
                                            isCompleted
                                                ? "#38834B"
                                                : "#B7791F"
                                        }
                                    />

                                    <ReceiptRow
                                        label="Reference / UTR"
                                        value={receipt.reference}
                                    />

                                    <ReceiptRow
                                        label="Date & Time"
                                        value={getDateTime(receipt.dateTime)}
                                    />

                                    <ReceiptRow
                                        label="Payment Mode"
                                        value={receipt.paymentMode}
                                    />

                                    <ReceiptRow
                                        label="Debited Account"
                                        value={`YES BANK •••• ${receipt.last4}`}
                                    />

                                    {/* DONE */}
                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        onPress={closeModal}
                                        className="h-[76px] bg-[#003568] rounded-[18px] items-center justify-center mt-12 mb-1"
                                    >
                                        <Text className="text-white text-[18px] font-extrabold">
                                            Done
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </ScrollView>
                    </Pressable>
                </KeyboardAvoidingView>
            </Pressable>
        </Modal>
    );
}