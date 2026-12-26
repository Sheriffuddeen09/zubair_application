import React, { useCallback, useEffect, useState } from "react";
import AddMoneyModal from "../components/AddMoney";
import PaymentScannerModal from "../components/payment/PaymentScannerModal";
import SendMoneyModal from "../components/payment/SendMoneyModal";

import {
    Alert,
    Image,
    RefreshControl,
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useRouter } from "expo-router";

import {
    Bell,
    Check,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    FileText,
    Landmark,
    Lock,
    QrCode,
    Send,
    SlidersHorizontal,
    Wifi,
} from "lucide-react-native";

import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { useProcessing } from "../context/ProcessingContext";

import api from "../app/Api/axios";

import QuickActions from "../components/QuickActions";
import CardConsole from "../components/CardConsole";
import RecentTransactions from "../components/transactions/RecentTransactions";


// --------------------------------------------------
// MONEY FORMATTER Console Freeze
// --------------------------------------------------

const formatMoney = (amount, currency = "INR") => {
    const value = Number(amount ?? 0);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
};


// --------------------------------------------------
// CARD NUMBER FORMATTER
// --------------------------------------------------

const formatCardNumber = (number = "") => {
    const digits = String(number).replace(/\D/g, "");

    return digits.match(/.{1,4}/g)?.join(" ") || "";
};


