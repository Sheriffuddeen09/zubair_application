
import { useCallback, useEffect, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    ArrowLeft,
    ArrowRight,
    Check,
    Clock,
    LockKeyhole,
    Plus,
    Send,
    ShieldCheck,
    UserRoundPlus,
    X,
} from "lucide-react-native";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatMoney = (amount, currency = "INR") => {
    const value = Number(amount ?? 0);

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            minimumFractionDigits: 2,
        }).format(Number.isFinite(value) ? value : 0);
    } catch {
        return `${currency} ${value.toFixed(2)}`;
    }
};

const maskAccount = (number = "") => {
    const digits = String(number);

    if (!digits) return "Account unavailable";

    return `•••• ${digits.slice(-4)}`;
};

const getErrorMessage = (error) => {
    const errors = error?.response?.data?.errors;

    if (errors) {
        const first = Object.values(errors)[0];

        if (Array.isArray(first)) {
            return first[0];
        }
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        "Something went wrong. Please try again."
    );
};

const getResponseData = (response) => {
    return response?.data?.data ?? response?.data ?? {};
};

// --------------------------------------------------
// REUSABLE BUTTON
// --------------------------------------------------

const PrimaryButton = ({
    title,
    onPress,
    loading = false,
    disabled = false,
    icon,
}) => (
    <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        disabled={disabled || loading}
        className={`h-[68px] rounded-[18px] bg-[#063B78] flex-row items-center justify-center ${
            disabled || loading ? "opacity-60" : ""
        }`}
    >
        {loading ? (
            <ActivityIndicator color="#FFFFFF" />
        ) : (
            <>
                {icon}

                <Text className="text-white text-[15px] font-bold ml-3">
                    {title}
                </Text>
            </>
        )}
    </TouchableOpacity>
);

// --------------------------------------------------
// REUSABLE INPUT
// --------------------------------------------------

const Field = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = "default",
    secureTextEntry = false,
    maxLength,
}) => (
    <View className="mb-5">
        {!!label && (
            <Text className="text-black text-[12px] font-semibold mb-2">
                {label}
            </Text>
        )}

        <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor="#91A2BB"
            keyboardType={keyboardType}
            secureTextEntry={secureTextEntry}
            maxLength={maxLength}
            autoCapitalize="none"
            className="h-[66px] border-2 border-[#9AABC5] rounded-[17px] px-5 text-[16px] text-[#172033] bg-white"
        />
    </View>
);

// --------------------------------------------------
// SECTION LABEL
// --------------------------------------------------

