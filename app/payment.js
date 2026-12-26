
import { useCallback, useEffect, useState } from "react";

import {
    ActivityIndicator,
    Image,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
    ChevronRight,
    Landmark,
    QrCode,
    ReceiptText,
    RefreshCw,
    Send,
    Smartphone,
    Wallet,
} from "lucide-react-native";

 
import api from "../app/Api/axios";

 

import BankTransferModal from "../components/payment/BankTransferModal";
import BillPaymentModal from "../components/payment/BillPaymentModal";
import MobileRechargeModal from "../components/payment/MobileRechargeModal";
import PaymentScannerModal from "../components/payment/PaymentScannerModal";
import SendMoneyModal from "../components/payment/SendMoneyModal";
import UpiPaymentModal from "../components/payment/UpiPaymentModal";

// =============================================
// AUTHENTICATION
// =============================================

// Ensure the existing Axios instance sends the user's token.
api.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem("token");

        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }

        config.headers = config.headers || {};
        config.headers.Accept = "application/json";

        return config;
    },
    (error) => Promise.reject(error)
);

const paymentApi = api;

// =============================================
// PAYMENT OPTIONS
// =============================================

const PAYMENT_OPTIONS = [
    {
        id: "scan",
        title: "Scan & Pay / Cheque\nScanner",
        description:
            "Scan UPI QR codes with live camera\nor scan & deposit cheques",
        icon: QrCode,
        color: "#1686BD",
        background: "#E0F3FC",
        tall: true,
    },
    {
        id: "send",
        title: "Send Money",
        description:
            "Transfer quickly to saved contacts\n& beneficiaries",
        badge: "Fast",
        badgeColor: "#E5F4E8",
        badgeText: "#438D53",
        icon: Send,
        color: "#287B45",
        background: "#E7F5E9",
    },
    {
        id: "upi",
        title: "UPI Payment",
        description:
            "Pay via UPI ID, VPA, Phone Number\nor QR",
        badge: "Instant",
        badgeColor: "#E6EEF7",
        badgeText: "#416482",
        icon: Wallet,
        color: "#073B68",
        background: "#E8EFF7",
    },
    {
        id: "bank",
        title: "Bank Transfer",
        description: "Bank transfers to registered accounts",
        badge: "24×7",
        badgeColor: "#FCE8EB",
        badgeText: "#D34B58",
        icon: Landmark,
        color: "#CE343B",
        background: "#FDEBED",
    },
    {
        id: "bill",
        title: "Bill Payment",
        description:
            "Electricity, Water, Gas, Broadband,\nDTH & other bills",
        badge: "Bills",
        badgeColor: "#FFF0DA",
        badgeText: "#B86A26",
        icon: ReceiptText,
        color: "#B84E18",
        background: "#FFF0D9",
    },
    {
        id: "recharge",
        title: "Mobile Recharge",
        description: "Recharge your mobile phone",
        badge: "Top Up",
        badgeColor: "#F3E7FC",
        badgeText: "#9745C1",
        icon: Smartphone,
        color: "#8729C4",
        background: "#F4E7FC",
    },
];

// =============================================
// HELPERS
// =============================================

const getAccountFromResponse = (responseData) => {
    const result = responseData?.data ?? responseData;

    if (result?.account) {
        return result.account;
    }

    if (result?.primary_account) {
        return result.primary_account;
    }

    if (result?.data?.account) {
        return result.data.account;
    }

    if (Array.isArray(result?.accounts)) {
        return (
            result.accounts.find((item) => item.primary) ||
            result.accounts[0] ||
            null
        );
    }

    return null;
};