export default function HomeScreen() {
    const router = useRouter();

    const { showProcessing, hideProcessing } = useProcessing();


    // --------------------------------------------------
    // STATES fullCardNumber
    // --------------------------------------------------

    const [activeTab, setActiveTab] = useState("savings");

    const [showBalance, setShowBalance] = useState(false);

    const [showCardNumber, setShowCardNumber] = useState(false);

    const [showCVV, setShowCVV] = useState(false);

    const [sensitiveCardDetails, setSensitiveCardDetails] = useState(null);

    const [copiedMessage, setCopiedMessage] = useState("");
    const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
    const [showSendMoneyModal, setShowSendMoneyModal] = useState(false);
    const [showScannerModal, setShowScannerModal] = useState(false);

    const [dashboard, setDashboard] = useState(null);

    const [transactions, setTransactions] = useState([]);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [errorMessage, setErrorMessage] = useState("");

    const [sensitiveDetailsLoading, setSensitiveDetailsLoading] = useState(false);

    const [showCardConsole, setShowCardConsole] = useState(false);

const handleAddMoney = async ({ amount, paymentSource }) => {
    try {
        const response = await api.post(
            "/api/account/demo-credit",
            {
                amount: Number(amount),
            }
        );

        const result = response.data?.data ?? response.data;

        if (result.success === false) {
            throw new Error(
                result.message || "Unable to add money."
            );
        }

        const updatedBalance =
            result.account?.balance ??
            result.balance ??
            result.data?.account?.balance;

        if (updatedBalance !== undefined) {
            setDashboard((previous) => ({
                ...previous,
                account: {
                    ...previous?.account,
                    balance: updatedBalance,
                },
            }));
        } else {
            await fetchDashboard(false);
        }

        return {
            status: "success",
            balance: updatedBalance,
            message: result.message || "Money added successfully.",
        };

    } catch (error) {
        console.log(
            "Add money error:",
            error.response?.data || error.message
        );

        return {
            status: "error",
            message:
                error.response?.data?.message ||
                error.message ||
                "Unable to add money. Please try again.",
        };
    }
};
        const handleQuickAction = (action) => {
    switch (action) {
        case "send-money":
            setShowSendMoneyModal(true);
            break;

        case "add-money":
            setShowAddMoneyModal(true);
            break;

        case "scan-pay":
            setShowScannerModal(true);
            break;

        case "upi":
            router.push({
                pathname: "/(tabs)/payment",
                params: { action: "upi" },
            });
            break;

        case "pay-bills":
            router.push({
                pathname: "/(tabs)/payment",
                params: { action },
            });
            break;

        case "digital-card":
            router.push("/(tabs)/cards");
            break;

        case "card-controls":
            setShowCardConsole(true);
            break;

        default:
            break;
    }
};


    const fetchDashboard = useCallback(async (showLoader = true) => {
        if (showLoader) {
            showProcessing();
        }

        try {
            setErrorMessage("");

            const response = await api.get("/api/home");

            const result = response.data?.data ?? response.data;

            setDashboard(result);

            setTransactions(result.transactions ?? []);


        } catch (error) {
            console.log(
                "Home dashboard error:",
                error.response?.data || error.message
            );

            setErrorMessage(
                error.response?.data?.message ||
                "Unable to load your account. Please try again."
            );

        } finally {
            if (showLoader) {
                hideProcessing();
            }

            setLoading(false);

            setRefreshing(false);
        }
    }, [showProcessing, hideProcessing]);


    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);


    // --------------------------------------------------
    // PULL TO handleFreezeCard
    // --------------------------------------------------

    const onRefresh = () => {
        setRefreshing(true);

        fetchDashboard(false);
    };


    // --------------------------------------------------
    // DASHBOARD DATA
    // --------------------------------------------------

    const account = dashboard?.account ?? {};

    const card = dashboard?.card ?? {};

    const user = dashboard?.user ?? {};

    const accountNumber = account.account_number ?? "";

    const accountBalance = account.balance ?? 0;

    const currency = account.currency ?? "INR";

     

    const cardHolder =
        card.cardholder_name ||
        card.card_holder ||
        user.full_name ||
        user.name ||
        "ACCOUNT HOLDER";

    const expiryDate = card.expiry_date ?? "--/--";
    const fullCardNumber =
        sensitiveCardDetails?.cardNumber ??
        sensitiveCardDetails?.card_number ??
        card?.cardNumber ??
        card?.card_number ??
        "";

    const cvv =
        sensitiveCardDetails?.cvv ?? "";

    const cardLast4 =
        card?.last4 || sensitiveCardDetails?.last4 ||
        fullCardNumber.slice(-4);
    // --------------------------------------------------
    // COPY TO CLIPBOARD  Add Money
    // --------------------------------------------------

    const copyNumber = async (value, message) => {
        if (!value) {
            setCopiedMessage("Information not available");

            return;
        }

        try {
            await Clipboard.setStringAsync(String(value));

            setCopiedMessage(message);

            setTimeout(() => {
                setCopiedMessage("");
            }, 2000);

        } catch (error) {
            setCopiedMessage("Unable to copy");

            setTimeout(() => {
                setCopiedMessage("");
            }, 2000);
        }
    };


    // --------------------------------------------------
    // FETCH SENSITIVE CARD DETAILS
    // Called only when the user taps the eye button.
    // --------------------------------------------------

    const fetchSensitiveCardDetails = async () => {
        if (!card.id) {
            Alert.alert(
                "Card unavailable",
                "Your Platinum Debit Card has not been issued."
            );

            return null;
        }

        if (sensitiveCardDetails) {
            return sensitiveCardDetails;
        }

        try {
            setSensitiveDetailsLoading(true);

            const response = await api.get(
                `/api/cards/${card.id}/sensitive-details`
            );

            const result = response.data?.data ?? response.data;

            const details = result.card ?? result;

            setSensitiveCardDetails(details);

            return details;

        } catch (error) {
            console.log(
                "Sensitive card details error:",
                error.response?.data || error.message
            );

            Alert.alert(
                "Unable to show card details",
                error.response?.data?.message ||
                "Please try again."
            );

            return null;

        } finally {
            setSensitiveDetailsLoading(false);
        }
    };


    // --------------------------------------------------
    // SHOW / HIDE FULL CARD NUMBER
    // --------------------------------------------------

    const handleToggleCardNumber = async () => {
    // Hide the number if it is already visible.
    if (showCardNumber) {
        setShowCardNumber(false);
        return;
    }

    // Check whether the full number has already been fetched.
    const existingNumber = String(fullCardNumber || "").replace(/\D/g, "");

    if (existingNumber.length === 16) {
        setShowCardNumber(true);
        return;
    }

    // Reuse your existing API function.
    const details = await fetchSensitiveCardDetails();

    if (!details) return;

    const cardNumber =
        details.cardNumber ||
        details.card_number ||
        "";

    const cleanedNumber = String(cardNumber).replace(/\D/g, "");

    if (cleanedNumber.length !== 16) {
        Alert.alert(
            "Card number unavailable",
            "The server did not return the complete 16-digit card number."
        );
        return;
    }

    // The number is now stored through sensitiveCardDetails.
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
            Alert.alert(
                "CVV unavailable",
                "The server did not return the card security code."
            );
        }
    };


    // --------------------------------------------------
    // CARD UPDATED CALLBACK
    // --------------------------------------------------

    const handleCardUpdated = useCallback((updatedCard) => {
        setDashboard((previous) => {
            if (!previous) return previous;

            return {
                ...previous,
                card: {
                    ...previous.card,
                    ...updatedCard,
                },
            };
        });
 
        // Hide sensitive details after card changes.
        setSensitiveCardDetails(null);

        setShowCardNumber(false);

        setShowCVV(false);

    }, []);


    // --------------------------------------------------
    // BALANCE UPDATED CALLBACK
    // --------------------------------------------------

    const handleBalanceUpdated = useCallback((updatedAccount) => {
        setDashboard((previous) => {
            if (!previous) return previous;

            return {
                ...previous,
                account: {
                    ...previous.account,
                    ...updatedAccount,
                },
            };
        });

    }, []);


    const [freezing, setFreezing] = useState(false);


