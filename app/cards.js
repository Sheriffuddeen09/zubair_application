import { useCallback, useState } from "react";
import AddMoneyModal from "../components/AddMoney";
import CardConsole from "../components/CardConsole";

import * as Clipboard from "expo-clipboard";

import { useFocusEffect } from "expo-router";

import {
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    Lock,
    SlidersHorizontal,
    Star,
    Wifi,
} from "lucide-react-native";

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

import { SafeAreaView } from "react-native-safe-area-context";

import CardManagement from "../components/cards/CardManagement";
import DigitalCardHeader from "../components/cards/DigitalCardHeader";

import { useProcessing } from "../context/ProcessingContext";
import api from "./Api/axios";

const CardsScreen = () => {

    const { showProcessing, hideProcessing } = useProcessing();

    const [cards, setCards] = useState([]);
    const [transactions, setTransactions] = useState([]);

    const [activeCard, setActiveCard] = useState("debit");

    const [showNumber, setShowNumber] = useState(false);
    const [showCVV, setShowCVV] = useState(false);

    const [fullCardNumber, setFullCardNumber] = useState("");
    const [cvv, setCvv] = useState("");
    const [account, setAccount] = useState(null);

    const [sensitiveDetailsLoading, setSensitiveDetailsLoading] =
        useState(false);

    const [freezing, setFreezing] = useState(false);

    const [refreshing, setRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);

    const [showCardConsole, setShowCardConsole] = useState(false);
            
    const DEFAULT_SETTINGS = {
            online_ecommerce: true,
            contactless_nfc: true,
            international_transactions: false,
            daily_pos_online_limit: 100000,
            daily_atm_limit: 50000,
            spent_today: 35000,
        };

        const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    // Update card after CardConsole changes it.
        const handleCardUpdated = useCallback((updatedCard) => {
            if (!updatedCard?.id) return;

            setCards(previous =>
                previous.map(item =>
                    String(item.id) === String(updatedCard.id)
                        ? {
                            ...item,
                            ...updatedCard,
                        }
                        : item
                )
            );
        }, []);

        // Update Change after handleCardSettings CardConsole changes the balance.
        const handleBalanceUpdated = useCallback((updatedAccount) => {
            if (!updatedAccount) return;

            setAccount(previous => ({
                ...(previous || {}),
                ...updatedAccount,
            }));
        }, []);
    
    const handleCardSettings = () => {
        setShowCardConsole(true);
    };


    const handleFreezeCard = async () => {
    if (!selectedCard?.id || freezing) {
        console.log("Cannot update card:", {
            cardId: selectedCard?.id,
            freezing,
        });
        return;
    }

    // Read the current status from the selected card.
    const currentlyFrozen =
        String(selectedCard.status || "").toLowerCase() === "frozen";

    const nextStatus = currentlyFrozen ? "active" : "frozen";

    console.log("Card status request:", {
        cardId: selectedCard.id,
        currentStatus: selectedCard.status,
        nextStatus,
    });

    try {
        setFreezing(true);
        showProcessing();

        const response = await api.patch(
            `/api/cards/${selectedCard.id}/status`,
            {
                status: nextStatus,
            }
        );

        console.log("CARD STATUS RESPONSE:", response.data);

        const result = response.data?.data ?? response.data;

        if (result?.success === false) {
            throw new Error(
                result.message || "Unable to update card status."
            );
        }

        const updatedCard = {
            ...selectedCard,
            ...(result?.card || {}),
            status: result?.card?.status || nextStatus,
        };

        // Update the correct card in the CardsScreen state.
        setCards(previous =>
            previous.map(item =>
                String(item.id) === String(selectedCard.id)
                    ? {
                        ...item,
                        ...updatedCard,
                    }
                    : item
            )
        );

        // Hide sensitive details after freezing or unfreezing.
        setShowNumber(false);
        setShowCVV(false);
        setFullCardNumber("");
        setCvv("");

        Alert.alert(
            "Card Updated",
            nextStatus === "frozen"
                ? "Your card has been frozen successfully."
                : "Your card has been unfrozen successfully."
        );

    } catch (error) {
        console.error("CARD STATUS ERROR:", {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
        });

        Alert.alert(
            "Card Update Failed",
            error.response?.data?.message ||
                error.message ||
                "We could not update your card. Please try again."
        );

    } finally {
        setFreezing(false);
        hideProcessing();
    }
};




    const handleAddMoney = async ({ amount, paymentSource }) => {
    try {
        const response = await api.post("/api/account/demo-credit", {
            amount,
            payment_source: paymentSource,
        });

        console.log("ADD MONEY RESPONSE:", response.data);

        const result = response.data?.data ?? response.data;

        if (result?.success === false) {
            throw new Error(result.message || "Unable to add money.");
        }

        // Refresh account/card screen data.
        await fetchCards(true);

        return {
            status: "success",
            balance:
                result?.account?.balance ??
                result?.balance,
        };

    } catch (error) {
        console.log(
            "ADD MONEY ERROR:",
            error.response?.data || error.message
        );

        return {
            status: "error",
            message:
                error.response?.data?.message ||
                error.message ||
                "Unable to add money.",
        };
    }
};

const fetchCardSettings = async (cardId) => {
    if (!cardId) return;

    try {
        const response = await api.get(
            `/api/cards/${cardId}/controls`
        );

        console.log("CARD SETTINGS RESPONSE:", response.data);

        if (response.data?.success) {
            setSettings((previous) => ({
                ...previous,
                ...(response.data.settings || {}),
            }));
        }
    } catch (error) {
        console.log(
            "FETCH CARD SETTINGS ERROR:",
            error.response?.data || error.message
        );
    }
};
    const fetchCards = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            showProcessing();
        }

        try {
            setErrorMessage("");

            const response = await api.get("/api/cards");

            console.log("CARDS RESPONSE:", response.data);

            const raw =
                response.data?.data ??
                response.data;

            const result =
                raw?.cards ??
                response.data?.cards ??
                [];

            setCards(Array.isArray(result) ? result : []);

            const selectedCard = Array.isArray(result) ? result[0] : null;

            if (selectedCard?.id) {
                await fetchCardSettings(selectedCard.id);
            }

            setTransactions(
                raw?.transactions?.data ??
                raw?.transactions ??
                response.data?.transactions?.data ??
                response.data?.transactions ??
                []
            );

            // Clear sensitive information after refreshing.
            setFullCardNumber("");
            setCvv("");
            setShowNumber(false);
            setShowCVV(false);

        } catch (error) {
            console.log(
                "FETCH CARDS ERROR:",
                error.response?.data || error.message
            );

            setErrorMessage(
                error.response?.data?.message ||
                "Unable to load your cards. Please try again."
            );

        } finally {
            if (isRefresh) {
                setRefreshing(false);
            } else {
                hideProcessing();
            }
        }
    }, [showProcessing, hideProcessing]);

    // --------------------------------------------------
    // LOAD WHEN SCREEN IS FOCUSED Daily
    // --------------------------------------------------

    useFocusEffect(
        useCallback(() => {
            fetchCards();

        }, [fetchCards])
    );

    // --------------------------------------------------
    // SELECTED CARDS
    // --------------------------------------------------

    const debitCard = cards.find(item =>
        String(
            item.cardType ||
            item.card_type ||
            ""
        ).toLowerCase() === "debit"
    );

    const creditCard = cards.find(item =>
        String(
            item.cardType ||
            item.card_type ||
            ""
        ).toLowerCase() === "credit"
    );

    const selectedCard =
        activeCard === "debit"
            ? debitCard
            : creditCard;

    const isCredit = activeCard === "credit";

    // --------------------------------------------------
    // CARD NUMBER
    // --------------------------------------------------

    const cardNumber = String(
        selectedCard?.cardNumber ||
        selectedCard?.card_number ||
        selectedCard?.full_card_number ||
        selectedCard?.pan ||
        ""
    ).replace(/\D/g, "");

    const first4 = (
        cardNumber.length >= 4
            ? cardNumber.slice(0, 4)
            : String(
                selectedCard?.first4 ||
                selectedCard?.first_four ||
                selectedCard?.card_first4 ||
                selectedCard?.bin ||
                ""
            ).replace(/\D/g, "").slice(0, 4)
    );

    const last4 = (
        cardNumber.length >= 4
            ? cardNumber.slice(-4)
            : String(
                selectedCard?.last4 ||
                selectedCard?.last_four ||
                selectedCard?.card_last4 ||
                ""
            ).replace(/\D/g, "").slice(-4)
    ) || "••••";

    const cardHolder =
        selectedCard?.cardholderName ||
        selectedCard?.cardholder_name ||
        selectedCard?.name_on_card ||
        "ACCOUNT HOLDER";

    const expiry = selectedCard?.expiry || (
        selectedCard
            ? `${String(
                selectedCard.expiry_month || ""
            ).padStart(2, "0")}/${String(
                selectedCard.expiry_year || ""
            ).slice(-2)}`
            : "--/--"
    );

    const status = String(
        selectedCard?.status ||
        selectedCard?.card_status ||
        "pending"
    ).toLowerCase();

    const isFrozen = status === "frozen";

    // --------------------------------------------------
    // FORMAT CARD NUMBER
    // --------------------------------------------------

    const formatCardNumber = value => {
        const digits = String(value || "").replace(/\D/g, "");

        return digits
            .replace(/(.{4})/g, "$1 ")
            .trim();
    };

    // --------------------------------------------------
    // SELECT CARD
    // --------------------------------------------------

    const selectCard = type => {
        setActiveCard(type);

        setShowNumber(false);
        setShowCVV(false);

        setFullCardNumber("");
        setCvv("");
    };

    // --------------------------------------------------
    // FETCH SENSITIVE CARD DETAILS
    // GET /api/cards/{id}/sensitive-details
    // --------------------------------------------------

    const fetchSensitiveDetails = async () => {
        if (!selectedCard?.id || sensitiveDetailsLoading) {
            return null;
        }

        setSensitiveDetailsLoading(true);
        showProcessing();

        try {
            const response = await api.get(
                `/api/cards/${selectedCard.id}/sensitive-details`
            );

            console.log(
                "SENSITIVE CARD RESPONSE:",
                response.data
            );

            const raw =
                response.data?.data ??
                response.data;

            const data =
                raw?.card ??
                raw;

            const number = String(
                data?.cardNumber ||
                data?.card_number ||
                data?.full_card_number ||
                data?.fullCardNumber ||
                data?.number ||
                data?.pan ||
                ""
            ).replace(/\D/g, "");

            const securityCode = String(
                data?.cvv ||
                data?.cardCvv ||
                data?.card_cvv ||
                data?.security_code ||
                ""
            );

            if (number.length < 12) {
                throw new Error(
                    "The complete card number was not returned by the server."
                );
            }

            setFullCardNumber(number);
            setCvv(securityCode);

            return {
                number,
                cvv: securityCode,
            };

        } catch (error) {
            console.log(
                "SENSITIVE CARD DETAILS ERROR:",
                error.response?.data || error.message
            );

            Alert.alert(
                "Card Details",
                error.response?.data?.message ||
                error.message ||
                "Unable to retrieve your card details."
            );

            return null;

        } finally {
            setSensitiveDetailsLoading(false);
            hideProcessing();
        }
    };

    // --------------------------------------------------
    // REVEAL CARD NUMBER
    // --------------------------------------------------

    const handleToggleCardNumber = async () => {
        if (showNumber) {
            setShowNumber(false);
            return;
        }

        if (!fullCardNumber) {
            const details = await fetchSensitiveDetails();

            if (!details?.number) {
                return;
            }
        }

        setShowNumber(true);
    };

    // --------------------------------------------------
    // REVEAL CVV
    // --------------------------------------------------

    const handleToggleCVV = async () => {
        if (showCVV) {
            setShowCVV(false);
            return;
        }

        if (!cvv) {
            const details = await fetchSensitiveDetails();

            if (!details?.cvv) {
                return;
            }
        }

        setShowCVV(true);
    };

    // --------------------------------------------------
    // COPY CARD NUMBER
    // --------------------------------------------------

    const handleCopy = async () => {
        if (!selectedCard) return;

        try {
            let number = fullCardNumber;

            if (!number) {
                const details = await fetchSensitiveDetails();

                number = details?.number;
            }

            if (!number) {
                Alert.alert(
                    "Card Details Unavailable",
                    "Unable to retrieve your complete card number."
                );

                return;
            }

            await Clipboard.setStringAsync(number);

            Alert.alert(
                "Copied",
                "Your card number has been copied."
            );

        } catch (error) {
            console.log(
                "COPY CARD NUMBER ERROR:",
                error
            );

            Alert.alert(
                "Error",
                "Unable to copy card number."
            );
        }
    };

     
     
    
    const renderCard = () => (
        <View
            className={`mx-[22px] rounded-[30px] overflow-hidden ${
                isCredit
                    ? "bg-gray-900"
                    : isFrozen
                        ? "bg-gray-900"
                        : "bg-[#063B78]"
            }`}
            style={{
                minHeight: 410,
                elevation: 10,
                shadowColor: "#000",
                shadowOpacity: 0.2,
                shadowRadius: 12,
                shadowOffset: {
                    width: 0,
                    height: 7,
                },
            }}
        >
            {/* BACKGROUND DECORATION */}

            {isCredit ? (
                <>
                    <View className="absolute w-[210px] h-[210px] rounded-full bg-[#6B5929] opacity-25 -right-5 -top-5" />

                    <View className="absolute w-[250px] h-[250px] rounded-full bg-[#34343B] opacity-30 -right-[90px] -bottom-[100px]" />
                </>
            ) : isFrozen ? (
                <>
                    <View className="absolute w-[210px] h-[210px] rounded-full bg-gray-300 opacity-20 -right-5 -top-5" />

                    <View className="absolute w-[250px] h-[250px] rounded-full bg-gray-400 opacity-20 -right-[90px] -bottom-[100px]" />
                </>
            ) : (
                <>
                    <View className="absolute w-[300px] h-[300px] rounded-full bg-[#1457A0] opacity-40 -right-[110px] -top-[100px]" />

                    <View className="absolute w-[260px] h-[260px] rounded-full bg-[#2671BD] opacity-20 -left-[35px] -bottom-[100px]" />
                </>
            )}

            <View className="p-7 flex-1">

                {/* BANK NAME AND BRAND */}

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

                    {isCredit ? (
                        <View className="bg-[#665525] rounded-lg px-2 py-2">
                            <Text className="text-yellow-300 text-[9px] font-extrabold">
                                MARQUEE WORLD
                            </Text>
                        </View>
                    ) : (
                        <View className="bg-white/15 rounded-lg px-2 py-1">
                            <Text className="text-white text-[8px] font-bold">
                                DIGITAL
                            </Text>
                        </View>
                    )}

                    {!isCredit && (
                        <View
                            className={`rounded-full px-3 py-2 flex-row items-center ml-2 ${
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
                    )}
                </View>

                {/* CHIP AND CONTACTLESS money*/}

                <View className="flex-row justify-between items-center mt-4">

                    <View className="w-[62px] h-[45px] rounded-lg bg-[#F8B51B] border-2 border-[#D18A08] items-center justify-center overflow-hidden">
                        <View className="absolute w-[1.5px] h-full bg-[#9C6A12]" />

                        <View className="absolute h-[1.5px] w-full bg-[#9C6A12]" />

                        <View className="flex-row">
                            <View className="w-[15px] h-[28px] border-r border-[#9C6A12]" />

                            <View className="w-[15px] h-[28px] border-l border-[#9C6A12]" />
                        </View>
                    </View>

                    <View
                        className={`w-[31px] h-[31px] rounded-full items-center justify-center ${
                            isCredit
                                ? "bg-yellow-500"
                                : "bg-white"
                        }`}
                    >
                        <Wifi
                            size={19}
                            color={
                                isCredit
                                    ? "#171717"
                                    : "#174B91"
                            }
                            style={{
                                transform: [{ rotate: "90deg" }],
                            }}
                        />
                    </View>
                </View>

                {/* CARD NUMBER */}

                <View className="flex-row items-center mt-5 pr-1">

                    <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.65}
                        className="text-white text-[13px] font-bold tracking-[1.5px] flex-1"
                    >
                        {showNumber && fullCardNumber
                            ? formatCardNumber(fullCardNumber)
                            : `${first4 || "••••"} •••• •••• ${last4}`}
                    </Text>

                    <TouchableOpacity
                        onPress={handleToggleCardNumber}
                        hitSlop={8}
                        disabled={sensitiveDetailsLoading}
                    >
                        {showNumber ? (
                            <EyeOff size={19} color="#FFFFFF" />
                        ) : (
                            <Eye size={19} color="#FFFFFF" />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleCopy}
                        className="ml-3"
                        hitSlop={8}
                    >
                        <Copy size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                {/* HOLDER, EXPIRY AND CVV */}

                <View className="flex-row items-end mt-auto mb-12 pr-7">

                    <View className="flex-1 mr-2">
                        <Text className="text-white/60 text-[9px] font-bold">
                            CARD HOLDER
                        </Text>

                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            className="text-white text-[12px] font-bold mt-2"
                        >
                            {String(cardHolder).toUpperCase()}
                        </Text>
                    </View>

                    <View className="ml-3">
                        <Text className="text-white/60 text-[9px] font-bold">
                            VALID THRU
                        </Text>

                        <Text className="text-white text-[12px] font-bold mt-2">
                            {expiry}
                        </Text>
                    </View>

                    <View className="ml-3">
                        <Text className="text-white/60 text-[9px] font-bold">
                            CVV
                        </Text>

                        <View className="flex-row items-center mt-2">
                            <Text className="text-white text-[13px] font-bold">
                                {showCVV && cvv ? cvv : "•••"}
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

                {/* CREDIT CARD BRANDING */}

                {isCredit && (
                    <View className="absolute right-[25px] bottom-[87px] items-center">
                        <View className="flex-row items-center">
                            <View className="w-[22px] h-[22px] rounded-full bg-[#EB001B]" />

                            <View className="w-[22px] h-[22px] rounded-full bg-[#F79E1B] -ml-2 opacity-95" />
                        </View>

                        <Text className="text-white text-[8px] mt-1">
                            mastercard
                        </Text>
                    </View>
                )}

                {/* PLATINUM LABEL */}

                {!isCredit && (
                    <View className="absolute right-5 top-[190px] bg-white/20 rounded-xl px-2 py-3 items-center">
                        {"PLATINUM".split("").map((letter, index) => (
                            <Text
                                key={index}
                                className="text-white text-[9px] leading-[13px]"
                            >
                                {letter}
                            </Text>
                        ))}
                    </View>
                )}

                {/* CARD TYPE AND STATUS */}

                <View className="flex-row items-center justify-between">
                    <Text
                        className={`text-[10px] tracking-[2px] ${
                            isCredit
                                ? "text-yellow-400"
                                : "text-[#D6B66B]"
                        }`}
                    >
                        {isCredit ? "MARQUEE WORLD" : ""}
                    </Text>

                    <Text
                        className={`text-[9px] font-bold ${
                            isFrozen
                                ? "text-red-300"
                                : "text-white/70"
                        }`}
                    >
                        {isCredit
                            ? status.toUpperCase()
                            : ""}
                    </Text>
                </View>

                <View className="h-[1px] bg-white/20 my-5" />

                {
                    !isCredit && 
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
                            disabled={freezing || !selectedCard?.id}
                            className={`flex-1 border-2 rounded-2xl py-4 flex-row items-center justify-center ml-2 ${
                                isFrozen
                                    ? "bg-red-500/10 border-red-500"
                                    : "bg-white/10 border-white/60"
                            } ${freezing ? "opacity-50" : ""}`}
                        >
                            <Lock
                                size={18}
                                color={isFrozen ? "#EF4444" : "#FFFFFF"}
                            />

                            <Text
                                className={`text-sm font-bold ml-2 ${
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

                }

            </View>
        </View>
    );

    // --------------------------------------------------
    // NO CARD AVAILABLE
    // --------------------------------------------------

    const renderNoCard = () => (
        <View className="mx-[22px] rounded-[25px] bg-white p-7 items-center">
            <CreditCard size={45} color="#64748B" />

            <Text className="text-[#102B49] text-base font-bold mt-4">
                No {activeCard} card found
            </Text>

            <Text className="text-slate-500 text-xs text-center mt-2">
                Your {activeCard} card has not been issued yet.
            </Text>
        </View>
    );

    // --------------------------------------------------
    // MAIN SCREEN
    // --------------------------------------------------

    return (
        <SafeAreaView
            className="flex-1 bg-[#F5F7FB]"
            edges={["top", "left", "right"]}
        >
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#FFFFFF"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchCards(true)}
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 35,
                }}
            >
                <DigitalCardHeader />

                {/* CARD SELECTOR */}

                <View className="mx-[22px] mt-2 mb-3 bg-[#E2E8F0] rounded-[18px] p-1 flex-row">

                    <TouchableOpacity
                        onPress={() => selectCard("debit")}
                        className={`flex-1 py-4 rounded-[15px] flex-row items-center justify-center ${
                            !isCredit ? "bg-white" : ""
                        }`}
                    >
                        <CreditCard
                            size={18}
                            color={
                                !isCredit
                                    ? "#17456F"
                                    : "#64748B"
                            }
                        />

                        <Text
                            className={`ml-2 text-[12px] ${
                                !isCredit
                                    ? "text-[#17456F] font-bold"
                                    : "text-slate-500"
                            }`}
                        >
                            Platinum Debit Card
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => selectCard("credit")}
                        className={`flex-1 py-4 rounded-[15px] flex-row items-center justify-center ${
                            isCredit ? "bg-white" : ""
                        }`}
                    >
                        <Star
                            size={18}
                            color={
                                isCredit
                                    ? "#063B70"
                                    : "#64748B"
                            }
                            fill={
                                isCredit
                                    ? "#063B70"
                                    : "#64748B"
                            }
                        />

                        <Text
                            className={`ml-2 text-[12px] ${
                                isCredit
                                    ? "text-[#063B70] font-bold"
                                    : "text-slate-500"
                            }`}
                        >
                            Marquee Credit Card
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* ERROR */}

                {!!errorMessage && (
                    <View className="mx-[22px] mb-4 bg-red-50 border border-red-200 rounded-xl p-4">
                        <Text className="text-red-600 text-xs">
                            {errorMessage}
                        </Text>

                        <TouchableOpacity
                            onPress={() => fetchCards()}
                            className="mt-3"
                        >
                            <Text className="text-red-700 font-bold text-xs">
                                Try Again
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* SELECTED CARD */}

                {selectedCard ? (
                    <>
                        {renderCard()}

                        {/* CARD MANAGEMENT Money /api/cards */}

                        <View className="mx-[22px]">
                            <CardManagement
                                onAddMoney={() => setShowAddMoneyModal(true)}
                                selectedCard={selectedCard}
                                transactions={transactions}
                                onFreeze={handleFreezeCard}
                                setShowCardConsole={setShowCardConsole}
                                showCardConsole={showCardConsole}
                                settings={settings} setSettings={setSettings}
                            />
                        </View>
                    </>
                ) : (
                    renderNoCard()
                )}

            </ScrollView>

            <CardConsole
                visible={showCardConsole}
                onClose={() => setShowCardConsole(false)}
                onCardUpdated={handleCardUpdated}
                onBalanceUpdated={handleBalanceUpdated}
            />
            <AddMoneyModal
                visible={showAddMoneyModal}
                onClose={() => setShowAddMoneyModal(false)}
                balance={0}
                accountNumber="----"
                onAddMoney={handleAddMoney}
                accountType={account?.account_type || "Savings Account"}
            />
        </SafeAreaView>
    );
};

export default CardsScreen;
