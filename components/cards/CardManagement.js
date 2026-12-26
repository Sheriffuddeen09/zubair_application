
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import {
    Fuel,
    Globe2,
    Hash,
    LockKeyhole,
    Plane,
    Plus,
    Radio,
    ShieldCheck,
    ShoppingCart,
    SlidersHorizontal,
    Wallet,
    X
} from "lucide-react-native";

import api from "../../app/Api/axios";
import { useProcessing } from "../../context/ProcessingContext";

const BLUE = "#063B70";
 

const money = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
};


const formatINR = (amount) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
};

function DailySpendLimit({
    dailyLimit = 100000,
    spentToday = 35000,
}) {
    const limit = Math.max(Number(dailyLimit) || 0, 0);

    const spent = Math.min(
        Math.max(Number(spentToday) || 0, 0),
        limit
    );

    const available = Math.max(limit - spent, 0);

    const progress = limit > 0
        ? Math.min((spent / limit) * 100, 100)
        : 0;

    return (
        <View
            style={{
                backgroundColor: "#FFFFFF",
                borderWidth: 1.5,
                borderColor: "#E2E8F0",
                borderRadius: 23,
                paddingHorizontal: 21,
                paddingVertical: 21,
                marginTop: 10,
            }}
        >
            <View
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 14,
                }}
            >
                <Text style={{
                    color: "#263445",
                    fontSize: 14,
                    fontWeight: "700",
                    flex: 1,
                }}>
                    Daily Spend Limit (POS & Online)
                </Text>

                <Text style={{
                    color: "#003766",
                    fontSize: 17,
                    fontWeight: "900",
                    marginLeft: 8,
                }}>
                    {formatINR(limit)}
                </Text>
            </View>

            <View style={{
                height: 11,
                width: "100%",
                backgroundColor: "#E2E8F0",
                borderRadius: 20,
                overflow: "hidden",
                marginBottom: 14,
            }}>
                <View style={{
                    width: `${progress}%`,
                    height: "100%",
                    backgroundColor: "#003766",
                    borderRadius: 20,
                }} />
            </View>

            <View style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
            }}>
                <Text style={{
                    color: "#8490A0",
                    fontSize: 12,
                    fontWeight: "600",
                }}>
                    Spent today: {formatINR(spent)}
                </Text>

                <Text style={{
                    color: "#438653",
                    fontSize: 12,
                    fontWeight: "800",
                }}>
                    Available: {formatINR(available)}
                </Text>
            </View>
        </View>
    );
}
export default function CardManagement({
    selectedCard,
    transactions = [],
    onAddMoney,
    onFreeze,
    setShowCardConsole, settings, setSettings 
}) {
    const { showProcessing, hideProcessing } = useProcessing();

    const cardId = selectedCard?.id;
    const currency = selectedCard?.currency || "INR";


   

    const [loading, setLoading] = useState(true);
    const [savingSetting, setSavingSetting] = useState("");

    const [modal, setModal] = useState(false)
    const [isInGooglePay, setIsInGooglePay] = useState(false);
    const [googlePayLoading, setGooglePayLoading] = useState(false);
    const [googlePayMessage, setGooglePayMessage] = useState("");
    const [pin, setPin] = useState("");
    const [pinConfirmation, setPinConfirmation] = useState("");

    const [submitting, setSubmitting] = useState(false);


    const isFrozen =
    String(selectedCard?.status || "active").toLowerCase() === "frozen";


    useEffect(() => {
    if (!googlePayMessage) return;

    const timer = setTimeout(() => {
        setGooglePayMessage("");
    }, 4000);

    return () => clearTimeout(timer);
}, [googlePayMessage]);


const addGooglePay = async () => {
    if (!cardId || isInGooglePay || googlePayLoading) return;

    setGooglePayLoading(true);
    setGooglePayMessage("");

    try {
        const response = await api.post(
            `/api/cards/${cardId}/google-pay/demo-tokenize`
        );

        const result = response.data?.data ?? response.data;

        if (!result?.success) {
            throw new Error(
                result?.message || "Unable to tokenize your card."
            );
        }

        setIsInGooglePay(true);

        setGooglePayMessage(
            "Digital card successfully tokenized into wallet."
        );

    } catch (error) {
        Alert.alert(
            "Google Pay",
            error.response?.data?.message ||
                error.message ||
                "Unable to add your card to Google Pay."
        );
    } finally {
        setGooglePayLoading(false);
    }
};


useEffect(() => {
    setIsInGooglePay(
        selectedCard?.google_pay_status === "tokenized"
    );
}, [selectedCard?.id, selectedCard?.google_pay_status]);



    const fetchControls = useCallback(async () => {
        if (!cardId) {
            setLoading(false);
            return;
        }

        setLoading(true);

        try {
            const response = await api.get(
                `/api/cards/${cardId}/controls`
            );

            if (response.data?.success && response.data?.controls) {
                setSettings(previous => ({
                    ...previous,
                    ...response.data.controls,
                }));
            }
        } catch (error) {
            console.log(
                "CARD CONTROLS ERROR:",
                error.response?.data || error.message
            );
        } finally {
            setLoading(false);
        }
    }, [cardId]);

    useEffect(() => {
        fetchControls();
    }, [fetchControls]);

     
const updateSetting = async (key, value) => {
    if (!cardId || savingSetting) return;

    const previousValue = settings[key];

    setSettings(previous => ({
        ...previous,
        [key]: value,
    }));

    setSavingSetting(key);

    try {
        const response = await api.patch(
            `/api/cards/${cardId}/settings`,
            {
                [key]: value,
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message ||
                "Unable to update this setting."
            );
        }

        const updatedCard = response.data?.card;

        if (updatedCard) {
            setSettings(previous => ({
                ...previous,
                card_active_status:
                    updatedCard.card_active_status ?? previous.card_active_status,
                contactless_nfc:
                    updatedCard.contactless_nfc ?? previous.contactless_nfc,
                international_transactions:
                    updatedCard.international_transactions ?? previous.international_transactions,
                daily_pos_online_limit:
                    updatedCard.daily_pos_online_limit ?? previous.daily_pos_online_limit,
                daily_atm_limit:
                    updatedCard.daily_atm_limit ?? previous.daily_atm_limit,
            }));
        }

    } catch (error) {
        setSettings(previous => ({
            ...previous,
            [key]: previousValue,
        }));

        Alert.alert(
            "Card Settings",
            error.response?.data?.message ||
            error.message ||
            "Unable to update this setting."
        );
    } finally {
        setSavingSetting("");
    }
};

    const openLimitModal = () => {
    setShowCardConsole(true);
};


    const changePin = async () => {
        if (!/^\d{4}$/.test(pin)) {
            Alert.alert("Change PIN", "Enter a valid 4-digit PIN.");
            return;
        }

        if (pin !== pinConfirmation) {
            Alert.alert("Change PIN", "Your PINs do not match.");
            return;
        }

        setSubmitting(true);
        showProcessing();

        try {
            const response = await api.post(
                `/api/cards/${cardId}/pin`,
                {
                    pin,
                    pin_confirmation: pinConfirmation,
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to change your PIN."
                );
            }

            setPin("");
            setPinConfirmation("");

            Alert.alert(
                "PIN Updated",
                response.data?.message || "Your PIN was updated."
            );
        } catch (error) {
            Alert.alert(
                "Change PIN",
                error.response?.data?.message ||
                error.message ||
                "Unable to change your PIN."
            );
        } finally {
            setSubmitting(false);
            hideProcessing();
        }
    };

     

    const spentToday = settings.spent_today == null
        ? null
        : Number(settings.spent_today);

    const dailyLimit = Number(
        settings.daily_pos_online_limit || 0
    );

    const available = spentToday == null
        ? null
        : Math.max(dailyLimit - spentToday, 0);

    const progress = spentToday == null || dailyLimit <= 0
        ? 0
        : Math.min((spentToday / dailyLimit) * 100, 100);

    const recentTransactions = useMemo(() => {
        return Array.isArray(transactions)
            ? transactions.slice(0, 5)
            : [];
    }, [transactions]);

    // ---------------------------------------------
    // QUICK ACTION TILE Add Quick Daily
    // ---------------------------------------------

    const ActionTile = ({
        title,
        Icon,
        color,
        background,
        onPress,
    }) => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.75}
            className="flex-1 bg-white rounded-[21px] border border-[#E2E8F0] items-center justify-center py-4 mx-[3px]"
            style={{ minHeight: 132 }}
        >
            <View
                className="w-[52px] h-[52px] rounded-full items-center justify-center"
                style={{ backgroundColor: background }}
            >
                <Icon size={23} color={color} />
            </View>

            <Text className="text-[#173451] text-[12px] font-bold text-center mt-3">
                {title}
            </Text>
        </TouchableOpacity>
    );

    // ---------------------------------------------
    // SECURITY SETTING ROW nGPay
    // ---------------------------------------------
