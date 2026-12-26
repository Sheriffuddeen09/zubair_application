
import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    Check,
    Clock,
    Hourglass,
    Landmark,
    X,
} from "lucide-react-native";

const TRANSFER_MODES = [
    { id: "IMPS", title: "IMPS (Instant)" },
    { id: "NEFT", title: "NEFT" },
    { id: "RTGS", title: "RTGS" },
];

const unwrap = (response) =>
    response?.data?.data ??
    response?.data ??
    response ??
    {};

const money = (value, currency = "INR") => {
    const amount = Number(value || 0);

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency || "INR",
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toFixed(2)}`;
    }
};

const getTransaction = (result) =>
    result?.transaction ??
    result?.data?.transaction ??
    result?.transfer ??
    result;

const FloatingInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = "default",
    autoCapitalize = "characters",
    maxLength,
    processing = false,
}) => {
    return (
        <View className="mb-[26px]">
            <View className="absolute -top-[10px] left-[17px] z-10 bg-white px-2">
                <Text className="text-[#344054] text-[14px] font-medium">
                    {label}
                </Text>
            </View>

            <View className="h-[72px] border-2 border-[#A0ACBC] rounded-[18px] flex-row items-center px-5">
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#8290A3"
                    keyboardType={keyboardType}
                    autoCapitalize={autoCapitalize}
                    autoCorrect={false}
                    maxLength={maxLength}
                    editable={!processing}
                    blurOnSubmit={false}
                    selectTextOnFocus={false}
                    underlineColorAndroid="transparent"
                    className="flex-1 text-[#172033] text-[16px] font-medium p-0"
                />
            </View>
        </View>
    );
};

export default function BankTransferModal({
    visible,
    onClose,
    onProceed,
    account = {},
    api,
    initialBeneficiaryName = "",
    initialAccountNumber = "",
    initialIfsc = "",
    initialAmount = "",
    initialMode = "IMPS",
}) {
    const [stage, setStage] = useState("form");

    const [transferMode, setTransferMode] = useState(initialMode);
    const [beneficiaryName, setBeneficiaryName] = useState(
        initialBeneficiaryName
    );
    const [accountNumber, setAccountNumber] = useState(
        initialAccountNumber
    );
    const [ifsc, setIfsc] = useState(initialIfsc);
    const [amount, setAmount] = useState(initialAmount);

    const [processing, setProcessing] = useState(false);
    const [transaction, setTransaction] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    // Reset modal when opened
    useEffect(() => {
        if (!visible) return;

        setStage("form");
        setTransferMode(initialMode);
        setBeneficiaryName(initialBeneficiaryName);
        setAccountNumber(initialAccountNumber);
        setIfsc(initialIfsc);
        setAmount(initialAmount);
        setProcessing(false);
        setTransaction(null);
        setErrorMessage("");
    }, [
        visible,
        initialMode,
        initialBeneficiaryName,
        initialAccountNumber,
        initialIfsc,
        initialAmount,
    ]);

    const handleClose = () => {
        if (processing) return;

        setStage("form");
        setTransaction(null);
        setErrorMessage("");
        onClose?.();
    };

    // Amount formatter
    const handleAmountChange = (value) => {
        const cleaned = value.replace(/[^0-9.]/g, "");
        const parts = cleaned.split(".");

        if (parts.length > 2) return;

        setAmount(
            parts.length === 2
                ? `${parts[0]}.${parts[1].slice(0, 2)}`
                : cleaned
        );

        setErrorMessage("");
    };

    // Validate transfer details
    const validateForm = () => {
        const cleanName = beneficiaryName.trim();
        const cleanAccount = accountNumber.trim();
        const cleanIfsc = ifsc.trim().toUpperCase();
        const numericAmount = Number(amount);

        if (!cleanName) {
            Alert.alert(
                "Beneficiary Required",
                "Enter the beneficiary name."
            );
            return false;
        }

        if (!/^\d{9,20}$/.test(cleanAccount)) {
            Alert.alert(
                "Invalid Account Number",
                "Enter a valid bank account number."
            );
            return false;
        }

        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
            Alert.alert(
                "Invalid IFSC Code",
                "Enter a valid 11-character IFSC code."
            );
            return false;
        }

        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            Alert.alert(
                "Invalid Amount",
                "Enter a valid transfer amount."
            );
            return false;
        }

        if (!account?.id && !account?.account_id) {
            Alert.alert(
                "Account Unavailable",
                "Your debit account could not be identified. Refresh your account and try again."
            );
            return false;
        }

        if (!api) {
            Alert.alert(
                "Connection Error",
                "The payment API is unavailable."
            );
            return false;
        }

        return true;
    };

    // Save beneficiary and submit transfer directly
    const handleProceed = async () => {
        if (processing || !validateForm()) return;

        setProcessing(true);
        setErrorMessage("");

        try {
            console.log("BANK TRANSFER: Saving beneficiary...");

            // STEP 1: Save beneficiary
            const beneficiaryResponse = await api.post(
                "/api/bank-transfer/beneficiaries",
                {
                    beneficiary_name: beneficiaryName.trim(),
                    account_number: accountNumber.trim(),
                    ifsc_code: ifsc.trim().toUpperCase(),
                }
            );

            console.log(
                "BENEFICIARY RESPONSE:",
                beneficiaryResponse.data
            );

            const beneficiaryResult = unwrap(beneficiaryResponse);

            const beneficiary =
                beneficiaryResult.beneficiary ??
                beneficiaryResult.data?.beneficiary ??
                beneficiaryResult;

            let beneficiaryId = beneficiary?.id;

            // STEP 2: Find beneficiary if ID was not returned
            if (!beneficiaryId) {
                console.log("Fetching saved beneficiaries...");

                const listResponse = await api.get(
                    "/api/bank-transfer/beneficiaries"
                );

                const listResult = unwrap(listResponse);

                const list =
                    listResult.beneficiaries ??
                    listResult.data?.beneficiaries ??
                    listResult.data ??
                    [];

                const match = (Array.isArray(list) ? list : []).find(
                    (item) =>
                        String(item.account_number) ===
                            accountNumber.trim() &&
                        String(item.ifsc_code).toUpperCase() ===
                            ifsc.trim().toUpperCase()
                );

                beneficiaryId = match?.id;
            }

            if (!beneficiaryId) {
                throw new Error(
                    "The beneficiary could not be saved. Please try again."
                );
            }

            // STEP 3: Submit transfer directly without MPIN
            console.log("BANK TRANSFER: Submitting payment...");

            const response = await api.post(
                "/api/bank-transfer/direct-send",
                {
                    account_id: account?.id ?? account?.account_id,
                    beneficiary_id: beneficiaryId,
                    amount: Number(amount),
                    transfer_mode: transferMode,
                    description: null,
                }
            );

            console.log(
                "BANK TRANSFER RESPONSE:",
                response.data
            );

            const result = unwrap(response);
            const createdTransaction = getTransaction(result);

            if (
                !createdTransaction ||
                (
                    !createdTransaction.reference &&
                    !createdTransaction.id
                )
            ) {
                throw new Error(
                    "Laravel did not return a valid transaction receipt."
                );
            }

            // STEP 4: Prepare receipt
            const completedTransaction = {
                ...createdTransaction,

                beneficiary_name:
                    createdTransaction.beneficiary_name ||
                    beneficiaryName.trim(),

                beneficiary_account_number:
                    createdTransaction.beneficiary_account_number ||
                    accountNumber.trim(),

                beneficiary_ifsc:
                    createdTransaction.beneficiary_ifsc ||
                    ifsc.trim().toUpperCase(),

                amount:
                    createdTransaction.amount ?? Number(amount),

                transfer_mode:
                    createdTransaction.transfer_mode || transferMode,

                status:
                    createdTransaction.status || "under_processing",

                reference:
                    createdTransaction.reference ||
                    `TRANSFER-${createdTransaction.id}`,

                currency:
                    createdTransaction.currency ||
                    account?.currency ||
                    "INR",
            };

            // STEP 5: Display receipt modal
            setTransaction(completedTransaction);
            setStage("receipt");

            onProceed?.({
                ...result,
                transaction: completedTransaction,
            });

        } catch (error) {
            console.log(
                "BANK TRANSFER ERROR:",
                error.response?.status,
                error.response?.data || error.message
            );

            const message =
                error.response?.data?.message ||
                error.message ||
                "Your transfer could not be completed.";

            setErrorMessage(message);

            Alert.alert(
                "Transfer Failed",
                message
            );

        } finally {
            setProcessing(false);
        }
    };

    // Bank and account details
    const bankName =
        account?.bank_name ||
        account?.bank?.name ||
        "YES BANK";

    const accountLastFour = String(
        account?.account_number || account?.number || ""
    ).slice(-4);

    // Receipt status
    const receiptStatus = String(
        transaction?.status || "under_processing"
    ).toLowerCase();

    const isUnderProcessing = [
        "under_processing",
        "pending",
        "processing",
    ].includes(receiptStatus);

    const isSuccessful = [
        "completed",
        "success",
        "successful",
    ].includes(receiptStatus);

    const receiptDate = transaction?.created_at
        ? new Date(transaction.created_at).toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
          })
        : `Today, ${new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
          })}`;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={handleClose}
        >
            <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle="light-content"
            />

            <View className="flex-1 bg-black/60 justify-center">
                <Pressable
                    onPress={handleClose}
                    className="absolute top-0 left-0 right-0 bottom-0"
                />

                <KeyboardAvoidingView
                    behavior={
                        Platform.OS === "ios" ? "padding" : undefined
                    }
                    className="w-full"
                >
                    <View className="bg-white rounded-[32px] w-full max-h-[92%] overflow-hidden">

                        {/* =====================================
                            TRANSFER RECEIPT
                        ====================================== */}

                        {stage === "receipt" ? (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="always"
                                contentContainerStyle={{
                                    paddingHorizontal: 36,
                                    paddingTop: 32,
                                    paddingBottom: 35,
                                }}
                            >
                                <View className="items-center">
                                    <View className="flex-row items-center justify-center mb-5">
                                        <Check
                                            size={36}
                                            color="#D71945"
                                            strokeWidth={3.5}
                                        />

                                        <Text className="text-[#1834D8] text-[27px] font-extrabold ml-1">
                                            {bankName.toUpperCase()}
                                        </Text>
                                    </View>

                                    <View className="w-[90px] h-[90px] rounded-full bg-[#FFF2C9] items-center justify-center">
                                        <Hourglass
                                            size={44}
                                            color="#D97706"
                                            strokeWidth={2.5}
                                        />
                                    </View>

                                    <Text className="text-[#C65B00] text-[19px] font-extrabold mt-5 text-center">
                                        {isUnderProcessing
                                            ? "Payment Under Processing"
                                            : isSuccessful
                                            ? "Payment Successful"
                                            : "Transfer Status"}
                                    </Text>

                                    <Text className="text-[#64748B] text-[14px] mt-1 text-center">
                                        {bankName}{" "}
                                        {transaction?.transfer_mode || transferMode}{" "}
                                        Transfer Initiated
                                    </Text>

                                    <Text className="text-[#003568] text-[35px] font-extrabold mt-7">
                                        {money(
                                            transaction?.amount ?? amount,
                                            transaction?.currency ||
                                                account?.currency
                                        )}
                                    </Text>

                                    <Text className="text-[#263449] text-[17px] font-semibold mt-1">
                                        Transfer to{" "}
                                        {transaction?.beneficiary_name ||
                                            beneficiaryName}
                                    </Text>
                                </View>

                                <View className="border-t border-[#D9E0E9] mt-8 mb-7" />

                                {[
                                    [
                                        "Status",
                                        String(receiptStatus).replaceAll("_", " ").toUpperCase(),
                                        true,
                                    ],
                                    [
                                        "Reference / UTR",
                                        transaction?.reference || "Pending",
                                    ],
                                    [
                                        "Date & Time",
                                        receiptDate,
                                    ],
                                    [
                                        "Payment Mode",
                                        transaction?.transfer_mode ||
                                            transferMode,
                                    ],
                                    [
                                        "Debited Account",
                                        `${bankName} •••• ${
                                            accountLastFour || "----"
                                        }`,
                                    ],
                                ].map(([label, value, highlight]) => (
                                    <View
                                        key={label}
                                        className="flex-row items-start justify-between mb-5"
                                    >
                                        <Text className="text-[#64748B] text-[14px]">
                                            {label}
                                        </Text>

                                        <Text
                                            className={`text-[14px] font-semibold text-right flex-1 ml-3 ${
                                                highlight
                                                    ? isSuccessful
                                                        ? "text-[#009B70]"
                                                        : "text-[#C65B00]"
                                                    : "text-[#263449]"
                                            }`}
                                        >
                                            {value}
                                        </Text>
                                    </View>
                                ))}

                                <View className="border border-[#FFD85E] bg-[#FFFBEB] rounded-[18px] p-4 mt-3">
                                    <View className="flex-row items-start">
                                        <View className="w-9 h-9 rounded-full bg-[#FFF0C2] items-center justify-center mr-3">
                                            <Clock
                                                size={20}
                                                color="#E58A00"
                                            />
                                        </View>

                                        <View className="flex-1">
                                            <Text className="text-[#92400E] text-[14px] font-extrabold">
                                                {isUnderProcessing
                                                    ? "Transfer Under Processing"
                                                    : isSuccessful
                                                    ? "Transfer Successful"
                                                    : "Transfer Status"}
                                            </Text>

                                            <Text className="text-[#92400E] text-[13px] leading-[20px] mt-2">
                                                {isUnderProcessing
                                                    ? "Your transfer request has been submitted and is awaiting processing. Keep your reference number for tracking. The final settlement time depends on the bank and payment network."
                                                    : isSuccessful
                                                    ? "Your transfer has been successfully processed. Keep your reference number for your records."
                                                    : "Check the transaction status with your bank using the reference number above."}
                                            </Text>

                                            <Text className="text-[#009B70] text-[12px] font-bold leading-[20px] mt-2">
                                                Your transaction reference is saved for tracking.
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    activeOpacity={0.85}
                                    onPress={handleClose}
                                    className="h-[55px] bg-[#003568] rounded-[15px] items-center justify-center mt-6"
                                >
                                    <Text className="text-white text-[16px] font-extrabold">
                                        Done
                                    </Text>
                                </TouchableOpacity>
                            </ScrollView>
                        ) : (

                            /* =====================================
                               BANK TRANSFER FORM
                            ====================================== */

                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="always"
                                keyboardDismissMode="none"
                                contentContainerStyle={{
                                    paddingHorizontal: 30,
                                    paddingTop: 30,
                                    paddingBottom: 32,
                                }}
                            >
                                <View className="flex-row items-center justify-between mb-7">
                                    <View className="flex-row items-center flex-1">
                                        <View className="w-[53px] h-[53px] rounded-full bg-[#E8EFF7] items-center justify-center">
                                            <Landmark
                                                size={27}
                                                color="#003568"
                                                fill="#003568"
                                                strokeWidth={1.8}
                                            />
                                        </View>

                                        <Text className="text-[#092D50] text-[21px] font-extrabold ml-4">
                                            Bank Transfer
                                        </Text>
                                    </View>

                                    <TouchableOpacity
                                        onPress={handleClose}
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

                                {/* Transfer modes */}
                                <View className="flex-row items-center mb-7">
                                    {TRANSFER_MODES.map((mode, index) => {
                                        const selected =
                                            transferMode === mode.id;

                                        return (
                                            <TouchableOpacity
                                                key={mode.id}
                                                activeOpacity={0.8}
                                                disabled={processing}
                                                onPress={() =>
                                                    setTransferMode(mode.id)
                                                }
                                                className={`flex-1 h-[43px] rounded-[13px] items-center justify-center border-2 ${
                                                    selected
                                                        ? "bg-[#003568] border-[#003568]"
                                                        : "bg-[#F8FAFC] border-[#D4DAE2]"
                                                } ${
                                                    index !== 2 ? "mr-2" : ""
                                                }`}
                                            >
                                                <Text
                                                    numberOfLines={1}
                                                    adjustsFontSizeToFit
                                                    className={`text-[12px] font-bold ${
                                                        selected
                                                            ? "text-white"
                                                            : "text-[#344054]"
                                                    }`}
                                                >
                                                    {mode.title}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                {/* Beneficiary name */}
                                <FloatingInput
                                    processing={processing}
                                    label="Beneficiary Name"
                                    value={beneficiaryName}
                                    onChangeText={setBeneficiaryName}
                                    placeholder="Enter beneficiary name"
                                    autoCapitalize="words"
                                />

                                {/* Account number */}
                                <FloatingInput
                                    processing={processing}
                                    label="Account Number"
                                    value={accountNumber}
                                    onChangeText={setAccountNumber}
                                    placeholder="Enter account number"
                                    keyboardType="number-pad"
                                    autoCapitalize="none"
                                    maxLength={20}
                                />

                                {/* IFSC */}
                                <FloatingInput
                                    processing={processing}
                                    label="IFSC Code"
                                    value={ifsc}
                                    onChangeText={(value) =>
                                        setIfsc(value.toUpperCase())
                                    }
                                    placeholder="Enter IFSC code"
                                    maxLength={11}
                                />

                                {/* Amount */}
                                <FloatingInput
                                    processing={processing}
                                    label="Amount"
                                    value={amount}
                                    onChangeText={handleAmountChange}
                                    placeholder="Enter amount"
                                    keyboardType="decimal-pad"
                                    autoCapitalize="none"
                                />

                                {!!errorMessage && (
                                    <Text className="text-red-600 text-[12px] mb-4">
                                        {errorMessage}
                                    </Text>
                                )}

                                {/* Proceed */}
                                <TouchableOpacity
                                    activeOpacity={0.85}
                                    disabled={processing}
                                    onPress={handleProceed}
                                    className="h-[70px] bg-[#003568] rounded-[18px] items-center justify-center mt-1"
                                >
                                    {processing ? (
                                        <View className="flex-row items-center">
                                            <ActivityIndicator color="#FFFFFF" />

                                            <Text className="text-white text-[15px] font-bold ml-3">
                                                Processing Transfer...
                                            </Text>
                                        </View>
                                    ) : (
                                        <Text className="text-white text-[16px] font-extrabold text-center px-2">
                                            Proceed •{" "}
                                            {money(
                                                amount,
                                                account?.currency || "INR"
                                            )}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </ScrollView>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
}
