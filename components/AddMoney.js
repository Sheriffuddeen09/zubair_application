
import React, { useState, useEffect } from "react";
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
  ArrowDownToLine,
  Building2,
  CreditCard,
  Smartphone,
  Wallet,
  CheckCircle2,
  AlertCircle,
} from "lucide-react-native";


const PRESETS = [
  { label: "+5K", amount: 5000 },
  { label: "+25K", amount: 25000 },
  { label: "+1L", amount: 100000 },
  { label: "+5L", amount: 500000 },
  { label: "+1Cr", amount: 10000000 },
];

const PAYMENT_SOURCES = [
  {
    id: "upi",
    title: "UPI",
    subtitle: "Demo payment source",
    icon: Smartphone,
  },
  {
    id: "netbanking",
    title: "YES BANK NetBanking",
    subtitle: "Demo payment source",
    icon: Building2,
  },
  {
    id: "debit_card",
    title: "Debit Card Reload",
    subtitle: "Demo payment source",
    icon: CreditCard,
  },
  {
    id: "corporate",
    title: "Corporate / Salary Deposit",
    subtitle: "Demo payment source",
    icon: Wallet,
  },
];

const formatINR = (value) => {
  const amount = Number(value || 0);

  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export default function AddMoneyModal({
  visible,
  onClose,
  balance = 0,
  onBalanceChange,
  accountNumber = "----",
  onAddMoney,
  accountType
}) {
  const [amount, setAmount] = useState("");
  const [paymentSource, setPaymentSource] = useState("upi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!visible) {
      setAmount("");
      setPaymentSource("upi");
      setError("");
      setLoading(false);
    }
  }, [visible]);

  const closeModal = () => {
    if (loading) return;

    setAmount("");
    setPaymentSource("upi");
    setError("");
    onClose?.();
  };

  const handlePreset = (value) => {
    setAmount(String(value));
    setError("");
  };

  const handleAddMoney = async () => {
    const numericAmount = Number(amount);

    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!Number.isInteger(numericAmount)) {
      setError("Please enter an amount without decimal places.");
      return;
    }

    if (numericAmount > 10000000) {
      setError("Maximum amount is ₹1,00,00,000.");
      return;
    }

    if (!onAddMoney) {
      setError("Add money service is unavailable.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await onAddMoney({
        amount: numericAmount,
        paymentSource,
      });

      if (result?.status !== "success") {
        throw new Error(
          result?.message || "Unable to add money."
        );
      }

      if (result.balance !== undefined) {
        onBalanceChange?.(result.balance);
      }

      setAmount("");
      setPaymentSource("upi");
      onClose?.();
    } catch (err) {
      setError(
        err?.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={closeModal}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/60"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="bg-white rounded-t-[30px] px-5 pt-5 pb-8 max-h-[92%]">
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-[23px] font-bold text-gray-900">
                  Add Money to Card/A/c
                </Text>

                  <Text className="text-black text-[12px] mt-1">
                      {accountType}
                      {" "}•••• {String(accountNumber || "----").slice(-4)}
                      {" "}· Instant Credit
                  </Text>

              </View>

              <TouchableOpacity
                onPress={closeModal}
                disabled={loading}
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
              >
                <X size={21} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Balance */}
            <View className="border flex flex-row items-center justify-between rounded-2xl p-5 mb-6">
              <Text className="text-black font-semibold text-xs">
               Current Available Balance
              </Text>

              <Text className="text-black font-semibold text-[11px]">
                {formatINR(balance)}
              </Text>
            </View>

            {/* Amount */}
            <Text className="text-gray-900 font-bold text-base mb-3">
              Enter Amount
            </Text>

            <View className="border border-gray-200 rounded-2xl px-4 py-4 flex-row items-center">
              <Text className="text-gray-900 text-2xl font-bold mr-3">
                ₹
              </Text>

              <TextInput
                style={inputStyle}
                value={amount}
                onChangeText={(value) => {
                  setAmount(value.replace(/[^0-9]/g, ""));
                  setError("");
                }}
                keyboardType="number-pad"
                placeholder="Enter amount"
                placeholderTextColor="#9CA3AF"
                editable={!loading}
                className="flex-1 text-gray-900 text-2xl font-bold"
              />
            </View>

            {/* Presets */}
            <Text className="text-gray-500 text-xs mt-4 mb-3">
              Quick select amount
            </Text>

            <View className="flex-row flex-wrap gap-2 mb-6">
              {PRESETS.map((item) => {
                const selected = amount === String(item.amount);

                return (
                  <TouchableOpacity
                    key={item.amount}
                    disabled={loading}
                    onPress={() => handlePreset(item.amount)}
                    className={`px-3 py-3 rounded-xl border ${
                      selected
                        ? "bg-blue-50 border-blue-600"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <Text
                      className={`font-semibold ${
                        selected ? "text-blue-700" : "text-gray-700"
                      }`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Payment source */}
            <Text className="text-gray-900 font-bold text-base mb-3">
              Payment Source
            </Text>

            <View className="gap-3">
              {PAYMENT_SOURCES.map((source) => {
                const Icon = source.icon;
                const selected = paymentSource === source.id;

                return (
                  <TouchableOpacity
                    key={source.id}
                    disabled={loading}
                    onPress={() => setPaymentSource(source.id)}
                    className={`flex-row items-center p-4 rounded-2xl border ${
                      selected
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <View className="w-11 h-11 rounded-xl bg-gray-100 items-center justify-center">
                      <Icon size={21} color="#1D4ED8" />
                    </View>

                    <View className="flex-1 ml-3">
                      <Text className="text-gray-900 font-semibold">
                        {source.title}
                      </Text>

                      <Text className="text-gray-500 text-xs mt-1">
                        {source.subtitle}
                      </Text>
                    </View>

                    {selected && (
                      <CheckCircle2 size={21} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {!!error && (
              <View className="bg-red-50 p-3 rounded-xl mt-4">
                <Text className="text-red-600 text-sm">
                  {error}
                </Text>
              </View>
            )}

            {/* Button */}
            <TouchableOpacity
              onPress={handleAddMoney}
              disabled={loading}
              className={`rounded-2xl py-4 items-center justify-center mt-6 ${
                loading ? "bg-blue-300" : "bg-blue-700"
              }`}
            >
              {loading ? (
                <View className="flex-row items-center">
                  <ActivityIndicator color="white" />

                  <Text className="text-white font-bold ml-2">
                    Processing
                  </Text>
                </View>
              ) : (
                <Text className="text-white font-bold text-base">
                  Add Money Instantly
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const inputStyle = {
    outlineStyle: "none",
    borderWidth: 0,
    backgroundColor: "transparent",
};