const SettingRow = ({
    title,
    description,
    Icon,
    settingKey,
}) => {
    const enabled = Boolean(settings[settingKey]);
    const saving = savingSetting === settingKey;
    const disabled = Boolean(savingSetting) || isFrozen;

    return (
        <View className="bg-white border border-[#E1E7EF] rounded-[23px] px-4 py-5 flex-row items-center mb-3">

            {/* ICON */}
            <View className="w-[50px] h-[50px] rounded-full bg-[#E9EFF7] items-center justify-center mr-4">
                <Icon size={23} color={BLUE} />
            </View>

            {/* TITLE AND DESCRIPTION */}
            <View className="flex-1 mr-2">
                <Text className="text-[#263746] text-[11px] font-semibold">
                    {title}
                </Text>

                <Text className="text-black text-[10px] leading-[19px] mt-1">
                    {description}
                </Text>
            </View>

            {/* LOADING OR CUSTOM /api/card PRESSABLE SWITCH */}
          
                <Pressable
                    onPress={() => updateSetting(settingKey, !enabled)}
                    disabled={disabled}
                    accessibilityRole="switch"
                    accessibilityState={{
                        checked: enabled,
                        disabled,
                    }}
                    style={{
                        width: 60,
                        height: 30,
                        borderRadius: 25,
                        backgroundColor: enabled
                            ? BLUE
                            : "#C9D1DB",
                        borderWidth: enabled ? 0 : 2,
                        borderColor: enabled
                            ? "transparent"
                            : "#596575",
                        justifyContent: "center",
                        paddingHorizontal: 4,
                        opacity: disabled ? 0.6 : 1,
                    }}
                >
                    <View
                        style={{
                            width: 22,
                            height: 22,
                            borderRadius: 20,
                            backgroundColor: "#FFFFFF",
                            alignSelf: enabled
                                ? "flex-end"
                                : "flex-start",
                        }}
                    />
                </Pressable>
        </View>
    );
};
    // ---------------------------------------------
    // RENDER
    // ---------------------------------------------

    if (!selectedCard) return null;

    return (
        <View className="mt-7">

            {/* QUICK CARD ACTIONS */}

            <Text className="text-[#173451] text-[15px] font-extrabold mb-4">
                Quick Card Actions
            </Text>

            {Boolean(googlePayMessage) && (
                <View className="bg-[#E8F5EA] border border-[#B7E2C0] rounded-2xl px-4 py-4 mt-4 flex-row items-center">
                    <View className="w-8 h-8 rounded-full bg-[#CDEBD3] items-center justify-center mr-3">
                        <ShieldCheck size={19} color="#287A3B" />
                    </View>

                    <Text className="flex-1 text-[#287A3B] text-[12px] font-bold">
                        {googlePayMessage}
                    </Text>
                </View>
            )}
            <View className="flex-row mx-[-3px]">

                <ActionTile
                    title={"Add\nMoney"}
                    Icon={Plus}
                    color="#287A3B"
                    background="#E8F5EA"
                    onPress={onAddMoney}
                />

                <ActionTile
                    title={"Freeze"}
                    Icon={LockKeyhole}
                    color={BLUE}
                    background="#E9EFF7"
                    onPress={onFreeze}
                />

                <ActionTile
                    title={"Change\nPIN"}
                    Icon={Hash}
                    color={BLUE}
                    background="#E9EFF7"
                    onPress={() => setModal(true)}
                />

                <ActionTile
                    title={"Set\nLimits"}
                    Icon={SlidersHorizontal}
                    color={BLUE}
                    background="#E9EFF7"
                    onPress={openLimitModal}
                />

                <ActionTile
                    title={
                        googlePayLoading
                            ? "Adding..."
                            : isInGooglePay
                                ? "In GPay ✓"
                                : "Add\nGPay"
                    }
                    Icon={Wallet}
                    color={isInGooglePay ? "#287A3B" : "#D7353B"}
                    background={isInGooglePay ? "#E8F5EA" : "#FCEAEC"}
                    onPress={addGooglePay}
                />
            </View>

            {/* DAILY SPENDING Change LIMIT */}
            <DailySpendLimit
                    dailyLimit={settings.daily_pos_online_limit}
                    spentToday={settings.spent_today}
                />
            
            {/* SECURITY & CHANNEL PREFERENCES */}

            <View className="mt-8">
                <Text className="text-[#173451] text-[15px] font-extrabold">
                    Security & Channel Preferences
                </Text>

                <Text className="text-black text-[11px] mt-1 mb-5">
                    Toggle individual channels instantly in real time
                </Text>

                <SettingRow
                    title="Online E-Commerce Transactions"
                    description="Amazon, Flipkart, Swiggy, Uber & online merchants"
                    Icon={ShoppingCart}
                    settingKey="online_ecommerce"
                />

                <SettingRow
                    title="Contactless Tap & Pay (NFC)"
                    description="PIN-less payments up to ₹5,000 at store POS terminals"
                    Icon={Radio}
                    settingKey="contactless_nfc"
                />

                <SettingRow
                    title="International Card Usage"
                    description="Allows foreign currency transactions & global travel spends"
                    Icon={Globe2}
                    settingKey="international_transactions"
                />
            </View>

            {/* RECENT CARD SPENDS */}

            <View className="mt-7">
                <View className="flex-row items-center justify-between mb-4">
                    <Text className="text-[#173451] text-[15px] font-extrabold">
                        Recent Card Spends
                    </Text>

                    <View className="bg-[#E7EEF7] rounded-full px-3 py-2">
                        <Text className="text-[#315475] text-[11px] font-bold">
                            {transactions.length} Transactions
                        </Text>
                    </View>
                </View>

                <View className="bg-white border border-[#E1E7EF] rounded-[22px] p-4">

                    {recentTransactions.length === 0 ? (
                        <View className="items-center py-7">
                            <View className="w-[52px] h-[52px] rounded-full bg-[#E9EFF7] items-center justify-center">
                                <Wallet size={24} color={BLUE} />
                            </View>

                            <Text className="text-[#173451] font-bold mt-3">
                                No card transactions yet
                            </Text>

                            <Text className="text-black text-xs mt-1 text-center">
                                Your recent card purchases will appear here.
                            </Text>
                        </View>
                    ) : (
                        recentTransactions.map((item, index) => (
                            <View
                                key={item.id || index}
                                className="flex-row items-center py-3 border-b border-[#E8EDF3]"
                            >
                                <View className="w-[42px] h-[42px] rounded-full bg-[#E9EFF7] items-center justify-center mr-3">
                                    <ShoppingCart
                                        size={19}
                                        color={BLUE}
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[#263746] text-[13px] font-bold">
                                        {item.description ||
                                            item.merchant ||
                                            "Card transaction"}
                                    </Text>

                                    <Text className="text-black text-[11px] mt-1">
                                        {item.created_at
                                            ? new Date(
                                                item.created_at
                                            ).toLocaleDateString()
                                            : "Transaction"}
                                    </Text>
                                </View>

                                <Text className="text-[#173451] text-[13px] font-extrabold">
                                    {money(
                                        item.currency || currency
                                    )}
                                </Text>
                            </View>
                        ))
                    )}
                </View>
            </View>

            {/* DIGITAL CARD PRIVILEGES */}

            <View className="mt-8">
                <Text className="text-[#173451] text-[15px] font-extrabold mb-4">
                    Digital Card Privileges
                </Text>

                <View className="bg-[#EFF3F9] rounded-[25px] px-4">

                    <Privilege
                        Icon={Plane}
                        title="Airport Lounge Access"
                        description="2 complimentary domestic airport lounge visits per calendar quarter"
                    />

                    <Privilege
                        Icon={Fuel}
                        title="1% Fuel Surcharge Waiver"
                        description="Valid at all fuel stations across India for spends ₹400 - ₹5,000"
                    />

                    <Privilege
                        Icon={ShieldCheck}
                        title="Zero Lost Card Liability"
                        description="Comprehensive cyber fraud & unauthorized transaction cover up to ₹1,00,000"
                        last
                    />

                </View>
            </View>

            {/* ACTION MODALS Daily Add\nMoney */}

            <Modal
                visible={modal}
                transparent
                animationType="slide"
                onRequestClose={() => setModal(false)}
            >
                <View className="flex-1 bg-black/40 justify-end">

                    <View className="bg-white rounded-t-[30px] p-6">

                        <View className="flex-row items-center justify-between mb-6">
                            <Text className="text-[#173451] text-[19px] font-extrabold">
                            Change Card PIN"
                            </Text>

                            <TouchableOpacity
                                onPress={() => setModal(false)}
                                className="w-9 h-9 rounded-full bg-[#F0F3F7] items-center justify-center"
                            >
                                <X size={20} color="#334155" />
                            </TouchableOpacity>
                        </View>

                        {modal && (
                            <>
                                <Text className="text-[#64748B] text-sm mb-4">
                                    Enter and confirm your new 4-digit card PIN.
                                </Text>

                                <TextInput
                                    value={pin}
                                    onChangeText={value =>
                                        setPin(value.replace(/\D/g, "").slice(0, 4))
                                    }
                                    placeholder="New 4-digit PIN"
                                    keyboardType="number-pad"
                                    secureTextEntry
                                    maxLength={4}
                                    className="border border-[#E1E7EF] rounded-xl p-4 mb-3 text-[#173451]"
                                />

                                <TextInput
                                    value={pinConfirmation}
                                    onChangeText={value =>
                                        setPinConfirmation(
                                            value.replace(/\D/g, "").slice(0, 4)
                                        )
                                    }
                                    placeholder="Confirm new PIN"
                                    keyboardType="number-pad"
                                    secureTextEntry
                                    maxLength={4}
                                    className="border border-[#E1E7EF] rounded-xl p-4 mb-5 text-[#173451]"
                                />

                                <PrimaryButton
                                    title="Change PIN"
                                    loading={submitting}
                                    onPress={changePin}
                                />
                            </>
                        )}

                    </View>
                </View>
            </Modal>

        </View>
    );
}



function Privilege({ Icon, title, description, last }) {
    return (
        <View
            className={`flex-row items-center py-4 ${
                last ? "" : "border-b border-[#DCE4EE]"
            }`}
        >
            <View className="w-[46px] h-[46px] rounded-full bg-[#E2EAF4] items-center justify-center mr-4">
                <Icon size={22} color="#063B70" fill="#063B70" />
            </View>

            <View className="flex-1">
                <Text className="text-[#173451] text-[14px] font-extrabold">
                    {title}
                </Text>

                <Text className="text-[#8290A3] text-[12px] leading-[19px] mt-1">
                    {description}
                </Text>
            </View>
        </View>
    );
}

function PrimaryButton({ title, onPress, loading }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={loading}
            className="bg-[#063B70] rounded-xl h-[54px] items-center justify-center mt-2"
        >
            {loading ? (
                <ActivityIndicator color="#FFFFFF" />
            ) : (
                <Text className="text-white font-extrabold text-[14px]">
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
}