const SectionLabel = ({ children }) => (
    <Text className="text-[#243247] font-bold text-[14px] mb-3">
        {children}
    </Text>
);

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function SendMoneyModal({
    visible,
    onClose,
    api,
    account: initialAccount = {},
    onProceed,
    onPaymentComplete,
}) {
    // --------------------------------------------------
    // STATES
    // --------------------------------------------------

    const [step, setStep] = useState("transfer");

    const [payeeMode, setPayeeMode] = useState("saved");

    const [account, setAccount] = useState(initialAccount || {});

    const [beneficiaries, setBeneficiaries] = useState([]);

    const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);

    const [beneficiaryName, setBeneficiaryName] = useState("");

    const [beneficiaryAccount, setBeneficiaryAccount] = useState("");

    const [beneficiaryIfsc, setBeneficiaryIfsc] = useState("");

    const [amount, setAmount] = useState("2500");

    const [transferMode, setTransferMode] = useState("IMPS");

    const [description, setDescription] = useState("Personal Transfer");

    const [mpin, setMpin] = useState("");

    const [confirmMpin, setConfirmMpin] = useState("");

    const [hasMpin, setHasMpin] = useState(true);

    const [loadingAccount, setLoadingAccount] = useState(false);

    const [loadingBeneficiaries, setLoadingBeneficiaries] = useState(false);

    const [savingBeneficiary, setSavingBeneficiary] = useState(false);

    const [creatingMpin, setCreatingMpin] = useState(false);

    const [transferring, setTransferring] = useState(false);

    const [receipt, setReceipt] = useState(null);

    const [errorMessage, setErrorMessage] = useState("");

    // --------------------------------------------------
    // FETCH ACCOUNT
    // --------------------------------------------------

    const fetchAccount = useCallback(async () => {
        if (!api) return;

        try {
            setLoadingAccount(true);

            const response = await api.get("/api/home");

            const result = getResponseData(response);

            if (result?.account) {
                setAccount(result.account);
            }
        } catch (error) {
            console.log(
                "Send Money account error:",
                error.response?.data || error.message
            );
        } finally {
            setLoadingAccount(false);
        }
    }, [api]);

    // --------------------------------------------------
    // FETCH BENEFICIARIES
    // --------------------------------------------------

    const fetchBeneficiaries = useCallback(async () => {
        if (!api) return;

        try {
            setLoadingBeneficiaries(true);
            setErrorMessage("");

            const response = await api.get(
                "/api/bank-transfer/beneficiaries"
            );

            const result = getResponseData(response);

            setBeneficiaries(
                Array.isArray(result.beneficiaries)
                    ? result.beneficiaries
                    : []
            );
        } catch (error) {
            console.log(
                "Beneficiaries error:",
                error.response?.data || error.message
            );

            setErrorMessage(getErrorMessage(error));
        } finally {
            setLoadingBeneficiaries(false);
        }
    }, [api]);

    // --------------------------------------------------
    // CHECK MPIN STATUS
    // --------------------------------------------------

    const checkMpinStatus = useCallback(async () => {
        if (!api) return;

        try {
            const response = await api.get(
                "/api/bank-transfer/mpin/status"
            );

            const result = getResponseData(response);

            setHasMpin(Boolean(result.has_mpin));
        } catch (error) {
            console.log(
                "MPIN status error:",
                error.response?.data || error.message
            );
        }
    }, [api]);

    // --------------------------------------------------
    // INITIALIZE MODAL
    // --------------------------------------------------

    useEffect(() => {
        if (!visible) return;

        setStep("transfer");
        setPayeeMode("saved");

        setSelectedBeneficiary(null);

        setBeneficiaryName("");
        setBeneficiaryAccount("");
        setBeneficiaryIfsc("");

        setAmount("2500");
        setTransferMode("IMPS");
        setDescription("Personal Transfer");

        setMpin("");
        setConfirmMpin("");

        setReceipt(null);
        setErrorMessage("");

        setAccount(initialAccount || {});

        fetchAccount();
        fetchBeneficiaries();
        checkMpinStatus();
    }, [
        visible,
        fetchAccount,
        fetchBeneficiaries,
        checkMpinStatus,
    ]);

    // --------------------------------------------------
    // ACCOUNT VALUES
    // --------------------------------------------------

    const currency = account?.currency || "INR";

    const accountBalance = Number(account?.balance || 0);

    const accountNumber = account?.account_number || "";

    const accountType = account?.account_type || "Savings A/c";

    const accountIfsc = account?.ifsc_code || "";

    const formattedAmount = formatMoney(amount, currency);

    // --------------------------------------------------
    // SAVE BENEFICIARY
    // --------------------------------------------------

    const handleSaveBeneficiary = async () => {
        if (!api) {
            Alert.alert("Error", "API connection is unavailable.");
            return;
        }

        if (!beneficiaryName.trim()) {
            Alert.alert(
                "Required",
                "Enter the beneficiary full name."
            );
            return;
        }

        if (!/^\d{9,20}$/.test(beneficiaryAccount.trim())) {
            Alert.alert(
                "Invalid Account",
                "Enter a bank account number containing 9–20 digits."
            );
            return;
        }

        const normalizedIfsc = beneficiaryIfsc.trim().toUpperCase();

        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(normalizedIfsc)) {
            Alert.alert(
                "Invalid IFSC",
                "Enter a valid 11-character IFSC code."
            );
            return;
        }

        try {
            setSavingBeneficiary(true);
            setErrorMessage("");

            const response = await api.post(
                "/api/bank-transfer/beneficiaries",
                {
                    beneficiary_name: beneficiaryName.trim(),
                    account_number: beneficiaryAccount.trim(),
                    ifsc_code: normalizedIfsc,
                }
            );

            const result = getResponseData(response);

            const saved = result.beneficiary;

            if (!saved?.id) {
                throw new Error(
                    "The server did not return the saved beneficiary."
                );
            }

            setBeneficiaries((previous) => {
                const exists = previous.some(
                    (item) => item.id === saved.id
                );

                if (exists) {
                    return previous.map((item) =>
                        item.id === saved.id ? saved : item
                    );
                }

                return [saved, ...previous];
            });

            setSelectedBeneficiary(saved);

            setBeneficiaryName("");
            setBeneficiaryAccount("");
            setBeneficiaryIfsc("");

            setPayeeMode("saved");

            Alert.alert(
                "Beneficiary Saved",
                "Your beneficiary has been saved successfully."
            );
        } catch (error) {
            Alert.alert(
                "Unable to Save",
                getErrorMessage(error)
            );
        } finally {
            setSavingBeneficiary(false);
        }
    };

    // --------------------------------------------------
    // SELECT BENEFICIARY
    // --------------------------------------------------

    const handleSelectBeneficiary = (beneficiary) => {
        setSelectedBeneficiary(beneficiary);
        setErrorMessage("");
    };

    // --------------------------------------------------
    // REVIEW VALIDATION
    // --------------------------------------------------

    const handleReview = () => {
        const numericAmount = Number(amount);

        if (!selectedBeneficiary?.id) {
            Alert.alert(
                "Select Beneficiary",
                "Please select a saved beneficiary first."
            );
            return;
        }

        if (
            !Number.isFinite(numericAmount) ||
            numericAmount <= 0
        ) {
            Alert.alert(
                "Invalid Amount",
                "Enter a valid transfer amount."
            );
            return;
        }

        if (numericAmount > accountBalance) {
            Alert.alert(
                "Insufficient Balance",
                "Your account balance is not sufficient for this transfer."
            );
            return;
        }

        if (
            account?.status &&
            String(account.status).toLowerCase() !== "active"
        ) {
            Alert.alert(
                "Account Unavailable",
                "Your account is not active."
            );
            return;
        }

        setErrorMessage("");
        setMpin("");
        setConfirmMpin("");
        setStep("review");
    };

    // --------------------------------------------------
    // CREATE MPIN
    // --------------------------------------------------

    const handleCreateMpin = async () => {
        if (!api) {
            Alert.alert("Error", "API connection is unavailable.");
            return;
        }

        if (!/^\d{4}$/.test(mpin)) {
            Alert.alert(
                "Invalid MPIN",
                "Enter a 4-digit MPIN."
            );
            return;
        }

        if (mpin !== confirmMpin) {
            Alert.alert(
                "MPIN Mismatch",
                "Your MPIN entries do not match."
            );
            return;
        }

        try {
            setCreatingMpin(true);

            await api.post("/api/bank-transfer/mpin", {
                mpin,
                mpin_confirmation: confirmMpin,
            });

            setHasMpin(true);
            setMpin("");
            setConfirmMpin("");

            Alert.alert(
                "MPIN Created",
                "Your transfer MPIN has been created. Enter it to authorize your transfer."
            );
        } catch (error) {
            Alert.alert(
                "MPIN Error",
                getErrorMessage(error)
            );
        } finally {
            setCreatingMpin(false);
        }
    };

    // --------------------------------------------------
    // AUTHORIZE AND TRANSFER
    // --------------------------------------------------

    const handleTransfer = async () => {
        if (!api) {
            Alert.alert("Error", "API connection is unavailable.");
            return;
        }

        if (!/^\d{4}$/.test(mpin)) {
            Alert.alert(
                "Invalid MPIN",
                "Enter your 4-digit MPIN."
            );
            return;
        }

        if (!selectedBeneficiary?.id) {
            Alert.alert(
                "Beneficiary Missing",
                "Select a beneficiary."
            );
            return;
        }

        try {
            setTransferring(true);
            setErrorMessage("");

            const response = await api.post(
                "/api/bank-transfer/send",
                {
                    beneficiary_id: selectedBeneficiary.id,
                    amount: Number(amount),
                    transfer_mode: transferMode,
                    mpin,
                    description: description.trim() || null,
                }
            );

            const result = getResponseData(response);

            if (!result.success || !result.transaction) {
                throw new Error(
                    result.message ||
                    "Transfer could not be completed."
                );
            }

            const transactionReceipt = {
                ...result.transaction,
                account: result.account || account,
                beneficiary: selectedBeneficiary,
            };

            setReceipt(transactionReceipt);

            if (result.account) {
                setAccount(result.account);
            }

            setStep("receipt");

            onProceed?.(result);
            onPaymentComplete?.(result);
        } catch (error) {
            console.log(
                "Send Money transfer error:",
                error.response?.data || error.message
            );

            Alert.alert(
                "Transfer Failed",
                getErrorMessage(error)
            );
        } finally {
            setTransferring(false);
        }
    };

    // --------------------------------------------------
    // CLOSE MODAL
    // --------------------------------------------------

    const handleClose = () => {
        setStep("transfer");
        setPayeeMode("saved");

        setSelectedBeneficiary(null);

        setMpin("");
        setConfirmMpin("");

        setReceipt(null);
        setErrorMessage("");

        onClose?.();
    };

    // --------------------------------------------------
    // GO BACK
    // --------------------------------------------------

    const goBack = () => {
        if (step === "review") {
            setMpin("");
            setConfirmMpin("");
            setStep("transfer");
        }
    };

    // --------------------------------------------------
    // HEADER
    // --------------------------------------------------

    const renderHeader = () => {
        if (step === "review") {
            return (
                <View className="flex-row items-center mb-7">
                    <TouchableOpacity
                        onPress={goBack}
                        className="mr-4"
                    >
                        <ArrowLeft
                            size={27}
                            color="#063B78"
                        />
                    </TouchableOpacity>

                    <Text className="text-[#062B50] text-[21px] font-bold">
                        Review & Authorize
                    </Text>
                </View>
            );
        }

        if (step === "receipt") {
            return null;
        }

        return (
            <View className="flex-row items-center justify-between mb-6">
                <View className="flex-row items-center">
                    <View className="w-[55px] h-[55px] rounded-full bg-[#E9EFF7] items-center justify-center">
                        <Send size={26} color="#063B78" />
                    </View>

                    <View className="ml-4">
                        <Text className="text-[#062B50] text-[21px] font-bold">
                            Send Money
                        </Text>

                        <Text className="text-green-700 text-[12px] font-semibold mt-1">
                            IMPS • NEFT • RTGS
                        </Text>
                    </View>
                </View>

                <TouchableOpacity onPress={handleClose}>
                    <X size={28} color="#64748B" />
                </TouchableOpacity>
            </View>
        );
    };

    // --------------------------------------------------
    // ACCOUNT INFORMATION
    // --------------------------------------------------

    const renderAccountInformation = () => (
        <View className="border-2 border-[#DFE7F1] bg-[#F8FAFC] rounded-[21px] p-5 mb-6">
            <Text className="text-[#657995] text-[12px] font-semibold">
                Debiting Account
            </Text>

            <View className="flex-row justify-between items-center mt-2">
                <Text className="text-[#102C4B] text-[15px] font-bold flex-1">
                    {accountType} {maskAccount(accountNumber)}
                </Text>

                <View className="bg-[#063B78] px-3 py-2 rounded-lg">
                    <Text className="text-white text-[10px] font-bold">
                        PRIMARY
                    </Text>
                </View>
            </View>

            <Text className="text-green-700 text-[14px] font-bold mt-3">
                Available: {formatMoney(accountBalance, currency)}
            </Text>

            {!!accountIfsc && (
                <Text className="text-[#64748B] text-[12px] mt-2">
                    IFSC: {accountIfsc}
                </Text>
            )}

            {loadingAccount && (
                <ActivityIndicator
                    color="#063B78"
                    size="small"
                    style={{
                        marginTop: 10,
                        alignSelf: "flex-start",
                    }}
                />
            )}
        </View>
    );

    // --------------------------------------------------
    // SAVED / NEW PAYEE TOGGLE
    // --------------------------------------------------

    const renderPayeeToggle = () => (
        <View className="flex-row bg-[#EEF3F8] rounded-[17px] p-1 mb-6">
            <TouchableOpacity
                onPress={() => {
                    setPayeeMode("saved");
                    setErrorMessage("");
                }}
                className={`flex-1 py-4 rounded-[14px] items-center ${
                    payeeMode === "saved" ? "bg-white" : ""
                }`}
            >
                <Text
                    className={`font-bold text-[13px] ${
                        payeeMode === "saved"
                            ? "text-[#063B78]"
                            : "text-black"
                    }`}
                >
                    Saved Payees
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => {
                    setPayeeMode("new");
                    setSelectedBeneficiary(null);
                    setErrorMessage("");
                }}
                className={`flex-1 py-4 rounded-[14px] items-center ${
                    payeeMode === "new" ? "bg-white" : ""
                }`}
            >
                <Text
                    className={`font-bold text-[13px] ${
                        payeeMode === "new"
                            ? "text-[#063B78]"
                            : "text-black"
                    }`}
                >
                    + New Payee
                </Text>
            </TouchableOpacity>
        </View>
    );

    // --------------------------------------------------
    // SAVED PAYEES
    // --------------------------------------------------

    const renderSavedPayees = () => (
        <View className="mb-6">
            {loadingBeneficiaries ? (
                <View className="py-12 items-center">
                    <ActivityIndicator
                        size="large"
                        color="#063B78"
                    />

                    <Text className="text-gray-500 mt-3">
                        Loading saved beneficiaries...
                    </Text>
                </View>
            ) : beneficiaries.length === 0 ? (
                <View className="border-2 border-[#DFE7F1] bg-[#F8FAFC] rounded-[21px] p-6 items-center">
                    <View className="w-[60px] h-[60px] bg-[#E7EDF5] rounded-full items-center justify-center mb-4">
                        <UserRoundPlus
                            size={30}
                            color="#063B78"
                        />
                    </View>

                    <Text className="text-[#102C4B] text-[16px] font-bold">
                        No Saved Beneficiaries
                    </Text>

                    <Text className="text-black text-[13px] text-center mt-2 leading-5">
                        Add a new beneficiary to see them here for quick transfers.
                    </Text>

                    <TouchableOpacity
                        onPress={() => setPayeeMode("new")}
                        className="mt-6 border-2 border-[#063B78] rounded-[15px] px-6 py-4 flex-row items-center"
                    >
                        <Plus size={20} color="#063B78" />

                        <Text className="text-[#063B78] font-bold ml-2">
                            Add New Beneficiary
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View>
                    {beneficiaries.map((item) => {
                        const selected =
                            selectedBeneficiary?.id === item.id;

                        return (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={0.8}
                                onPress={() =>
                                    handleSelectBeneficiary(item)
                                }
                                className={`border-2 rounded-[17px] p-4 mb-3 flex-row items-center ${
                                    selected
                                        ? "border-[#063B78] bg-[#EDF4FC]"
                                        : "border-[#DFE7F1] bg-[#F8FAFC]"
                                }`}
                            >
                                <View className="w-12 h-12 rounded-full bg-[#E7EDF5] items-center justify-center">
                                    <Text className="text-[#063B78] font-bold text-[18px]">
                                        {String(
                                            item.beneficiary_name || "B"
                                        )
                                            .charAt(0)
                                            .toUpperCase()}
                                    </Text>
                                </View>

                                <View className="flex-1 ml-3">
                                    <Text className="text-[#102C4B] font-bold text-[15px]">
                                        {item.beneficiary_name}
                                    </Text>

                                    <Text className="text-black text-[12px] mt-1">
                                        {maskAccount(item.account_number)}
                                    </Text>

                                    <Text className="text-black text-[11px] mt-1">
                                        IFSC: {item.ifsc_code}
                                    </Text>
                                </View>

                                <View
                                    className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                                        selected
                                            ? "border-[#063B78] bg-[#063B78]"
                                            : "border-gray-300"
                                    }`}
                                >
                                    {selected && (
                                        <Check
                                            size={15}
                                            color="#FFFFFF"
                                        />
                                    )}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            )}

            {!!selectedBeneficiary && (
                <View className="bg-green-50 border border-green-200 rounded-xl p-3 mt-1">
                    <Text className="text-green-800 font-semibold text-[13px]">
                        Selected: {selectedBeneficiary.beneficiary_name}
                    </Text>
                </View>
            )}
        </View>
    );

    // --------------------------------------------------
    // NEW PAYEE FORM
    // --------------------------------------------------

    const renderNewPayee = () => (
        <View className="mb-6">
            <SectionLabel>Beneficiary Information</SectionLabel>

            <Field
                label="Beneficiary Full Name"
                value={beneficiaryName}
                onChangeText={setBeneficiaryName}
                placeholder="Enter full name"
            />

            <Field
                label="Bank Account Number"
                value={beneficiaryAccount}
                onChangeText={(value) =>
                    setBeneficiaryAccount(
                        value.replace(/\D/g, "")
                    )
                }
                placeholder="Enter account number"
                keyboardType="number-pad"
                maxLength={20}
            />

            <Field
                label="IFSC Code"
                value={beneficiaryIfsc}
                onChangeText={(value) =>
                    setBeneficiaryIfsc(value.toUpperCase())
                }
                placeholder="YESB0000123"
                maxLength={11}
            />

            <TouchableOpacity
                onPress={handleSaveBeneficiary}
                disabled={savingBeneficiary}
                className="border-2 border-[#063B78] rounded-[17px] h-[60px] flex-row items-center justify-center"
            >
                {savingBeneficiary ? (
                    <ActivityIndicator color="#063B78" />
                ) : (
                    <>
                        <UserRoundPlus
                            size={20}
                            color="#063B78"
                        />

                        <Text className="text-[#063B78] font-bold ml-3">
                            Save Beneficiary
                        </Text>
                    </>
                )}
            </TouchableOpacity>
        </View>
    );

    // --------------------------------------------------
    // TRANSFER AMOUNT
    // --------------------------------------------------

    const renderTransferAmount = () => (
        <View className="mb-7">
            <SectionLabel>Transfer Amount</SectionLabel>

            <View className="h-[78px] border-2 border-[#9AABC5] rounded-[18px] flex-row items-center px-5">
                <Text className="text-[#063B78] text-[25px] font-bold mr-3">
                    {currency === "INR" ? "₹" : currency}
                </Text>

                <TextInput
                    value={amount}
                    onChangeText={(value) => {
                        if (/^\d*\.?\d{0,2}$/.test(value)) {
                            setAmount(value);
                        }
                    }}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#91A2BB"
                    className="flex-1 text-[#172033] text-[26px] font-bold"
                />
            </View>

            <View className="flex-row justify-between mt-4">
                {["500", "1000", "2500", "5000", "10000"].map(
                    (value) => {
                        const selected = amount === value;

                        return (
                            <TouchableOpacity
                                key={value}
                                onPress={() => setAmount(value)}
                                className={`border-2 rounded-xl px-2 py-3 ${
                                    selected
                                        ? "bg-[#EAF1F9] border-[#063B78]"
                                        : "border-[#D4DFEC] bg-white"
                                }`}
                            >
                                <Text
                                    className={`text-[11px] font-bold ${
                                        selected
                                            ? "text-[#063B78]"
                                            : "text-[#43536A]"
                                    }`}
                                >
                                    ₹{value}
                                </Text>
                            </TouchableOpacity>
                        );
                    }
                )}
            </View>
        </View>
    );

    // --------------------------------------------------
    // TRANSFER MODE
    // --------------------------------------------------

    const renderTransferMode = () => {
        const modes = [
            {
                id: "IMPS",
                subtitle: "Instant 24x7",
            },
            {
                id: "NEFT",
                subtitle: "Bank transfer",
            },
            {
                id: "RTGS",
                subtitle: "High value",
            },
        ];

        return (
            <View className="mb-7">
                <SectionLabel>Transfer Mode</SectionLabel>

                <View className="flex-row">
                    {modes.map((mode) => {
                        const selected = transferMode === mode.id;

                        return (
                            <TouchableOpacity
                                key={mode.id}
                                onPress={() =>
                                    setTransferMode(mode.id)
                                }
                                className={`flex-1 rounded-[17px] border-2 py-4 items-center mx-[3px] ${
                                    selected
                                        ? "border-[#063B78] bg-[#EAF1F9]"
                                        : "border-[#D4DFEC] bg-[#F8FAFC]"
                                }`}
                            >
                                <Text
                                    className={`font-bold text-[13px] ${
                                        selected
                                            ? "text-[#063B78]"
                                            : "text-[#26364B]"
                                    }`}
                                >
                                    {mode.id}
                                </Text>

                                <Text className="text-black text-[10px] mt-1">
                                    {mode.subtitle}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <View className="flex-row items-center mt-4">
                    <ShieldCheck
                        size={19}
                        color="#063B78"
                    />

                    <Text className="text-black text-[12px] ml-2 flex-1">
                        Secure bank transfer. Charges, if applicable, are determined by your bank.
                    </Text>
                </View>
            </View>
        );
    };

    // --------------------------------------------------
    // REMARKS
    // --------------------------------------------------

    const renderRemarks = () => (
        <View className="mb-5">
            <Text className="text-black text-[13px] font-semibold mb-2">
                Remarks / Purpose
            </Text>

            <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Personal Transfer"
                placeholderTextColor="#91A2BB"
                maxLength={150}
                multiline
                textAlignVertical="top"
                className="min-h-[45px] border-2 border-[#9AABC5] rounded-[18px] px-5 py-4 text-[16px] text-[#172033]"
            />
        </View>
    );

    // --------------------------------------------------
    // REVIEW SCREEN Secure
    // --------------------------------------------------

    const renderReview = () => (
        <>
            <View className="bg-[#F7F9FC] border-2 border-[#DFE7F1] rounded-[24px] p-5 mb-7">
                <Text className="text-black text-[13px]">
                    Transfer Amount
                </Text>

                <Text className="text-[#063B78] text-[32px] font-bold mt-2">
                    {formatMoney(amount, currency)}
                </Text>

                <View className="h-[1px] bg-[#DFE7F1] my-6" />

                {[
                    [
                        "To Payee",
                        selectedBeneficiary?.beneficiary_name,
                    ],
                    [
                        "Account Number",
                        maskAccount(selectedBeneficiary?.account_number),
                    ],
                    [
                        "IFSC Code",
                        selectedBeneficiary?.ifsc_code,
                    ],
                    [
                        "From",
                        `${accountType} ${maskAccount(accountNumber)}`,
                    ],
                    ["Transfer Mode", transferMode],
                    [
                        "Remarks",
                        description || "Personal Transfer",
                    ],
                    [
                        "Transfer Charges",
                        formatMoney(0, currency),
                    ],
                ].map(([label, value]) => (
                    <View
                        key={label}
                        className="flex-row items-start justify-between mb-4"
                    >
                        <Text className="text-black text-[12px] flex-1">
                            {label}
                        </Text>

                        <Text className="text-[#243247] text-[13px] font-semibold text-right flex-1">
                            {value || "—"}
                        </Text>
                    </View>
                ))}
            </View>

            {!hasMpin ? (
                <View className="mb-5">
                    <Text className="text-[#062B50] font-bold text-[16px] mb-4">
                        Create Transfer MPIN
                    </Text>

                    <Text className="text-black text-[12px] mb-4">
                        Create a secure 4-digit MPIN to authorize your transfers.
                    </Text>

                    <Field
                        label="New MPIN"
                        value={mpin}
                        onChangeText={(value) =>
                            setMpin(value.replace(/\D/g, ""))
                        }
                        placeholder="Enter 4-digit MPIN"
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                    />

                    <Field
                        label="Confirm MPIN"
                        value={confirmMpin}
                        onChangeText={(value) =>
                            setConfirmMpin(value.replace(/\D/g, ""))
                        }
                        placeholder="Confirm 4-digit MPIN"
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                    />

                    <PrimaryButton
                        title="Create MPIN"
                        onPress={handleCreateMpin}
                        loading={creatingMpin}
                        icon={
                            <LockKeyhole
                                size={20}
                                color="#FFFFFF"
                            />
                        }
                    />
                </View>
            ) : (
                <View>
                    <Text className="text-[#062B50] text-[14px] font-bold mb-3">
                        Enter 4-Digit MPIN / Authorization PIN
                    </Text>

                    <TextInput
                        value={mpin}
                        onChangeText={(value) =>
                            setMpin(value.replace(/\D/g, ""))
                        }
                        placeholder="••••"
                        placeholderTextColor="#91A2BB"
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                        className="h-[75px] border-2 border-[#9AABC5] rounded-[18px] px-6 text-[25px] tracking-[8px] text-[#172033] mb-7"
                    />

                    <PrimaryButton
                        title={`Authorize & Transfer ${formatMoney(
                            amount,
                            currency
                        )}`}
                        onPress={handleTransfer}
                        loading={transferring}
                        icon={
                            <LockKeyhole
                                size={20}
                                color="#FFFFFF"
                            />
                        }
                    />
                </View>
            )}
        </>
    );

    // --------------------------------------------------
    // PROCESSING RECEIPT
    // --------------------------------------------------

    const renderReceipt = () => {
        const transaction = receipt || {};

        const transactionReference =
            transaction.reference || "Reference unavailable";

        const status = String(
            transaction.status || "under_processing"
        )
            .replace(/_/g, " ")
            .toUpperCase();

        const dateValue = transaction.created_at
            ? new Date(
                  transaction.created_at
              ).toLocaleString()
            : "Just now";

        const receiptBeneficiary =
            transaction.beneficiary_name ||
            transaction.beneficiary?.beneficiary_name ||
            selectedBeneficiary?.beneficiary_name ||
            "Beneficiary";

        return (
            <View className="items-center pt-3">
                <View className="w-[105px] h-[105px] rounded-full bg-[#FFF3C4] items-center justify-center">
                    <Clock size={52} color="#D97706" />
                </View>

                <Text className="text-[#B45309] text-[24px] font-bold text-center mt-6">
                    Payment Under Processing
                </Text>

                <Text className="text-[#062B50] text-[34px] font-bold mt-3">
                    {formatMoney(
                        transaction.amount ?? amount,
                        transaction.currency || currency
                    )}
                </Text>

                <Text className="text-[#243247] text-[15px] mt-2">
                    Transfer to {receiptBeneficiary}
                </Text>

                <View className="w-full border-2 border-[#FFDD6A] bg-[#FFFBEB] rounded-[22px] p-5 mt-6">
                    <View className="flex-row items-start">
                        <View className="w-10 h-10 rounded-full bg-[#FFF0C2] items-center justify-center mr-4">
                            <Clock
                                size={22}
                                color="#D97706"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-[#92400E] font-bold text-[15px]">
                                Transfer Under Processing
                            </Text>

                            <Text className="text-[#92400E] text-[13px] leading-5 mt-2">
                                Your transfer has been submitted successfully and is currently awaiting processing. Check your transaction history for subsequent status updates.
                            </Text>

                            <Text className="text-green-700 font-semibold text-[12px] mt-3 leading-5">
                                Keep your transaction reference for tracking.
                            </Text>
                        </View>
                    </View>
                </View>

                <View className="w-full border-2 border-[#DFE7F1] bg-[#F8FAFC] rounded-[22px] p-5 mt-7">
                    {[
                        ["Status", status],
                        ["Reference No", transactionReference],
                        [
                            "Debited From",
                            `${accountType} ${maskAccount(
                                transaction.account?.account_number ||
                                    accountNumber
                            )}`,
                        ],
                        ["Date & Time", dateValue],
                        [
                            "Payment Mode",
                            transaction.transfer_mode || transferMode,
                        ],
                        ["Beneficiary", receiptBeneficiary],
                    ].map(([label, value]) => (
                        <View
                            key={label}
                            className="flex-row items-start justify-between mb-4"
                        >
                            <Text className="text-black text-[12px] flex-1">
                                {label}
                            </Text>

                            <Text className="text-[#243247] text-[12px] font-bold text-right flex-1">
                                {value}
                            </Text>
                        </View>
                    ))}
                </View>

                <TouchableOpacity
                    onPress={handleClose}
                    className="w-full bg-[#063B78] rounded-[17px] py-5 items-center mt-7"
                >
                    <Text className="text-white font-bold text-[16px]">
                        Done
                    </Text>
                </TouchableOpacity>
            </View>
        );
    };

    // --------------------------------------------------
    // MAIN RENDER
    // --------------------------------------------------
return (
    <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
    >
        <StatusBar
            backgroundColor="rgba(0,0,0,0.65)"
            barStyle="light-content"
        />

        <View className="flex-1 bg-black/60 justify-center px-3 py-5">
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                className="w-full"
                style={{
                    height: "92%",
                    maxHeight: "92%",
                }}
            >
                <View
                    className="bg-white rounded-[30px] overflow-hidden flex-1"
                    style={{ height: "100%" }}
                >
                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={{
                            paddingHorizontal: 22,
                            paddingTop: 25,
                            paddingBottom: 40,
                            flexGrow: 1,
                        }}
                        keyboardShouldPersistTaps="always"
                        keyboardDismissMode="on-drag"
                        showsVerticalScrollIndicator={true}
                        persistentScrollbar={true}
                        nestedScrollEnabled={true}
                        scrollEnabled={true}
                    >
                        {renderHeader()}

                        {step === "transfer" && (
                            <>
                                {renderAccountInformation()}

                                {renderPayeeToggle()}

                                {payeeMode === "saved"
                                    ? renderSavedPayees()
                                    : renderNewPayee()}

                                {renderTransferAmount()}

                                {renderTransferMode()}

                                {renderRemarks()}

                                {!!errorMessage && (
                                    <Text className="text-red-600 text-[12px] mb-4">
                                        {errorMessage}
                                    </Text>
                                )}

                                <PrimaryButton
                                    title={`Proceed to Review (${formattedAmount})`}
                                    onPress={handleReview}
                                    disabled={
                                        loadingAccount ||
                                        !selectedBeneficiary?.id
                                    }
                                    icon={
                                        <ArrowRight
                                            size={23}
                                            color="#FFFFFF"
                                        />
                                    }
                                />
                            </>
                        )}

                        {step === "review" && renderReview()}

                        {step === "receipt" && renderReceipt()}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </View>
    </Modal>
);

}
