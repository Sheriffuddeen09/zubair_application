import Toast from "react-native-toast-message";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Alert,
    Image,
    Modal,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    CameraView,
    useCameraPermissions,
} from "expo-camera";

import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    Camera,
    Check,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    FileText,
    Flashlight,
    FlashlightOff,
    Lock,
    QrCode,
    Receipt,
    RotateCcw,
    ScanLine,
    SlidersHorizontal,
    Wifi,
    X
} from "lucide-react-native";

import * as Clipboard from "expo-clipboard";

import api from "../app/Api/axios";
import { useProcessing } from "../context/ProcessingContext";

import CardConsole from "../components/CardConsole";

const BLUE = "#073B68";

// ======================================================
// Branch
// ======================================================

const formatCurrency = amount => {
    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const formatDate = value => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatCardNumber = number => {
    return String(number || "")
        .replace(/\s/g, "")
        .replace(/(.{4})/g, "$1 ")
        .trim();
};

// ======================================================
// ACCOUNT STATEMENT
// ======================================================

function AccountStatement({ transactions = [] }) {
    const isCreditTransaction = transaction => {
        const type = String(
            transaction.type ||
            transaction.direction ||
            transaction.transaction_type ||
            ""
        ).toLowerCase();

        return [
            "credit",
            "deposit",
            "credited",
            "received",
        ].includes(type);
    };

    return (
        <View style={styles.statementContainer}>
            <View style={styles.statementHeader}>
                <View>
                    <Text style={styles.statementTitle}>
                        Account Statement
                    </Text>

                    <Text style={styles.statementSubtitle}>
                        Your recent account transactions
                    </Text>
                </View>

                <View style={styles.statementIcon}>
                    <Receipt size={21} color={BLUE} />
                </View>
            </View>

            {transactions.length === 0 ? (
                <View style={styles.emptyTransactions}>
                    <FileText size={32} color="#94A3B8" />

                    <Text style={styles.emptyText}>
                        No transactions available yet.
                    </Text>
                </View>
            ) : (
                transactions.slice(0, 5).map((transaction, index) => {
                    const isCredit = isCreditTransaction(transaction);

                    return (
                        <View
                            key={transaction.id || index}
                            style={styles.transactionRow}
                        >
                            <View
                                style={[
                                    styles.transactionIcon,
                                    {
                                        backgroundColor: isCredit
                                            ? "#E8F8EF"
                                            : "#FDEBED",
                                    },
                                ]}
                            >
                                <FileText
                                    size={19}
                                    color={isCredit ? "#159447" : "#C52250"}
                                />
                            </View>

                            <View style={styles.transactionInfo}>
                                <Text
                                    numberOfLines={1}
                                    style={styles.transactionTitle}
                                >
                                    {transaction.description ||
                                        transaction.title ||
                                        transaction.narration ||
                                        "Account transaction"}
                                </Text>

                                <Text style={styles.transactionDate}>
                                    {formatDate(
                                        transaction.created_at ||
                                        transaction.date ||
                                        transaction.transaction_date
                                    )}
                                </Text>
                            </View>

                            <Text
                                style={[
                                    styles.transactionAmount,
                                    {
                                        color: isCredit
                                            ? "#159447"
                                            : "#C52250",
                                    },
                                ]}
                            >
                                {isCredit ? "+" : "-"}₹
                                {formatCurrency(transaction.amount)}
                            </Text>
                        </View>
                    );
                })
            )}
        </View>
    );
}

// ======================================================
// ACCOUNT DETAIL ROW
// ======================================================

function AccountDetailRow({
    label,
    value,
    copyValue,
    field,
    copied,
    onCopy,
}) {
    return (
        <View style={styles.detailRow}>
            <Text style={styles.label}>
                {label}
            </Text>

            <View style={styles.valueContainer}>
                <Text style={styles.value}>
                    {value || "Not available"}
                </Text>

                {copyValue ? (
                    <TouchableOpacity
                        onPress={() => onCopy(copyValue, field)}
                        style={styles.copyButton}
                        activeOpacity={0.7}
                    >
                        {copied === field ? (
                            <Check size={19} color="#16A34A" />
                        ) : (
                            <Copy size={18} color="#315B7B" />
                        )}
                    </TouchableOpacity>
                ) : null}
            </View>
        </View>
    );
}

// ======================================================
// MAIN ACCOUNT SCREEN
// ======================================================

export default function AccountScreen() {
    const { showProcessing, hideProcessing } = useProcessing();

    // CAMERA
    const cameraRef = useRef(null);
    const qrScannedRef = useRef(false);

    const [cameraPermission, requestCameraPermission] =
        useCameraPermissions();

    const [scannerVisible, setScannerVisible] = useState(false);
    const [activeScanTab, setActiveScanTab] = useState("cheque");
    const [flashOn, setFlashOn] = useState(false);
    const [capturedImage, setCapturedImage] = useState(null);
    const [qrResult, setQrResult] = useState(null);
    const [capturing, setCapturing] = useState(false);
    const [qrScanned, setQrScanned] = useState(false);

    // ACCOUNT
    const [profile, setProfile] = useState(null);
    const [dashboard, setDashboard] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    // CARD
    const [copied, setCopied] = useState("");
    const [showCardNumber, setShowCardNumber] = useState(false);
    const [showCVV, setShowCVV] = useState(false);
    const [freezing, setFreezing] = useState(false);
    const [sensitiveDetailsLoading, setSensitiveDetailsLoading] =
        useState(false);

    const [cardConsoleVisible, setCardConsoleVisible] = useState(false);

    // ==================================================
    // ACCOUNT DATA
    // ==================================================

    const account = dashboard?.account || {};
    const card = dashboard?.card || {};

    const transactions = Array.isArray(dashboard?.transactions)
        ? dashboard.transactions
        : [];

    const isFrozen =
        String(card.status || "").toLowerCase() === "frozen";

    const fullCardNumber = String(
    card.cardNumber ||
    card.card_number ||
    card.full_card_number ||
    ""
);
    const cvv = String(card.cvv || "");

    const cardHolder =
        card.cardholder_name ||
        profile?.full_name ||
        "";

    const expiryDate = card.expiry_date || "••/••";

    const cardLast4 =
        card.last4 ||
        fullCardNumber.slice(-4) ||
        "••••";

        
    const cardFirst4 = String(
        card.first4 || ""
    ).replace(/\D/g, "");

    const accountNumber =
        profile?.account_number ||
        account.account_number ||
        "";

   

    // ==================================================
    // FETCH PROFILE
    // GET /api/profile
    // ==================================================

    const fetchProfile = useCallback(async () => {
        try {
            console.log("ACCOUNT: GET /api/profile");

            const response = await api.get("/api/profile");

            console.log("PROFILE RESPONSE:", response.data);

            const data =
                response.data?.profile ||
                response.data?.data?.profile ||
                response.data?.data ||
                null;

            if (!data) {
                throw new Error(
                    response.data?.message ||
                    "Profile information was not returned."
                );
            }

            setProfile(data);

            return data;
        } catch (error) {
            console.log(
                "PROFILE API ERROR:",
                error.response?.status,
                error.response?.data || error.message
            );

            throw error;
        }
    }, []);

    // ==================================================
    // FETCH ACCOUNT DASHBOARD
    // GET /api/home
    // ==================================================

    const fetchDashboard = useCallback(async () => {
        try {
            console.log("ACCOUNT: GET /api/home");

            const response = await api.get("/api/home");

            console.log("HOME RESPONSE:", response.data);

            const raw =
                response.data?.data ??
                response.data;

            const data =
                raw?.dashboard ??
                raw;

            if (!data || typeof data !== "object") {
                throw new Error(
                    "Invalid account dashboard response."
                );
            }

            const normalized = {
                ...data,
                account: data.account || {},
                card: data.card || {},
                transactions: Array.isArray(data.transactions)
                    ? data.transactions
                    : Array.isArray(data.transactions?.data)
                        ? data.transactions.data
                        : [],
            };

            setDashboard(normalized);

            return normalized;
        } catch (error) {
            console.log(
                "DASHBOARD API ERROR:",
                error.response?.status,
                error.response?.data || error.message
            );

            throw error;
        }
    }, []);

    // ==================================================
    // LOAD ACCOUNT
    // ==================================================

    const loadAccount = useCallback(async (showLoader = true) => {
        if (showLoader) {
            showProcessing();
        }

        try {
            const results = await Promise.allSettled([
                fetchProfile(),
                fetchDashboard(),
            ]);

            const profileFailed = results[0].status === "rejected";
            const dashboardFailed = results[1].status === "rejected";

            if (profileFailed && dashboardFailed) {
                Alert.alert(
                    "Account",
                    "Unable to load your account information. Please check your connection and try again."
                );
            } else if (profileFailed) {
                Alert.alert(
                    "Profile",
                    results[0].reason?.response?.data?.message ||
                    "Unable to load your profile information."
                );
            } else if (dashboardFailed) {
                Alert.alert(
                    "Account",
                    results[1].reason?.response?.data?.message ||
                    "Unable to load your account dashboard."
                );
            }
        } finally {
            if (showLoader) {
                hideProcessing();
            }

            setRefreshing(false);
        }
    }, [
        fetchProfile,
        fetchDashboard,
        showProcessing,
        hideProcessing,
    ]);

    useEffect(() => {
        loadAccount(true);
    }, [loadAccount]);

    // ==================================================
    // REFRESH
    // ==================================================

    const handleRefresh = useCallback(() => {
        setRefreshing(true);
        loadAccount(false);
    }, [loadAccount]);

    // ==================================================
    // COPY TEXT
    // ==================================================

    const copyText = async (value, field) => {
        if (!value) return;

        try {
            await Clipboard.setStringAsync(String(value));

            setCopied(field);

            setTimeout(() => {
                setCopied(current =>
                    current === field ? "" : current
                );
            }, 2000);
        } catch (error) {
            Alert.alert("Error", "Unable to copy text.");
        }
    };

    // ==================================================
    // FETCH SENSITIVE CARD DETAILS
    // GET /api/cards/{id}/sensitive-details
    // ==================================================

    const fetchSensitiveDetails = useCallback(async () => {
    if (!card.id || sensitiveDetailsLoading) {
        return false;
    }

    setSensitiveDetailsLoading(true);
    showProcessing();

    try {
        const response = await api.get(
            `/api/cards/${card.id}/sensitive-details`
        );

        console.log("SENSITIVE CARD RESPONSE:", response.data);

        const raw = response.data?.data ?? response.data;
        const details = raw?.card ?? raw;

        const cardNumber = String(
            details?.cardNumber ||
            details?.card_number ||
            details?.full_card_number ||
            ""
        ).replace(/\D/g, "");

        if (cardNumber.length !== 16) {
            console.log("INVALID CARD NUMBER RESPONSE:", {
                details,
                cardNumber,
            });

            throw new Error(
                "The server did not return the complete 16-digit card number."
            );
        }

        setDashboard(previous => ({
            ...previous,
            card: {
                ...previous?.card,
                ...details,
                cardNumber,
            },
        }));

        return true;

    } catch (error) {
        console.log(
            "SENSITIVE CARD ERROR:",
            error.response?.data || error.message
        );

        Alert.alert(
            "Card Details",
            error.response?.data?.message ||
            error.message ||
            "Unable to retrieve your card details."
        );

        return false;

    } finally {
        setSensitiveDetailsLoading(false);
        hideProcessing();
    }
}, [
    card.id,
    sensitiveDetailsLoading,
    showProcessing,
    hideProcessing,
]);

    // ==================================================
    // REVEAL CARD NUMBER
    // ==================================================

    const handleToggleCardNumber = async () => {
    if (showCardNumber) {
        setShowCardNumber(false);
        return;
    }

    const existingNumber = String(fullCardNumber || "")
        .replace(/\D/g, "");

    if (existingNumber.length === 16) {
        setShowCardNumber(true);
        return;
    }

    const success = await fetchSensitiveDetails();

    if (success) {
        setShowCardNumber(true);
    }
};
    // ==================================================
    // REVEAL CVV
    // ==================================================

    const handleToggleCVV = async () => {
        if (showCVV) {
            setShowCVV(false);
            return;
        }

        if (!cvv) {
            const success = await fetchSensitiveDetails();

            if (!success) return;
        }

        setShowCVV(true);
    };

   
    
   const handleFreezeCard = async () => {
    if (!card?.id || freezing) return;

    const currentStatus = String(
        dashboard?.card?.status || card.status || ""
    ).toLowerCase();

    const nextStatus =
        currentStatus === "frozen" ? "active" : "frozen";

    console.log("CARD STATUS REQUEST:", {
        cardId: card.id,
        currentStatus,
        nextStatus,
    });

    setFreezing(true);
    showProcessing();

    try {
        const response = await api.patch(
            `/api/cards/${card.id}/status`,
            {
                status: nextStatus,
            }
        );

        console.log("CARD STATUS RESPONSE:", response.data);

        const result = response.data?.data ?? response.data;

        if (result?.success !== true) {
            throw new Error(
                result?.message || "Unable to update card status."
            );
        }

        const updatedCard = result.card || {};

        setDashboard(previous => ({
            ...previous,
            card: {
                ...previous?.card,
                ...updatedCard,
                id: updatedCard.id || card.id,
                status: updatedCard.status || nextStatus,
            },
        }));

        setShowCardNumber(false);
        setShowCVV(false);

        Toast.show({
            type: "success",
            text1: "Card Updated",
            text2: nextStatus === "active"
                ? "Your card has been unfrozen successfully."
                : "Your card has been frozen successfully.",
        });

    } catch (error) {
        console.log(
            "CARD STATUS ERROR:",
            error.response?.status,
            error.response?.data || error.message
        );

        Toast.show({
            type: "error",
            text1: "Card Update Failed",
            text2:
                error.response?.data?.message ||
                error.message ||
                "Unable to update your card.",
        });
    } finally {
        setFreezing(false);
        hideProcessing();
    }
};



    const handleCardSettings = () => {
        setCardConsoleVisible(true);
    };

    const handleBalanceUpdated = updatedAccount => {
        setDashboard(previous => ({
            ...previous,
            account: {
                ...previous?.account,
                ...updatedAccount,
            },
        }));
    };

    const handleCardUpdated = updatedCard => {
        setDashboard(previous => ({
            ...previous,
            card: {
                ...previous?.card,
                ...updatedCard,
            },
        }));
    };

    // ==================================================
    // OPEN SCANNER AND REQUEST CAMERA PERMISSION
    // ==================================================

    const openScanner = async (tab = "cheque") => {
        setActiveScanTab(tab);
        setCapturedImage(null);
        setQrResult(null);
        setQrScanned(false);
        qrScannedRef.current = false;
        setFlashOn(false);

        try {
            let permission = cameraPermission;

            if (!permission?.granted) {
                permission = await requestCameraPermission();
            }

            if (!permission?.granted) {
                Alert.alert(
                    "Camera Permission",
                    "Camera permission is required to scan cheques and QR codes. Please allow camera access in your device settings."
                );

                return;
            }

            setScannerVisible(true);
        } catch (error) {
            console.log("CAMERA PERMISSION ERROR:", error);

            Alert.alert(
                "Camera",
                "Unable to access the camera permission."
            );
        }
    };

    // ==================================================
    // CLOSE SCANNER
    // ==================================================

    const closeScanner = () => {
        setScannerVisible(false);
        setFlashOn(false);
        setCapturing(false);
        setQrScanned(false);
        qrScannedRef.current = false;
    };

    // ==================================================
    // SWITCH SCANNER TAB
    // ==================================================

    const switchScanTab = tab => {
        setActiveScanTab(tab);
        setCapturedImage(null);
        setQrResult(null);
        setQrScanned(false);
        qrScannedRef.current = false;
    };

    // ==================================================
    // CAPTURE CHEQUE IMAGE
    // ==================================================

    const captureCheque = async () => {
        if (!cameraRef.current || capturing) return;

        setCapturing(true);

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.85,
                skipProcessing: false,
            });

            if (!photo?.uri) {
                throw new Error("The camera did not return an image.");
            }

            setCapturedImage(photo.uri);
        } catch (error) {
            console.log("CHEQUE CAPTURE ERROR:", error);

            Alert.alert(
                "Camera",
                "Unable to capture the cheque. Please try again."
            );
        } finally {
            setCapturing(false);
        }
    };

    // ==================================================
    // QR CODE SCANNING
    // ==================================================

    const handleBarcodeScanned = ({ data, type }) => {
        if (qrScannedRef.current || activeScanTab !== "qr") {
            return;
        }

        qrScannedRef.current = true;
        setQrScanned(true);
        setQrResult({
            data,
            type,
        });

        Alert.alert(
            "QR Code Detected",
            `Type: ${type}\n\nData:\n${data}`,
            [
                {
                    text: "Scan Again",
                    onPress: () => {
                        qrScannedRef.current = false;
                        setQrScanned(false);
                        setQrResult(null);
                    },
                },
                {
                    text: "Close",
                    onPress: closeScanner,
                },
            ]
        );
    };

    // ==================================================
    // RETAKE CHEQUE
    // ==================================================

    const retakeCheque = () => {
        setCapturedImage(null);
    };

    // ==================================================
    // SAMPLE CHEQUES
    // ==================================================

    const selectSample = (bank, amount, number) => {
        Alert.alert(
            `${bank} Cheque Selected`,
            `Amount: ${amount}\nCheque Number: ${number}\n\nThis is a demonstration sample, not a real deposit.`,
            [
                {
                    text: "OK",
                    style: "default",
                },
            ]
        );
    };

    // ==================================================
    // RENDER DIGITAL CARD
    // ==================================================

    const renderDigitalCard = () => (
        <View>
            <View style={styles.digitalCardHeader}>
                <Text style={styles.digitalCardTitle}>
                    Digital Linked Card
                </Text>

                <TouchableOpacity
                    style={styles.cardConsoleButton}
                    activeOpacity={0.8}
                    onPress={handleCardSettings}
                >
                    <CreditCard size={17} color="#FFFFFF" />

                    <Text style={styles.cardConsoleText}>
                        Card Console
                    </Text>
                </TouchableOpacity>
            </View>

           <View style={styles.digitalCardWrapper}>
    <LinearGradient
        colors={
            isFrozen
                ? ["#111827", "#374151", "#6B7280"]
                : ["#063B78", "#1457A0", "#2671BD"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.digitalCard}
    >
        {/* CARD DECORATIONS */}

        {isFrozen ? (
            <>
                <View
                    style={[
                        styles.cardDecorationOne,
                        { backgroundColor: "#D1D5DB", opacity: 0.20 },
                    ]}
                />

                <View
                    style={[
                        styles.cardDecorationTwo,
                        { backgroundColor: "#F3F4F6", opacity: 0.15 },
                    ]}
                />

                <View
                    style={[
                        styles.cardDecorationThree,
                        { backgroundColor: "#9CA3AF", opacity: 0.20 },
                    ]}
                />
            </>
        ) : (
            <>
                <View
                    style={[
                        styles.cardDecorationOne,
                        { backgroundColor: "#2671BD", opacity: 0.40 },
                    ]}
                />

                <View
                    style={[
                        styles.cardDecorationTwo,
                        { backgroundColor: "#FFFFFF", opacity: 0.20 },
                    ]}
                />

                <View
                    style={[
                        styles.cardDecorationThree,
                        { backgroundColor: "#1457A0", opacity: 0.30 },
                    ]}
                />
            </>
        )}

        <View style={styles.digitalCardInner}>
            <View style={styles.cardTop}>
                <Image
                    source={require("../assets/images/logo.png")}
                    style={styles.bankLogoImage}
                    resizeMode="contain"
                />

                <View style={styles.cardStatusGroup}>
                    <View style={styles.digitalBadge}>
                        <Text style={styles.digitalBadgeText}>
                            DIGITAL
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.cardStatus,
                            {
                                backgroundColor: isFrozen
                                    ? "#DC2626"
                                    : "#15803D",
                            },
                        ]}
                    >
                        <View style={styles.statusDot} />

                        <Text style={styles.cardStatusText}>
                            {isFrozen ? "FROZEN" : "ACTIVE"}
                        </Text>
                    </View>
                </View>
            </View>                        <View style={styles.chipRow}>
                            <View style={styles.cardChip}>
                                <View style={styles.chipMiddle} />
                            </View>

                            <View style={styles.contactless}>
                                <Wifi size={19} color="#374151" />
                            </View>
                        </View>

                        <View style={styles.cardNumberRow}>
                           <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.5}
                                style={styles.cardNumber}
                            >
                                {showCardNumber && fullCardNumber.length === 16
                                    ? formatCardNumber(fullCardNumber)
                                    : `${cardFirst4 || "••••"} •••• •••• ${cardLast4 || "••••"}`}
                            </Text>

                            <TouchableOpacity
                                onPress={handleToggleCardNumber}
                                disabled={sensitiveDetailsLoading}
                                hitSlop={8}
                            >
                                {showCardNumber ? (
                                    <EyeOff size={19} color="#FFFFFF" />
                                ) : (
                                    <Eye size={19} color="#FFFFFF" />
                                )}
                            </TouchableOpacity>


                            <TouchableOpacity
                                onPress={() =>
                                    copyText(fullCardNumber, "card-number")
                                }
                                style={{ marginLeft: 12 }}
                                disabled={!fullCardNumber}
                                hitSlop={8}
                            >
                                <Copy size={16} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.cardDetails}>
                            <View style={styles.cardHolder}>
                                <Text style={styles.cardLabel}>
                                    CARD HOLDER
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    style={styles.cardHolderName}
                                >
                                    {String(cardHolder).toUpperCase() ||
                                        "CARD HOLDER"}
                                </Text>
                            </View>

                            <View style={styles.cardExpiry}>
                                <Text style={styles.cardLabel}>
                                    VALID THRU
                                </Text>

                                <Text style={styles.cardDetailValue}>
                                    {expiryDate}
                                </Text>
                            </View>

                            <View>
                                <Text style={styles.cardLabel}>
                                    CVV
                                </Text>

                                <View style={styles.cvvRow}>
                                    <Text style={styles.cardDetailValueCvv}>
                                        {showCVV && cvv ? cvv : "•••"}
                                    </Text>

                                    <TouchableOpacity
                                        onPress={handleToggleCVV}
                                        disabled={sensitiveDetailsLoading}
                                        hitSlop={8}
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

                        <View style={styles.platinumLabel}>
                            {"PLATINUM".split("").map((letter, index) => (
                                <Text
                                    key={index}
                                    style={styles.platinumLetter}
                                >
                                    {letter}
                                </Text>
                            ))}
                        </View>

                        <View style={styles.cardDivider} />

                        <View style={styles.cardButtons}>
                            <TouchableOpacity
                                onPress={handleCardSettings}
                                style={styles.cardControlsButton}
                            >
                                <SlidersHorizontal
                                    size={19}
                                    color="#374151"
                                />

                                <Text style={styles.cardControlsText}>
                                    Card Controls
                                </Text>
                            </TouchableOpacity>

                           <TouchableOpacity
                                onPress={handleFreezeCard}
                                disabled={freezing || !card?.id}
                                activeOpacity={0.8}
                                style={[
                                    styles.freezeButton,
                                    isFrozen && styles.unfreezeButton,
                                    freezing && { opacity: 0.5 },
                                ]}
                            >
                                <Lock
                                    size={18}
                                    color={isFrozen ? "#EF4444" : "#FFFFFF"}
                                />

                                <Text
                                    style={[
                                        styles.freezeText,
                                        isFrozen && styles.unfreezeText,
                                    ]}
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
        </View>
    );

    // ==================================================
    // MAIN SCREEN
    // ==================================================

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar
                backgroundColor="#FFFFFF"
                barStyle="dark-content"
            />

            <ScrollView
                style={styles.container}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        colors={[BLUE]}
                    />
                }
            >
                {/* BANK HEADER */}

                <View style={styles.header}>
                    <Image
                        source={require("../assets/images/logo.png")}
                        style={styles.headerLogo}
                        resizeMode="contain"
                    />

                    <View style={styles.accountBadge}>
                        <Text style={styles.badgeText}>
                            {String(
                                profile?.account_type ||
                                account.account_type ||
                                "SAVINGS ACCOUNT"
                            ).toUpperCase()}
                        </Text>
                    </View>
                </View>

                {/* PAGE HEADING */}

                <View style={styles.heading}>
                    <Text style={styles.headingTitle}>
                        Account Overview
                    </Text>

                    <Text style={styles.subtitle}>
                        Complete details of your savings balance & passbook
                    </Text>
                </View>

                {/* ACCOUNT INFORMATION */}

                <View style={styles.card}>
                    <View style={styles.holderSection}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.smallHeading}>
                                Account Holder
                            </Text>

                            <Text style={styles.holderName}>
                                {profile?.full_name || "Customer"}
                            </Text>
                        </View>

                        <View style={styles.activeBadge}>
                            <Text style={styles.activeText}>
                                {String(
                                    account.status ||
                                    profile?.account_status ||
                                    "ACTIVE"
                                ).toUpperCase()}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.detailsSection}>
                        <AccountDetailRow
                            label="Customer ID"
                            value={profile?.customer_id}
                            copyValue={profile?.customer_id}
                            field="customer-id"
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Account Number"
                            value={
                                accountNumber
                                    ? `•••• •••• ${String(accountNumber).slice(-4)}`
                                    : null
                            }
                            copyValue={accountNumber}
                            field="account"
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="IFSC Code"
                            value={
                                profile?.ifsc_code ||
                                account.ifsc_code
                            }
                            copyValue={
                                profile?.ifsc_code ||
                                account.ifsc_code
                            }
                            field="ifsc"
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Account Type"
                            value={
                                profile?.account_type ||
                                account.account_type
                            }
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Branch Name"
                            value={"Bandra Kurla Complex, Mumbai"}
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="PAN Number"
                            value={profile?.pan_number}
                            copyValue={profile?.pan_number}
                            field="pan"
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Date of Birth"
                            value={formatDate(profile?.date_of_birth)}
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Registered Mobile"
                            value={
                                profile?.registered_mobile ||
                                profile?.mobile
                            }
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="Email Address"
                            value={profile?.email}
                            copied={copied}
                            onCopy={copyText}
                        />

                        <AccountDetailRow
                            label="KYC Status"
                            value={profile?.kyc_status}
                            copied={copied}
                            onCopy={copyText}
                        />
                    </View>

                    <View style={styles.divider} />

                    {/* BALANCE */}

                    <View style={styles.balanceSection}>
                        <Text style={styles.balanceLabel}>
                            Total Available Balance
                        </Text>

                        <Text style={styles.balanceAmount}>
                            ₹{formatCurrency(account.balance)}
                        </Text>
                    </View>

                    {/* ACCOUNT ACTIONS */}

                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={styles.statementButton}
                            activeOpacity={0.8}
                            onPress={() =>
                                Alert.alert(
                                    "Account Statement",
                                    "Your recent transactions are displayed below."
                                )
                            }
                        >
                            <FileText size={22} color="#FFFFFF" />

                            <Text style={styles.statementText}>
                                View{"\n"}Statement
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.manageButton}
                            activeOpacity={0.8}
                            onPress={handleCardSettings}
                        >
                            <CreditCard size={23} color="#17466B" />

                            <Text style={styles.manageText}>
                                Manage{"\n"}Card
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* SCAN CHEQUE */}

                    <TouchableOpacity
                        style={styles.chequeButton}
                        activeOpacity={0.8}
                        onPress={() => openScanner("cheque")}
                    >
                        <ScanLine size={23} color="#2196C4" />

                        <Text style={styles.chequeText}>
                            Scan & Deposit Bank Cheque
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* DIGITAL LINKED CARD */}

                {card.id ? (
                    renderDigitalCard()
                ) : (
                    <View style={styles.noCard}>
                        <View style={styles.digitalCardHeader}>
                            <Text style={styles.digitalCardTitle}>
                                Digital Linked Card
                            </Text>

                            <TouchableOpacity
                                style={styles.cardConsoleButton}
                                onPress={handleCardSettings}
                            >
                                <CreditCard size={17} color="#FFFFFF" />

                                <Text style={styles.cardConsoleText}>
                                    Card Console
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <CreditCard size={32} color="#94A3B8" />

                        <Text style={styles.noCardText}>
                            No digital card is linked to this account.
                        </Text>
                    </View>
                )}

                {/* ACCOUNT Change STATEMENT BELOW DIGITAL CARD */}

                <AccountStatement transactions={transactions} />

                <View style={{ height: 35 }} />
            </ScrollView>

            
            <CardConsole
                visible={cardConsoleVisible}
                onClose={() => setCardConsoleVisible(false)}
                onCardUpdated={handleCardUpdated}
                onBalanceUpdated={handleBalanceUpdated}
                account={account}
            />

            <Modal
                visible={scannerVisible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closeScanner}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.scannerContainer}>
                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.scannerContent}
                        >
                            {/* SCANNER HEADER */}

                            <View style={styles.scannerHeader}>
                                <View style={styles.scannerHeadingText}>
                                    <Text style={styles.scannerTitle}>
                                        {activeScanTab === "cheque"
                                            ? "Cheque Deposit Scanner"
                                            : "QR Code Scanner"}
                                    </Text>

                                    <Text style={styles.scannerSubtitle}>
                                        {activeScanTab === "cheque"
                                            ? "Position your cheque inside the scanning frame"
                                            : "Position the QR code inside the scanning frame"}
                                    </Text>
                                </View>

                                <View style={styles.scannerHeaderActions}>
                                    <TouchableOpacity
                                        style={styles.roundIcon}
                                        onPress={() =>
                                            setFlashOn(value => !value)
                                        }
                                    >
                                        {flashOn ? (
                                            <Flashlight
                                                size={21}
                                                color="#FFFFFF"
                                            />
                                        ) : (
                                            <FlashlightOff
                                                size={21}
                                                color="#FFFFFF"
                                            />
                                        )}
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.roundIcon}
                                        onPress={closeScanner}
                                    >
                                        <X size={23} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* SCANNER TABS */}

                            <View style={styles.scanTabs}>
                                <TouchableOpacity
                                    style={[
                                        styles.scanTab,
                                        activeScanTab === "qr" &&
                                            styles.activeScanTab,
                                    ]}
                                    onPress={() => switchScanTab("qr")}
                                >
                                    <QrCode size={20} color="#FFFFFF" />

                                    <Text style={styles.scanTabText}>
                                        Scan & Pay
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.scanTab,
                                        activeScanTab === "cheque" &&
                                            styles.activeScanTab,
                                    ]}
                                    onPress={() => switchScanTab("cheque")}
                                >
                                    <ScanLine size={21} color="#FFFFFF" />

                                    <Text style={styles.scanTabText}>
                                        Scan Cheque
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* CAMERA PREVIEW */}

                            <View style={styles.cameraFrame}>
                                {capturedImage ? (
                                    <View style={styles.capturedPreview}>
                                        <Image
                                            source={{ uri: capturedImage }}
                                            style={styles.capturedImage}
                                            resizeMode="contain"
                                        />

                                        <View style={styles.capturedBadge}>
                                            <Check
                                                size={15}
                                                color="#FFFFFF"
                                            />

                                            <Text style={styles.capturedBadgeText}>
                                                Image captured
                                            </Text>
                                        </View>
                                    </View>
                                ) : cameraPermission?.granted ? (
                                    <View style={styles.cameraPreview}>
                                        <CameraView
                                            ref={cameraRef}
                                            style={StyleSheet.absoluteFillObject}
                                            facing="back"
                                            enableTorch={flashOn}
                                            barcodeScannerSettings={{
                                                barcodeTypes: ["qr"],
                                            }}
                                            onBarcodeScanned={
                                                activeScanTab === "qr" &&
                                                !qrScanned
                                                    ? handleBarcodeScanned
                                                    : undefined
                                            }
                                        />

                                        {/* SCAN FRAME OVERLAY */}

                                        <View
                                            pointerEvents="none"
                                            style={styles.scanOverlay}
                                        >
                                            <View
                                                style={[
                                                    styles.scanArea,
                                                    activeScanTab === "cheque"
                                                        ? styles.chequeScanArea
                                                        : styles.qrScanArea,
                                                ]}
                                            >
                                                <View style={styles.scanCornerTopLeft} />
                                                <View style={styles.scanCornerTopRight} />
                                                <View style={styles.scanCornerBottomLeft} />
                                                <View style={styles.scanCornerBottomRight} />
                                            </View>

                                            <Text style={styles.frameInstruction}>
                                                {activeScanTab === "cheque"
                                                    ? "Align the full cheque inside the frame"
                                                    : "Place the QR code inside the frame"}
                                            </Text>
                                        </View>
                                    </View>
                                ) : (
                                    <View style={styles.cameraPermissionBox}>
                                        <Camera
                                            size={42}
                                            color="#FFFFFF"
                                        />

                                        <Text style={styles.permissionTitle}>
                                            Camera permission required
                                        </Text>

                                        <TouchableOpacity
                                            style={styles.permissionButton}
                                            onPress={async () => {
                                                const result =
                                                    await requestCameraPermission();

                                                if (result?.granted) {
                                                    setScannerVisible(true);
                                                }
                                            }}
                                        >
                                            <Text style={styles.permissionButtonText}>
                                                Allow Camera
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>

                            {/* CHEQUE CAPTURE CONTROLS */}

                            {activeScanTab === "cheque" && (
                                capturedImage ? (
                                    <View style={styles.previewActions}>
                                        <TouchableOpacity
                                            style={styles.retakeButton}
                                            onPress={retakeCheque}
                                        >
                                            <RotateCcw
                                                size={18}
                                                color={BLUE}
                                            />

                                            <Text style={styles.retakeText}>
                                                Retake
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.uploadButton}
                                            onPress={() => {
                                                Alert.alert(
                                                    "Cheque Image Captured",
                                                    "Your cheque image has been captured. Connect your cheque deposit upload API to submit this image for processing.",
                                                    [
                                                        {
                                                            text: "Close Scanner",
                                                            onPress: closeScanner,
                                                        },
                                                        {
                                                            text: "Keep Scanning",
                                                            style: "cancel",
                                                        },
                                                    ]
                                                );
                                            }}
                                        >
                                            <Check
                                                size={18}
                                                color="#FFFFFF"
                                            />

                                            <Text style={styles.uploadText}>
                                                Use This Image
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        style={[
                                            styles.captureButton,
                                            capturing && { opacity: 0.6 },
                                        ]}
                                        disabled={capturing}
                                        onPress={captureCheque}
                                    >
                                        <Camera
                                            size={23}
                                            color="#FFFFFF"
                                        />

                                        <Text style={styles.captureText}>
                                            {capturing
                                                ? "Capturing..."
                                                : "Capture Cheque"}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            )}

                            {/* QR RESULT */}

                            {activeScanTab === "qr" && qrResult && (
                                <View style={styles.qrResultContainer}>
                                    <View style={styles.qrResultHeader}>
                                        <Check size={20} color="#22C55E" />

                                        <Text style={styles.qrResultTitle}>
                                            QR Code Detected
                                        </Text>
                                    </View>

                                    <Text style={styles.qrResultType}>
                                        Type: {qrResult.type}
                                    </Text>

                                    <Text selectable style={styles.qrResultData}>
                                        {qrResult.data}
                                    </Text>

                                    <TouchableOpacity
                                        style={styles.scanAgainButton}
                                        onPress={() => {
                                            qrScannedRef.current = false;
                                            setQrScanned(false);
                                            setQrResult(null);
                                        }}
                                    >
                                        <RotateCcw
                                            size={17}
                                            color="#FFFFFF"
                                        />

                                        <Text style={styles.scanAgainText}>
                                            Scan Another QR
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* SAMPLE CHEQUES */}

                            {activeScanTab === "cheque" && !capturedImage && (
                                <View style={styles.sampleSection}>
                                    <Text style={styles.sampleHeading}>
                                        Or test with a sample cheque:
                                    </Text>

                                    <View style={styles.sampleRow}>
                                        <TouchableOpacity
                                            style={styles.sampleCard}
                                            onPress={() =>
                                                selectSample(
                                                    "HDFC",
                                                    "₹25,000",
                                                    "294810"
                                                )
                                            }
                                        >
                                            <Text style={styles.sampleBank}>
                                                HDFC Cheque
                                            </Text>

                                            <Text style={styles.sampleDetails}>
                                                ₹25,000 · #294810
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.sampleCard}
                                            onPress={() =>
                                                selectSample(
                                                    "ICICI",
                                                    "₹50,000",
                                                    "819034"
                                                )
                                            }
                                        >
                                            <Text style={styles.sampleBank}>
                                                ICICI Cheque
                                            </Text>

                                            <Text style={styles.sampleDetails}>
                                                ₹50,000 · #819034
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}

                            <Text style={styles.scannerFooter}>
                                Keep your camera steady and ensure the document
                                is clearly visible.
                            </Text>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#F5F7FB",
    },

    container: {
        flex: 1,
        backgroundColor: "#F5F7FB",
    },

    // HEADER

    header: {
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 27,
        paddingTop: 12,
        paddingBottom: 20,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    headerLogo: {
        width: 60,
        height: 60,
    },

    accountBadge: {
        backgroundColor: "#E8EEF5",
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 25,
    },

    badgeText: {
        fontSize: 10,
        fontWeight: "800",
        color: "#315777",
    },

    heading: {
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 28,
        paddingBottom: 24,
    },

    headingTitle: {
        fontSize: 20,
        fontWeight: "600",
        color: "#102D4A",
    },

    subtitle: {
        fontSize: 10,
        color: "#8290A2",
        marginTop: 3,
        letterSpacing: 0.2,
    },

    // ACCOUNT CARD

    card: {
        backgroundColor: "#FFFFFF",
        marginHorizontal: 22,
        marginTop: 25,
        marginBottom: 28,
        paddingHorizontal: 22,
        paddingTop: 27,
        paddingBottom: 25,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: "#E8ECF1",
        elevation: 4,
        shadowColor: "#8290A2",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.13,
        shadowRadius: 7,
    },

    holderSection: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingBottom: 27,
    },

    smallHeading: {
        fontSize: 10,
        color: "#8290A2",
        fontWeight: "600",
        marginBottom: 6,
    },

    holderName: {
        fontSize: 14,
        fontWeight: "800",
        color: "#183651",
    },

    activeBadge: {
        backgroundColor: "#E8F5E9",
        paddingHorizontal: 13,
        paddingVertical: 8,
        borderRadius: 15,
    },

    activeText: {
        color: "#478A50",
        fontSize: 9,
        fontWeight: "800",
    },

    divider: {
        height: 1,
        backgroundColor: "#E1E7ED",
    },

    detailsSection: {
        paddingTop: 27,
        paddingBottom: 24,
        gap: 24,
    },

    detailRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: 22,
    },

    label: {
        fontSize: 10,
        color: "#8290A2",
        fontWeight: "500",
        flexShrink: 0,
    },

    valueContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        flex: 1,
        marginLeft: 12,
    },

    value: {
        fontSize: 10,
        color: "#3F4858",
        fontWeight: "700",
        textAlign: "right",
        flexShrink: 1,
    },

    copyButton: {
        marginLeft: 13,
        padding: 2,
    },

    // BALANCE

    balanceSection: {
        paddingTop: 25,
    },

    balanceLabel: {
        fontSize: 10,
        color: "#8290A2",
        fontWeight: "700",
    },

    balanceAmount: {
        fontSize: 20,
        fontWeight: "900",
        color: "#173B65",
        marginTop: 10,
    },

    // ACCOUNT ACTIONS

    actionRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 14,
        marginTop: 30,
    },

    statementButton: {
        flex: 1,
        height: 66,
        backgroundColor: "#073B68",
        borderRadius: 17,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },

    statementText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "800",
        lineHeight: 19,
    },

    manageButton: {
        flex: 1,
        height: 66,
        backgroundColor: "#FFFFFF",
        borderWidth: 2,
        borderColor: "#17466B",
        borderRadius: 17,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
    },

    manageText: {
        color: "#17466B",
        fontSize: 10,
        fontWeight: "800",
        lineHeight: 19,
    },

    chequeButton: {
        height: 64,
        borderWidth: 2,
        borderColor: "#269BC7",
        backgroundColor: "#F2FAFD",
        borderRadius: 17,
        marginTop: 13,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
    },

    chequeText: {
        color: "#2196C4",
        fontSize: 10,
        fontWeight: "800",
    },

    // DIGITAL CARD HEADER

    digitalCardHeader: {
        marginHorizontal: 22,
        marginTop: 8,
        marginBottom: 17,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    digitalCardTitle: {
        color: "#102D4A",
        fontSize: 12,
        fontWeight: "900",
        flexShrink: 1,
    },

    cardConsoleButton: {
        backgroundColor: "#073B68",
        paddingHorizontal: 13,
        paddingVertical: 11,
        borderRadius: 13,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 8,
    },

    cardConsoleText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "800",
        marginLeft: 7,
    },

    // DIGITAL CARD

    digitalCardWrapper: {
        marginHorizontal: 22,
        marginBottom: 27,
    },

    digitalCard: {
        minHeight: 522,
        borderRadius: 32,
        overflow: "hidden",
        elevation: 12,
        shadowColor: "#000000",
        shadowOpacity: 0.23,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 7 },
    },

    cardDecorationOne: {
        position: "absolute",
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: "#111827",
        opacity: 0.4,
        right: -55,
        top: -70,
    },

    cardDecorationTwo: {
        position: "absolute",
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: "#FFFFFF",
        opacity: 0.2,
        left: -35,
        bottom: 20,
    },

    cardDecorationThree: {
        position: "absolute",
        width: 230,
        height: 230,
        borderRadius: 115,
        backgroundColor: "#1F2937",
        opacity: 0.2,
        right: -100,
        bottom: -100,
    },

    digitalCardInner: {
        padding: 25,
        flex: 1,
    },

    cardTop: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    bankLogoImage: {
        width: 60,
        height: 60,
    },

    cardStatusGroup: {
        flexDirection: "row",
        alignItems: "center",
    },

    digitalBadge: {
        backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: 9,
        paddingHorizontal: 9,
        paddingVertical: 9,
        marginRight: 5,
    },

    digitalBadgeText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "900",
    },

    cardStatus: {
        borderRadius: 20,
        paddingHorizontal: 11,
        paddingVertical: 9,
        flexDirection: "row",
        alignItems: "center",
    },

    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 5,
        backgroundColor: "#FFFFFF",
        marginRight: 6,
    },

    cardStatusText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "900",
    },

    chipRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 12,
    },

    cardChip: {
        width: 58,
        height: 40,
        borderRadius: 9,
        backgroundColor: "#F8B51B",
        borderWidth: 2,
        borderColor: "#D18A08",
        alignItems: "center",
        justifyContent: "center",
    },

    chipMiddle: {
        width: 25,
        height: 25,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: "#9C6A12",
    },

    contactless: {
        width: 34,
        height: 34,
        borderRadius: 18,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
    },

    cardNumberRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 23,
    },

    cardNumber: {
        flex: 1,
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "900",
        letterSpacing: 2,
        marginRight: 10,
    },

    cardDetails: {
        flexDirection: "row",
        alignItems: "flex-end",
        marginTop: 105,
        paddingRight: 28,
    },

    cardHolder: {
        flex: 1,
        marginRight: 8,
    },

    cardLabel: {
        color: "rgba(255,255,255,0.7)",
        fontSize: 9,
        fontWeight: "500",
    },

    cardHolderName: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "600",
        marginTop: 9,
    },

    cardExpiry: {
        marginRight: 13,
    },

    cardDetailValue: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "600",
    },
    cardDetailValueCvv: {
         color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "600",
    },
    cvvRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
    },

    platinumLabel: {
        position: "absolute",
        right: 17,
        top: 180,
        width: 30,
        height: 170,
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.2)",
        alignItems: "center",
        justifyContent: "center",
    },

    platinumLetter: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "500",
        lineHeight: 17,
    },

    cardDivider: {
        height: 1,
        backgroundColor: "rgba(255,255,255,0.25)",
        marginTop: 27,
    },

    cardButtons: {
        flexDirection: "row",
        marginTop: 19,
    },

    cardControlsButton: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        borderRadius: 15,
        paddingHorizontal: 9,
        paddingVertical: 15,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 7,
    },

    cardControlsText: {
        color: "#374151",
        fontSize: 10,
        fontWeight: "900",
        marginLeft: 7,
    },

    freezeButton: {
        flex: 1,
        backgroundColor: "rgba(255,255,255,0.1)",
        borderWidth: 2,
        borderColor: "rgba(255,255,255,0.6)",
        borderRadius: 15,
        paddingHorizontal: 9,
        paddingVertical: 13,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginLeft: 7,
    },

    unfreezeButton: {
        backgroundColor: "rgba(239,68,68,0.1)",
        borderColor: "#EF4444",
    },

    freezeText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "500",
        marginLeft: 7,
    },

    unfreezeText: {
        color: "#EF4444",
    },

    noCard: {
        marginHorizontal: 22,
        marginBottom: 25,
        backgroundColor: "#FFFFFF",
        padding: 25,
        borderRadius: 22,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E8ECF1",
    },

    noCardText: {
        fontSize: 10,
        color: "#8290A2",
        fontWeight: "700",
        textAlign: "center",
        marginTop: 12,
    },

    // STATEMENT

    statementContainer: {
        marginHorizontal: 22,
        marginTop: 5,
        marginBottom: 20,
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: "#E8ECF1",
        elevation: 3,
        shadowColor: "#8290A2",
        shadowOpacity: 0.1,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
    },

    statementHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 20,
    },

    statementTitle: {
        fontSize: 12,
        fontWeight: "700",
        color: "#102D4A",
    },

    statementSubtitle: {
        fontSize: 9,
        color: "#8290A2",
        marginTop: 5,
    },

    statementIcon: {
        width: 33,
        height: 33,
        borderRadius: 14,
        backgroundColor: "#EAF2F8",
        alignItems: "center",
        justifyContent: "center",
    },

    emptyTransactions: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 32,
    },

    emptyText: {
        color: "#94A3B8",
        fontSize: 9,
        fontWeight: "600",
        marginTop: 12,
    },

    transactionRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 15,
        borderTopWidth: 1,
        borderTopColor: "#F0F2F5",
    },

    transactionIcon: {
        width: 42,
        height: 42,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
    },

    transactionInfo: {
        flex: 1,
        marginLeft: 12,
        marginRight: 8,
    },

    transactionTitle: {
        fontSize: 10,
        fontWeight: "600",
        color: "#334155",
    },

    transactionDate: {
        fontSize: 11,
        color: "#94A3B8",
        marginTop: 5,
    },

    transactionAmount: {
        fontSize: 11,
        fontWeight: "700",
    },

    // CARD CONSOLE MODAL

    consoleOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "flex-end",
    },

    consoleContainer: {
        backgroundColor: "#F5F7FB",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 20,
        paddingBottom: 30,
        maxHeight: "90%",
    },

    consoleHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 18,
    },

    consoleTitle: {
        color: "#102D4A",
        fontSize: 16,
        fontWeight: "700",
    },

    // SCANNER MODAL

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.75)",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 14,
        paddingVertical: 20,
    },

    scannerContainer: {
        width: "100%",
        maxWidth: 440,
        maxHeight: "95%",
        backgroundColor: "#0B1531",
        borderRadius: 30,
        overflow: "hidden",
        elevation: 15,
    },

    scannerContent: {
        padding: 20,
        paddingBottom: 25,
    },

    scannerHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 22,
    },

    scannerHeadingText: {
        flex: 1,
        paddingRight: 8,
    },

    scannerTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#FFFFFF",
    },

    scannerSubtitle: {
        fontSize: 11,
        color: "#AAB8D0",
        marginTop: 5,
        lineHeight: 17,
    },

    scannerHeaderActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
    },

    roundIcon: {
        width: 42,
        height: 42,
        borderRadius: 25,
        backgroundColor: "#263653",
        alignItems: "center",
        justifyContent: "center",
    },

    // SCANNER TABS

    scanTabs: {
        flexDirection: "row",
        backgroundColor: "#172541",
        borderRadius: 17,
        padding: 5,
        marginBottom: 18,
    },

    scanTab: {
        flex: 1,
        minHeight: 50,
        borderRadius: 13,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },

    activeScanTab: {
        backgroundColor: "#063E70",
    },

    scanTabText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "600",
    },

    // CAMERA

    cameraFrame: {
        backgroundColor: "#000000",
        borderRadius: 24,
        borderWidth: 2,
        borderColor: "#26344D",
        height: 370,
        overflow: "hidden",
        marginBottom: 20,
    },

    cameraPreview: {
        flex: 1,
        backgroundColor: "#000000",
    },

    scanOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: "center",
        alignItems: "center",
        padding: 15,
    },

    scanArea: {
        width: "94%",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.7)",
        borderRadius: 12,
        position: "relative",
    },

    chequeScanArea: {
        height: 190,
    },

    qrScanArea: {
        width: 230,
        height: 230,
    },

    scanCornerTopLeft: {
        position: "absolute",
        top: -2,
        left: -2,
        width: 30,
        height: 30,
        borderTopWidth: 4,
        borderLeftWidth: 4,
        borderColor: "#22C55E",
        borderTopLeftRadius: 10,
    },

    scanCornerTopRight: {
        position: "absolute",
        top: -2,
        right: -2,
        width: 30,
        height: 30,
        borderTopWidth: 4,
        borderRightWidth: 4,
        borderColor: "#22C55E",
        borderTopRightRadius: 10,
    },

    scanCornerBottomLeft: {
        position: "absolute",
        bottom: -2,
        left: -2,
        width: 30,
        height: 30,
        borderBottomWidth: 4,
        borderLeftWidth: 4,
        borderColor: "#22C55E",
        borderBottomLeftRadius: 10,
    },

    scanCornerBottomRight: {
        position: "absolute",
        bottom: -2,
        right: -2,
        width: 30,
        height: 30,
        borderBottomWidth: 4,
        borderRightWidth: 4,
        borderColor: "#22C55E",
        borderBottomRightRadius: 10,
    },

    frameInstruction: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "600",
        textAlign: "center",
        marginTop: 22,
        backgroundColor: "rgba(0,0,0,0.55)",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
    },

    cameraPermissionBox: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#111827",
        gap: 15,
        padding: 20,
    },

    permissionTitle: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "600",
        textAlign: "center",
    },

    permissionButton: {
        backgroundColor: "#078BCB",
        borderRadius: 12,
        paddingHorizontal: 20,
        paddingVertical: 12,
    },

    permissionButtonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 12,
    },

    // CAPTURE BUTTON

    captureButton: {
        minHeight: 62,
        backgroundColor: "#078BCB",
        borderRadius: 17,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 13,
        marginBottom: 22,
    },

    captureText: {
        color: "#FFFFFF",
        fontSize: 12,
        fontWeight: "700",
    },

    // CAPTURED IMAGE

    capturedPreview: {
        flex: 1,
        backgroundColor: "#111827",
        padding: 10,
    },

    capturedImage: {
        width: "100%",
        height: "100%",
    },

    capturedBadge: {
        position: "absolute",
        top: 15,
        right: 15,
        backgroundColor: "#15803D",
        borderRadius: 20,
        paddingHorizontal: 11,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
    },

    capturedBadgeText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
    },

    previewActions: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 22,
    },

    retakeButton: {
        flex: 1,
        minHeight: 55,
        padding: 12,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        borderRadius: 12,
        backgroundColor: "#E2E8F0",
    },

    retakeText: {
        color: "#073B68",
        fontWeight: "700",
        fontSize: 11,
    },

    uploadButton: {
        flex: 1,
        minHeight: 55,
        padding: 12,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        borderRadius: 12,
        backgroundColor: "#073B68",
    },

    uploadText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 11,
    },

    // QR RESULT

    qrResultContainer: {
        backgroundColor: "#202D45",
        borderWidth: 1,
        borderColor: "#34435D",
        borderRadius: 16,
        padding: 15,
        marginBottom: 20,
    },

    qrResultHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    qrResultTitle: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },

    qrResultType: {
        color: "#9CAAC1",
        fontSize: 10,
        marginTop: 13,
    },

    qrResultData: {
        color: "#50BCE4",
        fontSize: 11,
        marginTop: 7,
        lineHeight: 18,
    },

    scanAgainButton: {
        backgroundColor: "#078BCB",
        borderRadius: 12,
        padding: 13,
        marginTop: 15,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 8,
    },

    scanAgainText: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "700",
    },

    // SAMPLE CHEQUES

    sampleSection: {
        marginTop: 1,
    },

    sampleHeading: {
        color: "#9CAAC1",
        fontSize: 11,
        fontWeight: "600",
        marginBottom: 14,
    },

    sampleRow: {
        flexDirection: "row",
        gap: 12,
    },

    sampleCard: {
        flex: 1,
        minHeight: 85,
        backgroundColor: "#202D45",
        borderWidth: 1,
        borderColor: "#34435D",
        borderRadius: 16,
        padding: 13,
        justifyContent: "center",
    },

    sampleBank: {
        color: "#FFFFFF",
        fontSize: 11,
        fontWeight: "800",
        marginBottom: 10,
    },

    sampleDetails: {
        color: "#50BCE4",
        fontSize: 10,
        fontWeight: "600",
    },

    scannerFooter: {
        color: "#71829F",
        fontSize: 10,
        textAlign: "center",
        lineHeight: 17,
        marginTop: 22,
    },
});