const formatAccountBalance = (balance, currency = "INR") => {
    const amount = Number(balance ?? 0);

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency || "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `₹${amount.toFixed(2)}`;
    }
};
function PaymentCard({ item, onPress }) {

    const Icon = item.icon;

    return (
        <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onPress(item.id)}
            className={`bg-white border border-[#E1E7EF] rounded-[20px] px-5 flex-row items-center mb-4 ${
                item.tall ? "h-[130px] py-3" : "h-[116px]"
            }`}
            style={{
                shadowColor: "#102B45",
                shadowOffset: {
                    width: 0,
                    height: 1,
                },
                shadowOpacity: 0.035,
                shadowRadius: 3,
                elevation: 1,
            }}
        >
            <View
                className="w-[65px] h-[65px] rounded-full items-center justify-center"
                style={{ backgroundColor: item.background }}
            >
                <Icon
                    size={item.id === "scan" ? 31 : 29}
                    color={item.color}
                    strokeWidth={item.id === "send" ? 2.8 : 2.5}
                />
            </View>

            <View className="flex-1 ml-5 justify-center">
                <View className="flex-row items-center flex-wrap">
                    <Text className="text-[#102D49] text-[11px] font-bold">
                        {item.title}
                    </Text>

                    {item.badge && (
                        <View
                            className="px-[9px] py-[4px] rounded-md ml-3"
                            style={{ backgroundColor: item.badgeColor }}
                        >
                            <Text
                                className="text-[10px] font-bold tracking-[0.3px]"
                                style={{ color: item.badgeText }}
                            >
                                {item.badge}
                            </Text>
                        </View>
                    )}
                </View>

                <Text className="text-black text-[11px] mt-2">
                    {item.description}
                </Text>
            </View>

            <ChevronRight
                size={25}
                color="#91A1B3"
                strokeWidth={2.5}
            />
        </TouchableOpacity>
    );
}

// =============================================
// PAYMENT SCREEN
// =============================================

