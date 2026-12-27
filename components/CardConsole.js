import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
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
import AddMoneyModal from '../components/AddMoney';
import ChangeBalanceModal from "../components/ChangeBalanceModal";
import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";

import * as Clipboard from "expo-clipboard";
import {
    AlertCircle,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    Globe,
    LockKeyhole,
    PlusCircle,
    Power,
    Radio,
    RefreshCw,
    ShieldCheck,
    ShoppingCart,
    SlidersHorizontal,
    Plus,
    Wallet,
    Wifi,
    X
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../app/Api/axios";

const AMOUNTS = [
    { label: "+10K", value: 10000 },
    { label: "+50K", value: 50000 },
    { label: "+1L", value: 100000 },
    { label: "+5L", value: 500000 },
];

const DEFAULT_SETTINGS = {
    card_active_status: true,
    online_ecommerce: true,
    contactless_nfc: true,
    international_transactions: false,
    daily_pos_online_limit: 100000,
    daily_atm_limit: 50000,
};

const formatMoney = (amount, currency = "INR") => {
    const value = Number(amount || 0);

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${currency} ${value.toLocaleString("en-IN")}`;
    }
};

// --------------------------------------------------
// SECURITY SWITCH updatedSettings
// --------------------------------------------------

function SecuritySwitch({
    icon: Icon,
    title,
    description,
    value,
    onToggle,
    disabled = false,
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.85}
            disabled={disabled}
            onPress={onToggle}
            className="flex-row items-center bg-[#F8FAFC] border-2 border-[#E2E8F0] rounded-[22px] px-4 py-5 mb-4"
        >
            <View className="w-[50px] h-[50px] rounded-full bg-[#EAF0F7] items-center justify-center mr-3">
                <Icon size={22} color="#123B61" />
            </View>

            <View className="flex-1 mr-3">
                <Text className="text-[#172334] text-[14px] font-bold">
                    {title}
                </Text>

                <Text className="text-[#7B8492] text-[12px] leading-[18px] mt-1">
                    {description}
                </Text>
            </View>

            <View
                className={`w-[72px] h-[40px] rounded-full justify-center px-[5px] ${
                    value ? "bg-[#003766]" : "bg-[#CBD5E1]"
                }`}
            >
                <View
                    className={`w-[30px] h-[30px] rounded-full bg-white ${
                        value ? "self-end" : "self-start"
                    }`}
                    style={{ elevation: 3 }}
                />
            </View>
        </TouchableOpacity>
    );
}

// --------------------------------------------------
// TRANSACTION LIMIT
// --------------------------------------------------


function TransactionLimit({
    title,
    value,
    minimum,
    maximum,
    onChange,
    onSave,
}) {
    const currentValue = Number(value || minimum);

    return (
        <View className="bg-[#F8FAFC] border-2 border-[#E2E8F0] rounded-[22px] px-5 pt-5 pb-4 mb-4">
            <View className="flex-row items-center justify-between mb-5">
                <Text className="text-[#263445] text-[14px] font-semibold flex-1">
                    {title}
                </Text>

                <Text className="text-[#003766] text-[17px] font-extrabold ml-2">
                    ₹{currentValue.toLocaleString("en-IN")}
                </Text>
            </View>

            <Slider
                style={{ width: "100%", height: 35 }}
                minimumValue={minimum}
                maximumValue={maximum}
                step={1000}
                value={currentValue}
                minimumTrackTintColor="#003766"
                maximumTrackTintColor="#CBD5E1"
                thumbTintColor="#003766"
                onValueChange={onChange}
                onSlidingComplete={onSave}
            />

            <View className="flex-row justify-between mt-3">
                <Text className="text-gray-500 text-xs">
                    Min: ₹{minimum.toLocaleString("en-IN")}
                </Text>

                <Text className="text-gray-500 text-xs">
                    Max: ₹{maximum.toLocaleString("en-IN")}
                </Text>
            </View>
        </View>
    );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function CardConsole({
    visible,
    onClose,
    onCardUpdated,
    onBalanceUpdated,
}) {
     
    const [pinModal, setPinModal] = useState(false);

    const [account, setAccount] = useState(null);
    const [card, setCard] = useState(null);
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [changeBalanceVisible, setChangeBalanceVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [freezing, setFreezing] = useState(false);
    const [crediting, setCrediting] = useState(false);
    const [savingPin, setSavingPin] = useState(false);

    const [revealedDetails, setRevealedDetails] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
 
    const [addMoneyVisible, setAddMoneyVisible] = useState(false);

    const [pin, setPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [showPin, setShowPin] = useState(false);
    const [showConfirmPin, setShowConfirmPin] = useState(false);

    const [showCardNumber, setShowCardNumber] = useState(false);
    const [showCVV, setShowCVV] = useState(false);
    const [sensitiveDetailsLoading, setSensitiveDetailsLoading] = useState(false);
 
    
    
    

    const currency = account?.currency || "INR";
    const balance = Number(account?.balance || 0);


    const submitPin = async () => {
    if (!card?.id || pin.length !== 4 || savingPin) return;

    try {
        setSavingPin(true);

        const response = await api.post(
            `/api/cards/${card.id}/pin`,
            {
                pin,
                pin_confirmation: pin,
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to update PIN."
            );
        }

        setPinModal(false);
        setPin("");

        Toast.show({
            type: "success",
            text1: "Card PIN Updated",
            text2: "Your card PIN has been updated.",
        });
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "PIN Update Failed",
            text2:
                error.response?.data?.message ||
                error.message ||
                "Please try again.",
        });
    } finally {
        setSavingPin(false);
    }
};

    
const saveTransactionLimit = async (key, value) => {
    if (!card?.id) return;

    const finalValue = Math.round(Number(value) / 1000) * 1000;

    try {
        const response = await api.patch(
            `/api/cards/${card.id}/controls`,
            {
                [key]: finalValue,
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to save transaction limit."
            );
        }

        const savedSettings = response.data.settings;

        if (savedSettings) {
            setSettings(previous => ({
                ...previous,
                ...savedSettings,
            }));
        } else {
            setSettings(previous => ({
                ...previous,
                [key]: finalValue,
            }));
        }

        Toast.show({
            type: "success",
            text1: "Transaction Limit Updated",
            text2: "Your new limit has been saved.",
        });

    } catch (error) {
        console.log(
            "SAVE TRANSACTION LIMIT ERROR:",
            error.response?.data || error.message
        );

        Toast.show({
            type: "error",
            text1: "Unable to save limit",
            text2:
                error.response?.data?.errors?.[key]?.[0] ||
                error.response?.data?.message ||
                error.message,
        });

        await fetchCardConsole();
    }
};




    
const handleAddMoney = async (amountOrPayload) => {
    const amount =
        typeof amountOrPayload === "object" && amountOrPayload !== null
            ? amountOrPayload.amount
            : amountOrPayload;

    const paymentSource =
        typeof amountOrPayload === "object" && amountOrPayload !== null
            ? amountOrPayload.paymentSource
            : null;

    const numericAmount = Number(amount);

    if (crediting || !Number.isFinite(numericAmount) || numericAmount <= 0) {
        console.log("INVALID ADD MONEY PAYLOAD:", amountOrPayload);
        return;
    }

    try {
        setCrediting(true);

        const payload = {
            amount: numericAmount,
            ...(paymentSource ? { payment_source: paymentSource } : {}),
        };

        console.log("SENDING ADD MONEY:", payload);

        const response = await api.post(
            "/api/account/demo-credit",
            payload
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to add money."
            );
        }

        const updatedAccount = response.data.account;

        if (updatedAccount) {
            setAccount(previous => ({
                ...previous,
                ...updatedAccount,
            }));

            onBalanceUpdated?.(Number(updatedAccount.balance));
        } else if (response.data.balance !== undefined) {
            setAccount(previous => ({
                ...previous,
                balance: response.data.balance,
            }));

            onBalanceUpdated?.(Number(response.data.balance));
        }

        await fetchCardConsole();

        Toast.show({
            type: "success",
            text1: "Money Added Successfully",
            text2: `₹${numericAmount.toLocaleString("en-IN")} added to your account.`,
        });

        setAddMoneyVisible(false);

    } catch (error) {
        console.log(
            "ADD MONEY ERROR:",
            error.response?.data || error.message
        );

        Toast.show({
            type: "error",
            text1: "Unable to Add Money",
            text2: error.response?.data?.message || error.message,
        });
    } finally {
        setCrediting(false);
    }
};

    const fetchCardConsole = useCallback(async () => {
        try {
            setLoading(true);

            const response = await api.get("/api/card-console");

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Unable to load card."
                );
            }

            setAccount(response.data.account || null);
            setCard(response.data.card || null);

            setSettings({
                ...DEFAULT_SETTINGS,
                ...(response.data.settings || {}),
            });

            setRevealedDetails(null);
            setShowDetails(false);
        } catch (error) {
            console.log(
                "CARD CONSOLE LOAD ERROR:",
                error.response?.data || error.message
            );

            Toast.show({
                type: "error",
                text1: "Unable to load Card Console",
                text2:
                    error.response?.data?.message ||
                    error.message ||
                    "Please try again.",
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (visible) {
            fetchCardConsole();
        }
    }, [visible, fetchCardConsole]);

    
    
    const fetchSensitiveCardDetails = async () => {
    if (!card?.id) {
        Toast.show({
            type: "error",
            text1: "Card unavailable",
        });
        return null;
    }

    if (revealedDetails) {
        return revealedDetails;
    }

    if (String(card.status).toLowerCase() === "frozen") {
        Toast.show({
            type: "error",
            text1: "Card frozen",
            text2: "Activate your card before revealing its details.",
        });
        return null;
    }

    try {
        setSensitiveDetailsLoading(true);

        const response = await api.get(
            `/api/cards/${card.id}/sensitive-details`
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to retrieve card details."
            );
        }

        const details = response.data.card ?? response.data;

        setRevealedDetails(details);

        return details;
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Unable to reveal card details",
            text2:
                error.response?.data?.message ||
                error.message ||
                "Please try again.",
        });

        return null;
    } finally {
        setSensitiveDetailsLoading(false);
    }
};

const handleToggleCardNumber = async () => {
    if (showCardNumber) {
        setShowCardNumber(false);
        return;
    }

    const details = await fetchSensitiveCardDetails();

    const number = String(
        details?.cardNumber || details?.card_number || ""
    ).replace(/\D/g, "");

    if (number.length !== 16) {
        Toast.show({
            type: "error",
            text1: "Card number unavailable",
            text2: "The complete card number was not returned.",
        });
        return;
    }

    setShowCardNumber(true);
};

const handleToggleCVV = async () => {
    if (showCVV) {
        setShowCVV(false);
        return;
    }

    const details = await fetchSensitiveCardDetails();

    if (details?.cvv) {
        setShowCVV(true);
    } else {
        Toast.show({
            type: "error",
            text1: "CVV unavailable",
            text2: "The card security code was not returned.",
        });
    }
};

const copyNumber = async (value, message) => {
    if (!value) {
        Toast.show({
            type: "error",
            text1: "Information unavailable",
        });
        return;
    }

    try {
        await Clipboard.setStringAsync(String(value));

        Toast.show({
            type: "success",
            text1: message,
        });
    } catch (error) {
        Toast.show({
            type: "error",
            text1: "Unable to copy",
        });
    }
};

// CARD DISPLAY VALUES

    const closeConsole = () => {
        onClose?.();
        setPinModal(false);
        setRevealedDetails(null);
        setShowDetails(false);
        setPin("");
        setConfirmPin("");
        setShowPin(false);
        setShowConfirmPin(false);
    };

    // --------------------------------------------------
    // REVEAL DEMO CARD DETAILS
    // --------------------------------------------------

    const toggleCardDetails = async () => {
        if (showDetails) {
            setShowDetails(false);
            return;
        }

        if (!card?.id) {
            Toast.show({
                type: "error",
                text1: "Card unavailable",
            });
            return;
        }

        if (card.status === "frozen") {
            Toast.show({
                type: "error",
                text1: "Card frozen",
                text2: "Activate your card before revealing its details.",
            });
            return;
        }

        try {
            setLoading(true);

            const response = await api.get(
                `/api/cards/${card.id}/sensitive-details`
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Details unavailable."
                );
            }

            setRevealedDetails(response.data);
            setShowDetails(true);
        } catch (error) {
            Toast.show({
                type: "error",
                text1: "Unable to reveal card details",
                text2:
                    error.response?.data?.message ||
                    error.message ||
                    "Please try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    //  Balance


const handleChangeBalance = async (newBalance) => {
    try {
        const response = await api.patch(
            "/api/account/demo-balance",
            {
                balance: Number(newBalance),
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to update balance."
            );
        }

        const updatedAccount = response.data.account;

        setAccount((previous) => ({
            ...previous,
            ...updatedAccount,
        }));

        onBalanceUpdated?.(updatedAccount.balance);

        Toast.show({
            type: "success",
            text1: "Balance Updated",
            text2: "Your available balance has been updated successfully.",
        });

        return { status: "success" };

    } catch (error) {
        console.log(
            "CHANGE BALANCE ERROR:",
            error.response?.data || error.message
        );

        return {
            status: "error",
            message:
                error.response?.data?.errors?.balance?.[0] ||
                error.response?.data?.message ||
                error.message ||
                "Unable to update balance.",
        };
    }
};

        const processAddMoney = async ({ amount, paymentSource }) => {
            try {
                const response = await api.post(
                    "/api/account/demo-credit",
                    {
                        amount,
                        payment_source: paymentSource,
                    }
                );

                const data = response.data;

                if (!data.success || !data.account) {
                    throw new Error(
                        data.message || "Unable to add money."
                    );
                }

                const updatedAccount = data.account;

                setAccount((previous) => ({
                    ...previous,
                    ...updatedAccount,
                }));

                onBalanceUpdated?.(updatedAccount);

                Toast.show({
                    type: "success",
                    text1: "Money Added Successfully",
                    text2: formatMoney(
                        updatedAccount.balance,
                        "INR"
                    ),
                });

                return {
                    status: "success",
                    balance: Number(updatedAccount.balance),
                    message: data.message,
                };
            } catch (error) {
                return {
                    status: "error",
                    message:
                        error.response?.data?.message ||
                        error.message ||
                        "Unable to add money.",
                };
            }
        };
    const toggleFreeze = async () => {
        if (!card?.id || freezing) return;

        const nextStatus =
            card.status === "frozen" ? "active" : "frozen";

        try {
            setFreezing(true);

            const response = await api.patch(
                `/api/cards/${card.id}/status`,
                { status: nextStatus }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Card update failed."
                );
            }

            setCard(response.data.card);
            setSettings((previous) => ({
                ...previous,
                card_active_status: nextStatus === "active",
            }));

            setShowDetails(false);
            setRevealedDetails(null);
            setShowCardNumber(false);
            setShowCVV(false);

            onCardUpdated?.(response.data.card);

            Toast.show({
                type: "success",
                text1:
                    nextStatus === "frozen"
                        ? "Card frozen"
                        : "Card activated",
                text2:
                    nextStatus === "frozen"
                        ? "Card transactions are disabled."
                        : "Your card is active.",
            });
        } catch (error) {
            Toast.show({
                type: "error",
                text1: "Card update failed",
                text2:
                    error.response?.data?.message ||
                    error.message ||
                    "Please try again.",
            });
        } finally {
            setFreezing(false);
        }
    };

    // --------------------------------------------------
    // UPDATE LOCAL C\ Save
    // --------------------------------------------------

    const updateSetting = (key, value) => {
        setSettings((previous) => ({
            ...previous,
            [key]: value,
        }));
    };

    // --------------------------------------------------
    // SAVE SETTINGS
    // --------------------------------------------------

    const saveSettings = async () => {
        if (!card?.id || saving) return;

        try {
            setSaving(true);

            const response = await api.patch(
                `/api/cards/${card.id}/controls`,
                settings
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Unable to save settings."
                );
            }

            setSettings({
                ...DEFAULT_SETTINGS,
                ...response.data.settings,
            });

            if (response.data.card) {
                setCard(response.data.card);
                onCardUpdated?.(response.data.card);
            }

            Toast.show({
                type: "success",
                text1: "Changes saved",
                text2: "Your card settings have been updated.",
            });
        } catch (error) {
            console.log(
                "SAVE CARD SETTINGS ERROR:",
                error.response?.data || error.message
            );

            Toast.show({
                type: "error",
                text1: "Unable to save settings",
                text2:
                    error.response?.data?.message ||
                    error.message ||
                    "Please try again.",
            });
        } finally {
            setSaving(false);
        }
    };

    // --------------------------------------------------
    // PIN MODAL
    // --------------------------------------------------

    const openPinModal = () => {
        setPin("");
        setConfirmPin("");
        setShowPin(false);
        setShowConfirmPin(false);
        setPinModal(true);
    };
   
     
    const cvv = revealedDetails?.cvv || "";

    const fullCardNumber =
    revealedDetails?.cardNumber ||
    revealedDetails?.card_number ||
    "";

const cardFirst4 =
    card?.first4 ||
    card?.first_four ||
    card?.card_first4 ||
    revealedDetails?.first4 ||
    String(fullCardNumber).replace(/\D/g, "").slice(0, 4) ||
    "••••";

const cardLast4 =
    card?.last4 ||
    card?.last_four ||
    revealedDetails?.last4 ||
    String(fullCardNumber).replace(/\D/g, "").slice(-4) ||
    "••••";

    const cardHolder =
        card?.cardholder_name ||
        card?.cardholderName ||
        account?.account_holder ||
        "CARD HOLDER";

    const expiryDate =
        card?.expiry_date ||
        card?.expiry ||
        "--/--";

    const isFrozen =
        String(card?.status || "active").toLowerCase() === "frozen";

    const formatCardNumber = (number) =>
        String(number || "")
            .replace(/\D/g, "")
            .replace(/(.{4})/g, "$1 ")
            .trim();

    const lastFour =
        card?.last4 ||
        (card?.card_number
            ? String(card.card_number).slice(-4)
            : "----");

    const expiry =
        card?.expiry_date ||
        card?.expiry ||
        "--/--";

     

const renderDigitalCard = () => (
    <View className="mx-2 mt-6">
        <LinearGradient
            colors={
                isFrozen
                    ? ["#111827", "#374151", "#6B7280"]
                    : ["#063B78", "#1457A0", "#2671BD"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="rounded-[32px] overflow-hidden"
            style={{
                minHeight: 522,
                elevation: 12,
                shadowColor: "#000",
                shadowOpacity: 0.23,
                shadowRadius: 12,
                shadowOffset: {
                    width: 0,
                    height: 7,
                },
            }}
        >
            {/* BACKGROUND DECORATION */}

            {isFrozen ? (
                <>
                    <View className="absolute w-[240px] h-[240px] rounded-full bg-gray-300 opacity-20 -right-[55px] -top-[70px]" />
                    <View className="absolute w-[260px] h-[260px] rounded-full bg-gray-100 opacity-15 -left-[35px] bottom-[20px]" />
                    <View className="absolute w-[230px] h-[230px] rounded-full bg-gray-400 opacity-20 right-[-100px] bottom-[-100px]" />
                </>
            ) : (
                <>
                    <View className="absolute w-[240px] h-[240px] rounded-full bg-[#2671BD] opacity-40 -right-[55px] -top-[70px]" />
                    <View className="absolute w-[260px] h-[260px] rounded-full bg-white opacity-20 -left-[35px] bottom-[20px]" />
                    <View className="absolute w-[230px] h-[230px] rounded-full bg-[#1457A0] opacity-30 right-[-100px] bottom-[-100px]" />
                </>
            )}

            <View className="px-2 py-7 flex-1">

                {/* BANK NAME AND STATUS */}

                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1">
                        <Image
                            source={require("../assets/images/logo.png")}
                            style={{
                                width: 60,
                                height: 60,
                            }}
                            resizeMode="contain"
                        />
                    </View>

                    <View className="flex-row items-center ml-2">
                        <View className="bg-white/15 rounded-lg px-2 py-2 mr-1">
                            <Text className="text-white text-[9px] font-bold">
                                DIGITAL
                            </Text>
                        </View>

                        <View
                            className={`rounded-full px-3 py-2 flex-row items-center ${
                                isFrozen ? "bg-red-600" : "bg-green-700"
                            }`}
                        >
                            <View className="w-2 h-2 rounded-full bg-white mr-1.5" />

                            <Text className="text-white text-[9px] font-bold">
                                {isFrozen ? "FROZEN" : "ACTIVE"}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* CHIP AND CONTACTLESS */}

                <View className="flex-row justify-between items-center mt-3">
                    <View className="w-[58px] h-[40px] rounded-lg bg-[#F8B51B] border-2 border-[#D18A08] items-center justify-center">
                        <View className="absolute w-full h-[1px] bg-[#A56B0A]" />
                        <View className="w-6 h-6 border-x border-[#9C6A12]" />
                    </View>

                    <View className="w-8 h-8 rounded-full bg-white/90 items-center justify-center">
                        <Wifi size={19} color="#374151" />
                    </View>
                </View>

                {/* CARD NUMBER */}

                <View className="flex-row items-center mt-5 pr-1">
                    
                    <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.55}
                        className="text-white text-[14px] font-bold tracking-[2px] flex-1"
                    >
                        {showCardNumber && fullCardNumber
                            ? formatCardNumber(fullCardNumber)
                            : `${cardFirst4} •••• •••• ${cardLast4}`}
                    </Text>
                    <TouchableOpacity
                        onPress={handleToggleCardNumber}
                        hitSlop={8}
                        disabled={sensitiveDetailsLoading}
                    >
                        {sensitiveDetailsLoading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : showCardNumber ? (
                            <EyeOff size={19} color="#FFFFFF" />
                        ) : (
                            <Eye size={19} color="#FFFFFF" />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() =>
                            copyNumber(fullCardNumber, "Card number copied")
                        }
                        className="ml-3"
                        disabled={!fullCardNumber}
                        hitSlop={8}
                    >
                        <Copy size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                {/* CARD HOLDER, EXPIRY AND CVV */}

                <View className="flex-row items-end mt-[105px] pr-8">

                    <View className="flex-1 mr-2">
                        <Text className="text-white/70 text-[9px] font-bold">
                            CARD HOLDER
                        </Text>

                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            className="text-white text-[15px] font-bold mt-2"
                        >
                            {String(cardHolder).toUpperCase()}
                        </Text>
                    </View>

                    <View className="mr-3">
                        <Text className="text-white/70 text-[9px] font-bold">
                            VALID THRU
                        </Text>

                        <Text className="text-white text-[15px] font-bold mt-2">
                            {expiryDate}
                        </Text>
                    </View>

                    <View>
                        <Text className="text-white/70 text-[9px] font-bold">
                            CVV
                        </Text>

                        <View className="flex-row items-center mt-2">
                            <Text className="text-white text-[14px] font-bold">
                                {showCVV ? cvv : "•••"}
                            </Text>

                            <TouchableOpacity
                                onPress={handleToggleCVV}
                                className="ml-1"
                                hitSlop={8}
                                disabled={sensitiveDetailsLoading}
                            >
                                {showCVV ? (
                                    <EyeOff size={14} color="#FFFFFF" />
                                ) : (
                                    <Eye size={14} color="#FFFFFF" />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* VERTICAL PLATINUM LABEL */}

                <View className="absolute right-3 top-[180px] w-[30px] h-[170px] rounded-xl bg-white/20 items-center justify-center">
                    {"PLATINUM".split("").map((letter, index) => (
                        <Text
                            key={index}
                            className="text-white text-[11px] font-bold leading-[17px]"
                        >
                            {letter}
                        </Text>
                    ))}
                </View>

                {/* DIVIDER */}

                <View className="h-[1px] bg-white/25 mt-7" />

                {/* CARD BUTTONS */}

                <View className="flex-row mt-5">

                    <TouchableOpacity
                        onPress={saveSettings}
                        disabled={saving}
                        className="flex-1 bg-white px-2 rounded-2xl py-4 flex-row items-center justify-center mr-2"
                    >
                        <SlidersHorizontal size={29} color="#374151" />

                        <Text className="text-gray-800 text-sm ml-2">
                            Card Control
                        </Text>
                    </TouchableOpacity>


                    <TouchableOpacity
                        onPress={() => setAddMoneyVisible(true)}
                        className="flex-1 bg-green-700 px-3 text-white rounded-2xl py-4 flex-row items-center justify-center mr-2"
                    >
                        <Plus size={29} color="#18a34d" className="bg-white rounded-full" />

                        <Text className="text-white text-sm ml-2">
                            Add Money
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={toggleFreeze}
                        disabled={freezing || !card?.id}
                        className={`flex-1 border-2 rounded-2xl py-4 flex-row items-center justify-center ml-2 ${
                            isFrozen
                                ? "bg-red-500/10 border-red-500"
                                : "bg-white/10 border-white/60"
                        } ${freezing ? "opacity-50" : ""}`}
                    >
                        <LockKeyhole
                            size={23}
                            color={isFrozen ? "#EF4444" : "#FFFFFF"}
                        />

                        <Text
                            className={`text-sm ml-2 ${
                                isFrozen ? "text-red-500" : "text-white"
                            }`}
                        >
                            {freezing
                                ? "Updating..."
                                : isFrozen
                                    ? "Unfreeze"
                                    : "Freeze"}
                        </Text>
                    </TouchableOpacity>

                </View>
            </View>
        </LinearGradient>
    </View>
);


    return (
        <>
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closeConsole}
            >
                <StatusBar
                    backgroundColor="rgba(0,0,0,0.65)"
                    barStyle="light-content"
                />

                <View className="flex-1 bg-black/65 justify-center px-2">
                    <Pressable
                        className="absolute inset-0"
                        onPress={closeConsole}
                    />

                    <View
                        className="bg-white rounded-[32px] overflow-hidden self-center w-full"
                        style={{
                            maxWidth: 540,
                            maxHeight: "96%",
                        }}
                    >
                        {/* HEADER */}

                        <View className="flex-row items-center px-7 pt-6 pb-5 bg-white">
                            <View className="w-[50px] h-[50px] rounded-full bg-[#EAF0F7] items-center justify-center">
                                <CreditCard size={25} color="#123B61" />
                            </View>

                            <View className="flex-1 ml-3">
                                <Text className="text-[#142F49] text-[19px] font-extrabold">
                                    Digital Debit Card
                                </Text>

                                <Text className="text-[#8491A0] text-[12px] mt-1">
                                    Card Controls & Security Settings
                                </Text>
                            </View>

                            <TouchableOpacity onPress={closeConsole}>
                                <X size={29} color="#718096" />
                            </TouchableOpacity>
                        </View>

                        <View className="mx-2 h-[1px] bg-[#E2E8F0]" />

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ paddingBottom: 22 }}
                        >
                            {loading && !card ? (
                                <View className="py-16 items-center">
                                    <ActivityIndicator
                                        size="large"
                                        color="#003766"
                                    />
                                    <Text className="text-gray-500 mt-3">
                                        Loading your card...
                                    </Text>
                                </View>
                            ) : !card ? (
                                <View className="items-center px-7 py-12">
                                    <AlertCircle
                                        size={40}
                                        color="#DC2626"
                                    />

                                    <Text className="text-[#142F49] font-bold text-lg mt-3">
                                        No card found
                                    </Text>

                                    <Text className="text-gray-500 text-center text-sm mt-2">
                                        Your account does not have a card yet.
                                        Refresh or contact support.
                                    </Text>

                                    <TouchableOpacity
                                        onPress={fetchCardConsole}
                                        className="bg-[#003766] px-6 py-3 rounded-xl mt-5"
                                    >
                                        <Text className="text-white font-bold">
                                            Try Again
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <>
                                    {/* DIGITAL CARD Design toggleFreeze */}

                                    {renderDigitalCard()}
                                    {/* AVAILABLE BALANCE Choose*/}

                                    <View className="mx-2 mt-7 rounded-[25px] border-2 border-[#A7F3C5] bg-[#F0FDF4] p-5">
                                        <View className="flex-row items-center justify-between">
                                            <View className="flex-row items-center">
                                                <View className="w-3 h-3 rounded-full bg-green-700 mr-2" />
                                                <Text className="text-green-700 text-[12px] font-extrabold">
                                                    AVAILABLE BALANCE
                                                </Text>
                                            </View>

                                            <View className="bg-[#DCFCE7] rounded-lg px-3 py-2">
                                                <Text className="text-green-700 text-[9px] font-extrabold">
                                                    LIVE SYNC
                                                </Text>
                                            </View>
                                        </View>

                                        <Text className="text-[#111827] text-[29px] font-extrabold mt-2">
                                            {formatMoney(balance, currency)}
                                        </Text>

                                        <Text className="text-gray-500 text-[12px] mt-1">
                                            {account?.account_type || "Savings Account"}{" "}
                                            •••• {account?.account_number?.slice(-4) || "----"}
                                        </Text>

                                        <Text className="text-gray-500 text-[12px] mt-1">
                                            Reflected across your app
                                        </Text>

                                        <View className="flex-row mt-5">
                                           <TouchableOpacity
                        onPress={() => setAddMoneyVisible(true)}
                        className="flex-1 bg-blue-900 px-3 text-white rounded-2xl py-4 flex-row items-center justify-center mr-2"
                    >
                        <Plus size={29} color="#3642df" className="bg-white rounded-full" />

                        <Text className="text-white text-sm ml-2">
                            Add Money
                        </Text>
                    </TouchableOpacity>

                                            <TouchableOpacity
                                                    activeOpacity={0.8}
                                                    onPress={() => setChangeBalanceVisible(true)}
                                                    className="flex-1 border-2 border-[#003766] px-2 rounded-2xl py-4 flex-row items-center justify-center"
                                                >
                                                    <Wallet size={18} color="#003766" />

                                                    <Text className="text-[#003766] text-sm font-extrabold ml-2">
                                                        Change Balance
                                                    </Text>
                                                </TouchableOpacity>
                                        </View>

                                        {/* AMOUNT BUTTONS Available Transaction */}

                                        <View className="flex-row justify-between mt-4">
                                            {AMOUNTS.map((item) => (
                                                <TouchableOpacity
                                                    key={item.value}
                                                    onPress={() => handleAddMoney(item.value)}
                                                    disabled={crediting}
                                                    activeOpacity={0.8}
                                                    className={`flex-1 mx-[3px] rounded-xl border-2 border-[#CBD5E1] py-3 items-center justify-center ${
                                                        crediting ? "bg-gray-200" : "bg-white"
                                                    }`}
                                                >
                                                    <Text className="text-[#003766] text-xs font-extrabold">
                                                        {crediting ? "..." : item.label}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>                                  
                                          </View>

                                    {/* SECURITY DIGITAL PREFERENCES */}

                                    <View className="px-7 mt-8">
                                        <View className="flex-row items-center mb-5">
                                            <ShieldCheck
                                                size={20}
                                                color="#003766"
                                            />
                                            <Text className="text-[#092C4C] text-[16px] font-extrabold ml-2">
                                                Security & Usage Preferences
                                            </Text>
                                        </View>

                                        <SecuritySwitch
                                            icon={Power}
                                            title="Card Active Status"
                                            description="Card is active for all enabled channels."
                                            value={settings.card_active_status}
                                            onToggle={() =>
                                                updateSetting(
                                                    "card_active_status",
                                                    !settings.card_active_status
                                                )
                                            }
                                        />

                                        <SecuritySwitch
                                            icon={ShoppingCart}
                                            title="Online E-Commerce Usage"
                                            description="Enable shopping on websites and apps."
                                            value={settings.online_ecommerce}
                                            onToggle={() =>
                                                updateSetting(
                                                    "online_ecommerce",
                                                    !settings.online_ecommerce
                                                )
                                            }
                                        />

                                        <SecuritySwitch
                                            icon={Radio}
                                            title="Contactless Tap & Pay (NFC)"
                                            description="Allow contactless payments."
                                            value={settings.contactless_nfc}
                                            onToggle={() =>
                                                updateSetting(
                                                    "contactless_nfc",
                                                    !settings.contactless_nfc
                                                )
                                            }
                                        />

                                        <SecuritySwitch
                                            icon={Globe}
                                            title="International Transactions"
                                            description="Allow cross-border transactions."
                                            value={settings.international_transactions}
                                            onToggle={() =>
                                                updateSetting(
                                                    "international_transactions",
                                                    !settings.international_transactions
                                                )
                                            }
                                        />
                                    </View>



                                    {/* TRANSACTION LIMITS */}

                                    <View className="px-7 mt-8">
                                        <View className="flex-row items-center mb-5">
                                            <Wallet size={20} color="#003766" />

                                            <Text className="text-[#092C4C] text-[16px] font-extrabold ml-2">
                                                Transaction Limits
                                            </Text>
                                        </View>

                                        <TransactionLimit
                                            title="Daily POS & Online Limit"
                                            value={settings.daily_pos_online_limit}
                                            minimum={5000}
                                            maximum={200000}
                                            onChange={(value) =>
                                                updateSetting("daily_pos_online_limit", value)
                                            }
                                            onSave={(value) =>
                                                saveTransactionLimit("daily_pos_online_limit", value)
                                            }
                                        />

                                        <TransactionLimit
                                            title="Daily ATM Cash Limit"
                                            value={settings.daily_atm_limit}
                                            minimum={5000}
                                            maximum={100000}
                                            onChange={(value) =>
                                                updateSetting("daily_atm_limit", value)
                                            }
                                            onSave={(value) =>
                                                saveTransactionLimit("daily_atm_limit", value)
                                            }
                                        />
                                    </View>
                                    {/* SET PIN */}

                                  <View className="px-7 mt-1">
                                            <TouchableOpacity
                                                activeOpacity={0.85}
                                                onPress={openPinModal}
                                                className="h-[72px] border-2 border-[#003766] rounded-[19px] flex-row items-center justify-center"
                                            >
                                                <View className="bg-[#003766] rounded-md px-2 py-1 mr-3">
                                                    <Text className="text-white font-extrabold text-[10px]">
                                                        123
                                                    </Text>
                                                </View>

                                                <Text className="text-[#003766] text-[15px] font-extrabold">
                                                    Set / Reset 4-Digit Card PIN
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                   

{/* SET / RESET PIN MODAL */}

<Modal
    visible={pinModal}
    transparent
    animationType="fade"
    statusBarTranslucent
    onRequestClose={() => {
        if (!savingPin) {
            setPinModal(false);
            setPin("");
        }
    }}
>
    <View className="flex-1 justify-center items-center bg-black/65 px-0">

        <Pressable
            className="absolute text-white inset-0"
            onPress={() => {
                if (!savingPin) {
                    setPinModal(false);
                    setPin("");
                }
            }}
        />

        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="w-full items-center"
        >
            <View
                className="bg-gray-900 p-4 rounded-[32px] px-9 pt-9 pb-8 w-full"
                style={{ maxWidth: 500 }}
            >
                {/* TITLE */}

                <Text className="text-white text-center text-[18px] font-extrabold mb-7">
                    Set Card PIN
                </Text>

                {/* DESCRIPTION */}

                <Text className="text-white text-sm leading-6 mb-7">
                    Enter a new 4-digit PIN for your YES BANK Digital Debit Card.
                </Text>

                {/* PIN INPUT */}

                <TextInput
                    value={pin}
                    onChangeText={(value) => {
                        const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
                        setPin(digits);
                    }}
                    placeholder="New 4-Digit PIN"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    secureTextEntry={false}
                    maxLength={4}
                    editable={!savingPin}
                    autoFocus
                    selectionColor="#003766"
                    style={{
                        height: 82,
                        borderWidth: 1.5,
                        borderColor: "#475569",
                        backgroundColor: "transparent",
                        color: "white",
                        fontSize: 20,
                        fontWeight: "700",
                        paddingHorizontal: 20,
                        outlineStyle: "none",
                    }}
                    className="rounded-2xl"
                />
                {/* BUTTONS */}

                <View className="flex-row justify-end items-center mt-10">

                    <TouchableOpacity
                        onPress={() => {
                            setPinModal(false);
                            setPin("");
                        }}
                        disabled={savingPin}
                        className="px-5 py-4"
                    >
                        <Text className="text-white mt-3 font-bold text-[15px]">
                            Cancel
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={submitPin}
                        disabled={savingPin || pin.length !== 4}
                        activeOpacity={0.85}
                        className={`rounded-xl mt-3 px-5 py-3 ml-3 ${
                            pin.length === 4 && !savingPin
                                ? "bg-blue-900"
                                : "bg-gray-600"
                        }`}
                    >
                        {savingPin ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text className="text-white font-extrabold text-[15px]">
                                Update PIN
                            </Text>
                        )}
                    </TouchableOpacity>

                </View>
            </View>
        </KeyboardAvoidingView>
    </View>
</Modal>

                                    {/* SAVE */}

                                    <View className="px-7 mt-6">
                                        <TouchableOpacity
                                            activeOpacity={0.85}
                                            onPress={saveSettings}
                                            disabled={saving}
                                            className="bg-[#003766] rounded-[19px] h-[72px] items-center justify-center"
                                        >
                                            {saving ? (
                                                <ActivityIndicator color="white" />
                                            ) : (
                                                <Text className="text-white text-[17px] font-extrabold">
                                                    Save & Apply Changes
                                                </Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>

                                    <TouchableOpacity
                                        onPress={fetchCardConsole}
                                        className="flex-row items-center justify-center mt-5"
                                    >
                                        <RefreshCw
                                            size={15}
                                            color="#64748B"
                                        />
                                        <Text className="text-gray-500 text-xs ml-2">
                                            Refresh account and card
                                        </Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </ScrollView>
                    </View>
                </View>

                
            </Modal>

           {/* ADD MONEY MODAL */}
            <AddMoneyModal
                visible={addMoneyVisible}
                onClose={() => setAddMoneyVisible(false)}
                balance={balance}
                accountNumber={account?.account_number?.slice(-4) || "----"}
                accountType={account?.account_type || "Savings Account"}
                onAddMoney={handleAddMoney}
            />

            {/* CHANGE BALANCE MODAL */}
            <ChangeBalanceModal
                visible={changeBalanceVisible}
                onClose={() => setChangeBalanceVisible(false)}
                currentBalance={balance}
                defaultBalance={balance}
                onSubmit={handleChangeBalance}
            />
        </>
    );
}