const isFrozen =
    String(card.status || "active").toLowerCase() === "frozen";
    
const handleFreezeCard = async () => {
    if (!card?.id || freezing) {
        console.log("Cannot update card:", {
            cardId: card?.id,
            freezing,
        });
        return;
    }

    // Read the current status directly from the card.
    const currentlyFrozen =
        String(card.status || "").toLowerCase() === "frozen";

    const nextStatus = currentlyFrozen ? "active" : "frozen";

    console.log("Card status request:", {
        cardId: card.id,
        currentStatus: card.status,
        nextStatus,
    });

    try {
        setFreezing(true);

        const response = await api.patch(
            `/api/cards/${card.id}/status`,
            {
                status: nextStatus,
            }
        );

        console.log("Card status API response:", response.data);

        if (response.data?.success) {
            const updatedCard = response.data.card || {};

            setDashboard((previous) => ({
                ...previous,
                card: {
                    ...previous.card,
                    ...updatedCard,
                    status: updatedCard.status || nextStatus,
                },
            }));

            Alert.alert(
                "Card Updated",
                nextStatus === "active"
                    ? "Your card has been unfrozen successfully."
                    : "Your card has been frozen successfully."
            );
        } else {
            Alert.alert(
                "Card Update",
                response.data?.message ||
                    "Unable to update card status."
            );
        }
    } catch (error) {
        console.error("Card status API error:", {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
        });

        Alert.alert(
            "Card Update Failed",
            error.response?.data?.message ||
                "We could not update your card. Please try again."
        );
    } finally {
        setFreezing(false);
    }
};
    // --------------------------------------------------
    // NAVIGATION
    // --------------------------------------------------

    const handleViewAllTransactions = () => {
        router.push("/(tabs)/view-all-transaction");
    };


   const handleStatement = () => {
        router.push("/(tabs)/account");
    };

    const handleCardSettings = () => {
        setShowCardConsole(true);
    };
 
    const renderSharedComponents = () => (
        <View className="mt-7">

            <QuickActions onActionPress={handleQuickAction} />

            <View className="mt-7">
                <RecentTransactions
                    transactions={transactions}
                    onViewAll={handleViewAllTransactions}
                />
            </View>

        </View>
    );


    // --------------------------------------------------
    // SAVINGS ACCOUNT
    // --------------------------------------------------

    const renderSavingsAccount = () => (
        <>
            <View className="mx-[22px] mt-6">

                <LinearGradient
                    colors={["#102B59", "#174B91", "#2673B9"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="rounded-[25px] p-6"
                >

                    {/* ACCOUNT TYPE */}

                    <View className="flex-row items-center justify-between">

                        <View>
                            <Text className="text-white text-[10px] font-bold tracking-[2px]">
                                {account.account_type || "Savings Account"}
                            </Text>

                            <View className="flex-row items-center mt-2">

                                <Text className="text-white text-[10px] font-bold tracking-[2px]">
                                    {accountNumber
                                        ? `A/C ........${String(accountNumber).slice(-4)}`
                                        : "A/C Not assigned"}
                                </Text>

                                <TouchableOpacity
                                    onPress={() =>
                                        copyNumber(
                                            accountNumber,
                                            "Account number copied"
                                        )
                                    }
                                    className="ml-3"
                                    disabled={!accountNumber}
                                >
                                    <Copy size={17} color="#FFFFFF" />
                                </TouchableOpacity>

                            </View>
                        </View>

                        <View className="bg-red-900 rounded-full px-3 py-1.5">
                            <Text className="text-white text-[10px] font-semibold">
                                PRIMARY
                            </Text>
                        </View>

                    </View>


                    {/* AVAILABLE BALANCE */}

                    <View className="mt-8">

                        <View className="flex-row items-center justify-between">

                            <Text className="text-blue-100 text-xs">
                                Available Balance
                            </Text>

                            <TouchableOpacity
                                onPress={() => setShowBalance(!showBalance)}
                                hitSlop={10}
                            >
                                {showBalance ? (
                                    <EyeOff size={19} color="#FFFFFF" />
                                ) : (
                                    <Eye size={19} color="#FFFFFF" />
                                )}
                            </TouchableOpacity>

                        </View>

                        <Text className="text-white text-[30px] font-bold mt-2">
                            {showBalance
                                ? formatMoney(accountBalance, currency)
                                : `${currency === "INR" ? "₹" : currency} ••••••••`}
                        </Text>

                    </View>

                    {!!copiedMessage && (
                    <View className="mt-4 flex-row items-start">

                        <Check size={17} color="#16A34A" />

                        <Text className="text-green-700 text-xs font-semibold ml-2">
                            {copiedMessage}
                        </Text>

                    </View>
                )}
                    {/* ACCOUNT ACTIONS */}

                    <View className="flex-row mt-8">

                        <TouchableOpacity
                            className="flex-1 bg-white rounded-xl py-3.5 flex-row items-center justify-center mr-2"
                        >
                            <Send size={17} color="#174B91" />

                            <Text className="text-[#174B91] font-bold ml-2">
                                Send Money
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleStatement}
                            className="flex-1 bg-white/15 border border-white/30 rounded-xl py-3.5 flex-row items-center justify-center ml-2"
                        >
                            <FileText size={17} color="#FFFFFF" />

                            <Text className="text-white font-bold ml-2">
                                Statement
                            </Text>
                        </TouchableOpacity>

                    </View>

                </LinearGradient>

            </View>

            {renderSharedComponents()}
        </>
    );


    const renderDigitalCard = () => (
    <>
        <View className="mx-[22px] mt-6">

            <LinearGradient
    colors={
        isFrozen
            ? ["#111827", "#374151", "#6B7280"] // FROZEN - GRAY
            : ["#063B78", "#1457A0", "#2671BD"] // ACTIVE - BLUE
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
            {/* FROZEN - LIGHT GRAY DECORATION */}

            <View className="absolute w-[240px] h-[240px] rounded-full bg-gray-300 opacity-20 -right-[55px] -top-[70px]" />

            <View className="absolute w-[260px] h-[260px] rounded-full bg-gray-100 opacity-15 -left-[35px] bottom-[20px]" />

            <View className="absolute w-[230px] h-[230px] rounded-full bg-gray-400 opacity-20 right-[-100px] bottom-[-100px]" />
        </>
    ) : (
        <>
            {/* ACTIVE - BLUE DECORATION */}

            <View className="absolute w-[240px] h-[240px] rounded-full bg-[#2671BD] opacity-40 -right-[55px] -top-[70px]" />

            <View className="absolute w-[260px] h-[260px] rounded-full bg-white opacity-20 -left-[35px] bottom-[20px]" />

            <View className="absolute w-[230px] h-[230px] rounded-full bg-[#1457A0] opacity-30 right-[-100px] bottom-[-100px]" />
        </>
    )}
                <View className="p-7 flex-1">

                    {/* BANK NAME AND STATUS */}

                    <View className="flex-row items-center justify-between">

                        <View className="flex-row items-center flex-1">

                            <Image
                                source={require("../assets/images/logo.png")}
                                style={{
                                    width: 60,
                                    height: 60,
                                }}
                            />

                        </View>

                        <View className="flex-row items-center ml-2">

                            <View className="bg-white/15 rounded-lg px-2 py-2 mr-1">
                                <Text className="text-white text-[9px] font-bold">
                                    DIGITAL
                                </Text>
                            </View>

                            {/* CARD STATUS */}

                            <View
                                className={`rounded-full px-3 py-2 flex-row items-center ${
                                    isFrozen
                                        ? "bg-red-600"
                                        : "bg-green-700"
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
            : `${card.first4 || "••••"} •••• •••• ${cardLast4 || "••••"}`}
    </Text>

                        <TouchableOpacity
                            onPress={handleToggleCardNumber}
                            hitSlop={8}
                            disabled={sensitiveDetailsLoading}
                        >
                            {showCardNumber ? (
                                <EyeOff size={19} color="#FFFFFF" />
                            ) : (
                                <Eye size={19} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() =>
                                copyNumber(
                                    fullCardNumber,
                                    "Card number copied"
                                )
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

                        {/* CARD HOLDER */}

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


                        {/* EXPIRY */}

                        <View className="mr-3">

                            <Text className="text-white/70 text-[9px] font-bold">
                                VALID THRU
                            </Text>

                            <Text className="text-white text-[15px] font-bold mt-2">
                                {expiryDate}
                            </Text>

                        </View>


                        {/* CVV */}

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

                    <View className="absolute right-5 top-[180px] w-[30px] h-[170px] rounded-xl bg-white/20 items-center justify-center">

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


                    {/* CARD BUTTONS YES */}

                    <View className="flex-row mt-5">

                        {/* CARD CONTROLS */}

                        <TouchableOpacity
                            onPress={handleCardSettings}
                            className="flex-1 bg-white px-3 rounded-2xl py-4 flex-row items-center justify-center mr-2"
                        >
                            <SlidersHorizontal
                                size={19}
                                color="#374151"
                            />

                            <Text className="text-gray-800 whitespace-nowrap text-sm font-bold ml-2">
                                Card Controls
                            </Text>

                        </TouchableOpacity>


                        {/* FREEZE / UNFREEZE */}

                        <TouchableOpacity
                            onPress={handleFreezeCard}
                            disabled={freezing || !card?.id}
                            className={`flex-1 border-2 rounded-2xl py-4 flex-row items-center justify-center ml-2 ${
                                isFrozen
                                    ? "bg-red-500/10 border-red-500"
                                    : "bg-white/10 border-white/60"
                            } ${
                                freezing ? "opacity-50" : ""
                            }`}
                        >

                            {isFrozen ? (
                                <Lock size={18} color="#EF4444" />
                            ) : (
                                <Lock size={18} color="#FFFFFF" />
                            )}

                            <Text
                                className={`text-sm font-bold ml-2 ${
                                    isFrozen
                                        ? "text-red-500"
                                        : "text-white"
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

        {renderSharedComponents()}
    </>
);


    // --------------------------------------------------
    // ACTIVE TAB number
    // --------------------------------------------------

    const renderActiveTab = () => {
        switch (activeTab) {
            case "savings":
                return renderSavingsAccount();

            case "card":
                return renderDigitalCard();

            default:
                return null;
        }
    };


    // --------------------------------------------------
    // LOADING SCREEN Send
    // --------------------------------------------------

    if (loading) {
        return (
            <SafeAreaView className="flex-1 bg-[#F6F7F9]" />
        );
    }


    // --------------------------------------------------
    // ERROR SCREEN
    // --------------------------------------------------

    if (errorMessage && !dashboard) {
        return (
            <SafeAreaView className="flex-1 bg-[#F6F7F9] items-center justify-center px-8">

                <Landmark size={38} color="#174B91" />

                <Text className="text-gray-900 font-bold text-lg mt-4">
                    Account unavailable
                </Text>

                <Text className="text-gray-500 text-center mt-2">
                    {errorMessage}
                </Text>

                <TouchableOpacity
                    onPress={() => fetchDashboard()}
                    className="bg-[#174B91] rounded-xl px-7 py-3 mt-5"
                >
                    <Text className="text-white font-bold">
                        Try Again
                    </Text>
                </TouchableOpacity>

            </SafeAreaView>
        );
    }


    // --------------------------------------------------
    // MAIN HOME SCREEN
    // --------------------------------------------------

    return (
        <SafeAreaView
            className="flex-1 bg-[#F6F7F9]"
            edges={["top", "left", "right"]}
        >

            <StatusBar
                barStyle="dark-content"
                backgroundColor="#F6F7F9"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#174B91"
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 35,
                }}
            >

                {/* HEADER */}

                <View className="px-[22px] pt-3">

                    <View className="flex-row items-center justify-between">

                        <Image
                            source={require("../assets/images/logo.png")}
                            resizeMode="contain"
                            style={{
                                width: 60,
                                height: 60,
                            }}
                        />

                        <View className="flex-row items-center">

                            <TouchableOpacity
                                className="w-11 h-11 bg-white rounded-full items-center justify-center mr-3"
                            >
                                <QrCode size={21} color="#222222" />
                            </TouchableOpacity>

                            <TouchableOpacity
                                className="w-11 h-11 bg-white rounded-full items-center justify-center"
                            >
                                <Bell size={21} color="#222222" />
                            </TouchableOpacity>

                        </View>

                    </View>


                    {/* WELCOME */}

                    <View>

                        <Text className="text-gray-500 text-xs">
                            Welcome back,
                        </Text>

                        <Text className="text-gray-900 text-xl font-bold mt-1">
                            {user.full_name || user.name || "Customer"}
                        </Text>

                    </View>

                </View>


                {/* ACCOUNT / CARD SWITCH */}

                <View className="mx-[22px] mt-7 bg-[#E9EBEF] rounded-xl p-1 flex-row">

                    <TouchableOpacity
                        onPress={() => setActiveTab("savings")}
                        className={`flex-1 py-3 rounded-lg flex-row items-center justify-center ${
                            activeTab === "savings"
                                ? "bg-white"
                                : "bg-transparent"
                        }`}
                    >

                        <Landmark
                            size={17}
                            color={
                                activeTab === "savings"
                                    ? "#174B91"
                                    : "#777777"
                            }
                        />

                        <Text
                            className={`ml-2 text-sm font-bold ${
                                activeTab === "savings"
                                    ? "text-[#174B91]"
                                    : "text-gray-500"
                            }`}
                        >
                            Savings A/C
                        </Text>

                    </TouchableOpacity>


                    <TouchableOpacity
                        onPress={() => setActiveTab("card")}
                        className={`flex-1 py-3 rounded-lg flex-row items-center justify-center ${
                            activeTab === "card"
                                ? "bg-white"
                                : "bg-transparent"
                        }`}
                    >

                        <CreditCard
                            size={17}
                            color={
                                activeTab === "card"
                                    ? "#174B91"
                                    : "#777777"
                            }
                        />

                        <Text
                            className={`ml-2 text-sm font-bold ${
                                activeTab === "card"
                                    ? "text-[#174B91]"
                                    : "text-gray-500"
                            }`}
                        >
                            Digital Card
                        </Text>

                    </TouchableOpacity>

                </View>

 

                {renderActiveTab()}

            </ScrollView>
        <AddMoneyModal
    visible={showAddMoneyModal}
    onClose={() => setShowAddMoneyModal(false)}
    balance={Number(accountBalance)}
    accountNumber={
        accountNumber
            ? String(accountNumber).slice(-4)
            : "----"
    }
    onAddMoney={handleAddMoney}
    accountType={account?.account_type || "Savings Account"}
    onBalanceChange={(newBalance) => {
        setDashboard((previous) => ({
            ...previous,
            account: {
                ...previous?.account,
                balance: newBalance,
            },
        }));
    }}
/>

<SendMoneyModal
    visible={showSendMoneyModal}
    onClose={() => setShowSendMoneyModal(false)}
    api={api}
    account={account}
    onProceed={(transferDetails) => {
        console.log("Transfer details:", transferDetails);
    }}
    onPaymentComplete={(result) => {
        console.log("Send Money completed:", result);

        setShowSendMoneyModal(false);

        fetchDashboard(false);
    }}
/>

<PaymentScannerModal
    visible={showScannerModal}
    onClose={() => setShowScannerModal(false)}
    onQrScanned={(qrResult) => {
        console.log("QR code scanned:", qrResult);

        // Handle the scanned Statement QR payment Console details here.
    }}
    onChequeCapture={(image) => {
        console.log("Cheque captured:", image);
    }}
    onGalleryImageSelected={(image) => {
        console.log("Gallery image selected:", image);
    }}
/>

<CardConsole
    visible={showCardConsole}
    onClose={() => setShowCardConsole(false)}
    onCardUpdated={(updatedCard) => {
        handleCardUpdated(updatedCard);
    }}
    onBalanceUpdated={(updatedAccount) => {
        handleBalanceUpdated(updatedAccount);
    }}
/>
        </SafeAreaView>
    );
}