export default function PaymentScreen({
    onPaymentSelect,
    onTransferProceed,
    onBankTransferProceed,
    onUpiProceed,
    onBillPaymentProceed,
    onMobileRechargeProceed,
    onQrScanned,
    onGalleryImageSelected,
    onChequeCapture,
}) {
    const router = useRouter();

    // =========================================
    // DASHBOARD STATE
    // =========================================

    const [dashboard, setDashboard] = useState(null);
    const [account, setAccount] = useState(null);
    const [transactions, setTransactions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    // =========================================
    // MODAL STATES
    // =========================================

    const [scannerVisible, setScannerVisible] = useState(false);
    const [sendMoneyVisible, setSendMoneyVisible] = useState(false);
    const [upiVisible, setUpiVisible] = useState(false);
    const [bankTransferVisible, setBankTransferVisible] = useState(false);
    const [billPaymentVisible, setBillPaymentVisible] = useState(false);
    const [mobileRechargeVisible, setMobileRechargeVisible] = useState(false);
        
        const { action } = useLocalSearchParams();

        const [showUpiModal, setShowUpiModal] = useState(false);
        const [showBillPaymentModal, setShowBillPaymentModal] = useState(false);

        useEffect(() => {
            if (action === "upi") {
                setShowBillPaymentModal(false);
                setShowUpiModal(true);

                router.setParams({ action: "" });
            }

            if (action === "pay-bills") {
                setShowUpiModal(false);
                setShowBillPaymentModal(true);

                router.setParams({ action: "" });
            }
        }, [action]);


    const fetchDashboard = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            setErrorMessage("");

            // Existing Axios instance already contains the API base URL.
            // If its baseURL ends in /api, this calls /api/home.
            const response = await paymentApi.get("/api/home");

            const result = response.data?.data ?? response.data;

            const accountData = getAccountFromResponse(response.data);

            setDashboard(result);
            setAccount(accountData);
            setTransactions(result?.transactions ?? []);

            if (!accountData) {
                setErrorMessage(
                    "No account was found for your profile."
                );
            }

            return accountData;
        } catch (error) {
            console.log(
                "PAYMENT ACCOUNT ERROR:",
                error.response?.data || error.message
            );

            const message =
                error.response?.data?.message ||
                (error.response?.status === 401
                    ? "Your session has expired. Please log in again."
                    : "Unable to load your account. Please try again.");

            setErrorMessage(message);

            return null;
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // =========================================
    // INITIAL LOAD
    // =========================================

    useEffect(() => {
        fetchDashboard(true);
    }, [fetchDashboard]);

    // =========================================
    // REFRESH
    // =========================================

    const handleRefresh = useCallback(() => {
        if (loading || refreshing) return;

        setRefreshing(true);
        fetchDashboard(false);
    }, [fetchDashboard, loading, refreshing]);

    // =========================================
    // OPEN PAYMENT MODALS
    // =========================================

    const handlePaymentPress = useCallback(
        (id) => {
            switch (id) {
                case "scan":
                    setScannerVisible(true);
                    break;

                case "send":
                    // Open Send Money even if the account request
                    // has not returned an account yet.
                    setSendMoneyVisible(true);
                    break;

                case "upi":
                    setUpiVisible(true);
                    break;

                case "bank":
                    setBankTransferVisible(true);
                    break;

                case "bill":
                    setBillPaymentVisible(true);
                    break;

                case "recharge":
                    setMobileRechargeVisible(true);
                    break;

                default:
                    if (onPaymentSelect) {
                        onPaymentSelect(id);
                    } else {
                        router.push("/(tabs)/payment");
                    }
                    break;
            }
        },
        [onPaymentSelect, router]
    );

    // =========================================
    // CLOSE MODALS
    // =========================================

    const handleCloseScanner = useCallback(() => {
        setScannerVisible(false);
    }, []);

    const handleCloseSendMoney = useCallback(() => {
        setSendMoneyVisible(false);
    }, []);

    const handleCloseUpi = useCallback(() => {
        setShowUpiModal(false);
    }, []);

    const handleCloseBankTransfer = useCallback(() => {
        setBankTransferVisible(false);
    }, []);

    const handleCloseBillPayment = useCallback(() => {
        setShowBillPaymentModal(false)
    }, []);

    const handleCloseMobileRecharge = useCallback(() => {
        setMobileRechargeVisible(false);
    }, []);

    // =========================================
    // SCANNER CALLBACKS
    // =========================================

    const handleQrScanned = useCallback(
        (result) => {
            console.log("QR SCANNED:", result);
            onQrScanned?.(result);
        },
        [onQrScanned]
    );

    const handleGalleryImage = useCallback(
        (image) => {
            console.log("GALLERY IMAGE:", image?.uri);
            onGalleryImageSelected?.(image);
        },
        [onGalleryImageSelected]
    );

    const handleChequeCapture = useCallback(() => {
        console.log("CHEQUE CAPTURE REQUESTED");
        onChequeCapture?.();
    }, [onChequeCapture]);

    // =========================================
    // SEND MONEY CALLBACK
    // =========================================

    const handleTransferProceed = useCallback(
        (transfer) => {
            console.log("SEND MONEY TRANSACTION:", transfer);

            // Refresh account and transaction information.
            fetchDashboard(false);

            onTransferProceed?.(transfer);
        },
        [fetchDashboard, onTransferProceed]
    );

    // =========================================
    // UPI CALLBACKS
    // =========================================

    const handleUpiProceed = useCallback(
        (payment) => {
            console.log("UPI PAYMENT DETAILS:", payment);
            onUpiProceed?.(payment);
        },
        [onUpiProceed]
    );

    const handleUpiPaymentComplete = useCallback(
        (payment) => {
            console.log("UPI PAYMENT COMPLETED:", payment);
            fetchDashboard(false);
        },
        [fetchDashboard]
    );

    // =========================================
    // BANK TRANSFER CALLBACK
    // =========================================

    const handleBankTransferProceed = useCallback(
        (transfer) => {
            console.log("BANK TRANSFER DETAILS:", transfer);

            if (onBankTransferProceed) {
                onBankTransferProceed(transfer);
                return;
            }

            if (onTransferProceed) {
                onTransferProceed(transfer);
                return;
            }

            router.push({
                pathname: "/(tabs)/payment",
                params: {
                    type: "bank-transfer",
                },
            });
        },
        [onBankTransferProceed, onTransferProceed, router]
    );

    // =========================================
    // BILL PAYMENT CALLBACK
    // =========================================

    const handleBillPaymentProceed = useCallback(
        (payment) => {
            console.log("BILL PAYMENT DETAILS:", payment);

            if (onBillPaymentProceed) {
                onBillPaymentProceed(payment);
                return;
            }

            console.log(
                "Pass this bill payment object to your bill review screen:",
                payment
            );
        },
        [onBillPaymentProceed]
    );

    // =========================================
    // MOBILE RECHARGE CALLBACK
    // =========================================

    const handleMobileRechargeProceed = useCallback(
        (recharge) => {
            console.log("MOBILE RECHARGE DETAILS:", recharge);

            if (onMobileRechargeProceed) {
                onMobileRechargeProceed(recharge);
                return;
            }

            console.log(
                "Pass this recharge object to your recharge review screen:",
                recharge
            );
        },
        [onMobileRechargeProceed]
    );

    // =========================================
    // MAIN UI
    // =========================================

    return (
        <SafeAreaView className="flex-1 bg-[#F5F7FC]">
            <StatusBar
                backgroundColor="#FFFFFF"
                barStyle="dark-content"
            />

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor="#073B68"
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 115,
                }}
            >
                {/* HEADER */}

                <View className="bg-white px-7 pt-3 pb-6 border-b border-[#E5E9F0]">
                    <View className="flex-row items-center justify-between">
                        <Image
                            source={require("../assets/images/logo.png")}
                            style={{
                                width: 60,
                                height: 60,
                            }}
                            resizeMode="contain"
                        />

                        <View className="bg-[#E9EFF7] rounded-full px-4 py-[9px]">
                            <Text className="text-[#183C5D] text-[10px] font-extrabold">
                                PAYMENTS HUB
                            </Text>
                        </View>
                    </View>

                    <Text className="text-[#102D49] text-[18px] font-extrabold mt-5">
                        Transfers & Bill Payments
                    </Text>

                    <Text className="text-black text-[10px] tracking-[0.3px] mt-1">
                        Secure payments and transfers
                    </Text>
                </View>

                {/* ACCOUNT BALANCE */}

                <View className="px-[23px] pt-5">
                    <View className="bg-[#073B68] rounded-[20px] p-5">
                        <View className="flex-row items-center justify-between">
                            <Text className="text-white/80 text-[11px] font-semibold">
                                YOUR ACCOUNT BALANCE
                            </Text>

                            <TouchableOpacity
                                activeOpacity={0.7}
                                onPress={() => fetchDashboard(true)}
                                disabled={loading || refreshing}
                                className="w-9 h-9 rounded-full bg-white/15 items-center justify-center"
                            >
                                {loading || refreshing ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <RefreshCw
                                        size={17}
                                        color="#FFFFFF"
                                    />
                                )}
                            </TouchableOpacity>
                        </View>

                        {loading && !account ? (
                            <View className="py-4">
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />

                                <Text className="text-white/70 text-[11px] mt-2">
                                    Loading account...
                                </Text>
                            </View>
                        ) : account ? (
                            <>
                                <Text className="text-white text-[25px] font-extrabold mt-3">
                                    {formatAccountBalance(
                                        account.balance,
                                        account.currency || "NGN"
                                    )}
                                </Text>

                                <View className="flex-row items-center justify-between mt-4">
                                    <View className="flex-1">
                                        <Text className="text-white/60 text-[10px]">
                                            {account.account_name ||
                                                account.name ||
                                                account.account_type ||
                                                "Bank Account"}
                                        </Text>

                                        <Text className="text-white text-[12px] font-bold mt-1">
                                            Account ending{" "}
                                            {String(
                                                account.account_number ||
                                                account.number ||
                                                ""
                                            ).slice(-4) || "----"}
                                        </Text>
                                    </View>

                                    <View className="bg-white/15 rounded-full px-3 py-2">
                                        <Text className="text-white text-[9px] font-bold">
                                            ACTIVE ACCOUNT
                                        </Text>
                                    </View>
                                </View>
                            </>
                        ) : (
                            <View className="mt-3">
                                <Text className="text-white text-[12px]">
                                    {errorMessage ||
                                        "Account information unavailable."}
                                </Text>

                                <TouchableOpacity
                                    onPress={() => fetchDashboard(true)}
                                    className="bg-white rounded-lg self-start px-4 py-2 mt-3"
                                >
                                    <Text className="text-[#073B68] text-[11px] font-bold">
                                        Try Again
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>

                {/* PAYMENT OPTIONS */}

                <View className="px-[23px] pt-6">
                    <Text className="text-[#18344F] text-[18px] font-bold mb-3">
                        Select Payment Mode
                    </Text>

                    {PAYMENT_OPTIONS.map((item) => (
                        <PaymentCard
                            key={item.id}
                            item={item}
                            onPress={handlePaymentPress}
                        />
                    ))}
                </View>

                {/* RECENT TRANSACTIONS */}

                {transactions.length > 0 && (
                    <View className="px-[23px] pt-3">
                        <Text className="text-[#18344F] text-[16px] font-bold mb-3">
                            Recent Transactions
                        </Text>

                        {transactions.slice(0, 3).map((transaction, index) => (
                            <View
                                key={transaction.id || index}
                                className="bg-white rounded-[15px] border border-[#E1E7EF] p-4 mb-3 flex-row items-center"
                            >
                                <View className="w-10 h-10 rounded-full bg-[#E8EFF7] items-center justify-center">
                                    <Wallet
                                        size={18}
                                        color="#073B68"
                                    />
                                </View>

                                <View className="flex-1 ml-3">
                                    <Text className="text-[#18344F] text-[12px] font-bold">
                                        {transaction.description ||
                                            transaction.type ||
                                            "Transaction"}
                                    </Text>

                                    <Text className="text-gray-500 text-[10px] mt-1">
                                        {transaction.reference ||
                                            transaction.created_at ||
                                            ""}
                                    </Text>
                                </View>

                                <Text className="text-[#18344F] text-[12px] font-bold">
                                    {formatAccountBalance(
                                        transaction.amount,
                                        transaction.currency ||
                                            account?.currency ||
                                            "NGN"
                                    )}
                                </Text>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* =====================================
                PAYMENT MODALS
            ===================================== */}

            <PaymentScannerModal
                visible={scannerVisible}
                onClose={handleCloseScanner}
                onQrScanned={handleQrScanned}
                onGalleryImageSelected={handleGalleryImage}
                onChequeCapture={handleChequeCapture}
            />

            <SendMoneyModal
                visible={sendMoneyVisible}
                onClose={handleCloseSendMoney}
                api={paymentApi}
                account={account || {}}
                onProceed={handleTransferProceed}
            />

            <UpiPaymentModal
                visible={showUpiModal}
                onClose={handleCloseUpi}
                api={paymentApi}
                onProceed={handleUpiProceed}
                onPaymentComplete={handleUpiPaymentComplete}
            />

            <BankTransferModal
                visible={bankTransferVisible}
                onClose={handleCloseBankTransfer}
                onProceed={handleBankTransferProceed}
                api={paymentApi}
                account={account || {}}
            />

            <BillPaymentModal
                visible={showBillPaymentModal}
                onClose={handleCloseBillPayment}
                onProceed={handleBillPaymentProceed}
            />

            <MobileRechargeModal
                visible={mobileRechargeVisible}
                onClose={handleCloseMobileRecharge}
                onProceed={handleMobileRechargeProceed}
            />
        </SafeAreaView>
    );
}
