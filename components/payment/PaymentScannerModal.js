
import React, {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    ScrollView,
    StatusBar,
    Animated,
    Alert,
    ActivityIndicator,
    Platform,
    Linking,
} from "react-native";

import {
    CameraView,
    useCameraPermissions,
} from "expo-camera";

import * as ImagePicker from "expo-image-picker";

import {
    QrCode,
    ScanLine,
    Flashlight,
    FlashlightOff,
    X,
    Image as ImageIcon,
    ReceiptText,
} from "lucide-react-native";


const TEST_QR_CODES = [
    {
        id: "cafe",
        name: "Star Cafe & Roastery",
        amount: "₹450",
        data: "upi://pay?pa=starcafe@upi&pn=Star%20Cafe&am=450&cu=INR",
    },
    {
        id: "reliance",
        name: "Reliance Fresh",
        amount: "₹1050",
        data: "upi://pay?pa=reliance@upi&pn=Reliance%20Fresh&am=1050&cu=INR",
    },
];


export default function PaymentScannerModal({
    visible,
    onClose,
    onQrScanned,
    onChequeCapture,
    onGalleryImageSelected,
}) {
    const [activeTab, setActiveTab] = useState("qr");
    const [flashOn, setFlashOn] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [permissionRequested, setPermissionRequested] = useState(false);

    const [permission, requestPermission] =
        useCameraPermissions();

    const scanLocked = useRef(false);
    const permissionRequestLock = useRef(false);
    const isMounted = useRef(true);

    const scanAnimation = useRef(
        new Animated.Value(0)
    ).current;


    // Track component lifecycle.
    useEffect(() => {
        isMounted.current = true;

        return () => {
            isMounted.current = false;
        };
    }, []);


    // Automatically request camera permission.
    useEffect(() => {
        if (!visible) {
            permissionRequestLock.current = false;
            return;
        }

        if (
            !permission ||
            permission.granted ||
            permissionRequestLock.current ||
            permission.canAskAgain === false
        ) {
            return;
        }

        permissionRequestLock.current = true;

        const requestCameraAccess = async () => {
            try {
                setPermissionRequested(true);

                await requestPermission();

            } catch (error) {
                console.log(
                    "CAMERA PERMISSION ERROR:",
                    error
                );
            } finally {
                permissionRequestLock.current = false;

                if (isMounted.current) {
                    setPermissionRequested(false);
                }
            }
        };

        requestCameraAccess();

    }, [
        visible,
        permission,
        requestPermission,
    ]);


    const requestCameraAccess = async () => {
    try {
        const result = await requestPermission();

        console.log("Camera permission result:", result);

        if (!result.granted) {
            Alert.alert(
                "Camera Permission",
                "Please allow camera access in Chrome site settings."
            );
        }
    } catch (error) {
        console.error("Camera permission error:", error);
    }
};
    // Reset scanner whenever modal opens.
    useEffect(() => {
        if (visible) {
            setActiveTab("qr");
            setFlashOn(false);
            setProcessing(false);
            scanLocked.current = false;
        } else {
            setFlashOn(false);
            setProcessing(false);
            scanLocked.current = false;
        }
    }, [visible]);


    // Scanner animation.
    useEffect(() => {
        if (!visible || !permission?.granted) {
            scanAnimation.setValue(0);
            return;
        }

        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(scanAnimation, {
                    toValue: 1,
                    duration: 1800,
                    useNativeDriver: true,
                }),
                Animated.timing(scanAnimation, {
                    toValue: 0,
                    duration: 1800,
                    useNativeDriver: true,
                }),
            ])
        );

        animation.start();

        return () => {
            animation.stop();
            scanAnimation.setValue(0);
        };

    }, [
        visible,
        permission?.granted,
        scanAnimation,
    ]);


    // Close scanner.
    const handleClose = () => {
        scanLocked.current = false;

        setProcessing(false);
        setFlashOn(false);

        onClose?.();
    };


    // Change scanner tab.
    const handleTabChange = (tab) => {
        scanLocked.current = false;

        setProcessing(false);
        setFlashOn(false);

        setActiveTab(tab);
    };


    // QR code detection.
    const handleBarcodeScanned = ({ data, type }) => {
        if (
            activeTab !== "qr" ||
            scanLocked.current ||
            processing ||
            !data
        ) {
            return;
        }

        scanLocked.current = true;
        setProcessing(true);

        onQrScanned?.({
            data,
            type,
        });

        Alert.alert(
            "QR Code Detected",
            data,
            [
                {
                    text: "Continue",
                    onPress: () => {
                        handleClose();
                    },
                },
                {
                    text: "Scan Again",
                    onPress: () => {
                        scanLocked.current = false;
                        setProcessing(false);
                    },
                },
            ]
        );
    };


    // Select image from gallery.
    const handleGallery = async () => {
        try {
            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images"],
                    allowsEditing: false,
                    quality: 1,
                });

            if (result.canceled) {
                return;
            }

            const image = result.assets?.[0];

            if (!image) {
                return;
            }

            onGalleryImageSelected?.(image);

            Alert.alert(
                "Image Selected",
                "Your image has been selected successfully. QR image decoding can be connected next."
            );

        } catch (error) {
            console.log(
                "GALLERY ERROR:",
                error
            );

            Alert.alert(
                "Gallery Error",
                "Unable to open your gallery."
            );
        }
    };


    // Test QR codes.
    const handleTestQR = (item) => {
        if (scanLocked.current) {
            return;
        }

        scanLocked.current = true;

        onQrScanned?.({
            data: item.data,
            type: "qr",
            test: true,
        });

        Alert.alert(
            "Test QR Code",
            `${item.name}\nAmount: ${item.amount}`,
            [
                {
                    text: "Continue",
                    onPress: handleClose,
                },
                {
                    text: "Scan Again",
                    onPress: () => {
                        scanLocked.current = false;
                    },
                },
            ]
        );
    };


    // Cheque capture.
    const handleChequeCapture = () => {
        if (onChequeCapture) {
            onChequeCapture();
        } else {
            Alert.alert(
                "Cheque Scanner",
                "Cheque capture is ready for your cheque processing integration."
            );
        }
    };


    // Handle permanently denied permission.
    const handleOpenSettings = () => {
        if (Platform.OS === "web") {
            Alert.alert(
                "Camera Permission",
                "Please allow camera access in your browser's site settings, then reload the page."
            );

            return;
        }

        Linking.openSettings();
    };


    const scanLineTranslate =
        scanAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 290],
        });


    const cameraGranted = permission?.granted === true;

    const permissionDenied =
        permission?.canAskAgain === false &&
        !cameraGranted;


    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={handleClose}
        >
            <StatusBar
                backgroundColor="#10182C"
                barStyle="light-content"
                translucent
            />

            <View className="flex-1 bg-black/75 justify-center items-center px-[15px]">

                {/* MAIN SCANNER PANEL */}
                <View
                    className="w-full h-[91%] bg-[#0D1733] rounded-[34px] overflow-hidden border border-[#253455]"
                    style={{
                        elevation: 20,
                    }}
                >

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 27,
                            paddingTop: 20,
                            paddingBottom: 25,
                        }}
                    >

                        {/* HEADER */}
                        <View className="flex-row items-start justify-between">

                            <View className="flex-1 pr-3">

                                <Text className="text-white text-[15px] font-semibold">
                                    {activeTab === "qr"
                                        ? "QR Code Scanner"
                                        : "Cheque Scanner"}
                                </Text>

                                <Text className="text-white text-[11px] mt-1">
                                    {activeTab === "qr"
                                        ? "Point camera at any UPI QR code"
                                        : "Position your cheque inside the frame"}
                                </Text>

                            </View>

                            <View className="flex-row items-center gap-2">

                                {/* FLASHLIGHT */}
                                <TouchableOpacity
                                    onPress={() =>
                                        setFlashOn(previous => !previous)
                                    }
                                    activeOpacity={0.7}
                                    disabled={!cameraGranted}
                                    className="w-[55px] h-[55px] rounded-full bg-[#27344F] items-center justify-center"
                                    style={{
                                        opacity: cameraGranted ? 1 : 0.45,
                                    }}
                                >
                                    {flashOn ? (
                                        <Flashlight
                                            color="white"
                                            size={22}
                                        />
                                    ) : (
                                        <FlashlightOff
                                            color="white"
                                            size={22}
                                        />
                                    )}
                                </TouchableOpacity>


                                {/* CLOSE */}
                                <TouchableOpacity
                                    onPress={handleClose}
                                    activeOpacity={0.7}
                                    className="w-[55px] h-[55px] rounded-full bg-[#27344F] items-center justify-center"
                                >
                                    <X
                                        color="white"
                                        size={25}
                                    />
                                </TouchableOpacity>

                            </View>

                        </View>


                        {/* TABS */}
                        <View className="flex-row bg-[#202D49] rounded-[17px] p-1 mt-6">

                            <TouchableOpacity
                                onPress={() =>
                                    handleTabChange("qr")
                                }
                                className={`flex-1 flex-row items-center justify-center rounded-[13px] py-[14px] ${
                                    activeTab === "qr"
                                        ? "bg-[#063C72]"
                                        : ""
                                }`}
                            >
                                <QrCode
                                    size={20}
                                    color="white"
                                />

                                <Text className="text-white text-[11px] ml-2">
                                    Scan & Pay (QR)
                                </Text>
                            </TouchableOpacity>


                            <TouchableOpacity
                                onPress={() =>
                                    handleTabChange("cheque")
                                }
                                className={`flex-1 flex-row items-center justify-center rounded-[13px] py-[14px] ${
                                    activeTab === "cheque"
                                        ? "bg-[#063C72]"
                                        : ""
                                }`}
                            >
                                <ReceiptText
                                    size={20}
                                    color="white"
                                />

                                <Text className="text-white text-[11px] ml-2">
                                    Scan Cheque
                                </Text>
                            </TouchableOpacity>

                        </View>


                        {/* CAMERA SCANNER */}
                        <View className="mt-6 h-[455px] rounded-[30px] bg-black border-2 border-[#293750] overflow-hidden items-center justify-center">

                            {cameraGranted ? (

                                <CameraView
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        position: "absolute",
                                    }}
                                    facing="back"
                                    enableTorch={flashOn}
                                    barcodeScannerSettings={
                                        activeTab === "qr"
                                            ? {
                                                barcodeTypes: ["qr"],
                                            }
                                            : {
                                                barcodeTypes: [],
                                            }
                                    }
                                    onBarcodeScanned={
                                        activeTab === "qr"
                                            ? handleBarcodeScanned
                                            : undefined
                                    }
                                />

                            ) : (

                                <View className="items-center px-6">

                                    <QrCode
                                        size={48}
                                        color="#35B8E9"
                                    />

                                    <Text className="text-white text-center mt-4 text-[14px] font-semibold">
                                        {permissionDenied
                                            ? "Camera Access Required"
                                            : "Starting Camera..."}
                                    </Text>

                                    <Text className="text-[#A4B1CC] text-center text-[11px] mt-2 leading-5">
                                        {permissionDenied
                                            ? "Camera access has been denied. Please enable it in your device or browser settings."
                                            : permissionRequested
                                                ? "Please allow camera access when prompted."
                                                : "Preparing your camera for scanning."}
                                    </Text>

                                    {permissionDenied && (
                                        <TouchableOpacity
                                            onPress={handleOpenSettings}
                                            className="bg-[#0874B9] px-6 py-3 rounded-xl mt-5"
                                        >
                                            <Text className="text-white font-semibold">
                                                Open Settings
                                            </Text>
                                        </TouchableOpacity>
                                    )}

                                    {!permission && (
                                        <ActivityIndicator
                                            size="small"
                                            color="#36B9EF"
                                            style={{
                                                marginTop: 20,
                                            }}
                                        />
                                    )}

                                </View>

                            )}


                            {/* SCANNING FRAME */}
                            {cameraGranted && (

                                <View
                                    pointerEvents="none"
                                    className="w-[78%] h-[82%] rounded-[25px] border-[3px] border-[#21B8E9] overflow-hidden justify-center"
                                    style={{
                                        borderBottomColor: "#1CCB76",
                                        borderRightColor: "#1CCB76",
                                    }}
                                >

                                    {activeTab === "qr" && (
                                        <Animated.View
                                            style={{
                                                position: "absolute",
                                                left: 0,
                                                right: 0,
                                                height: 3,
                                                backgroundColor: "#30C9DB",
                                                transform: [
                                                    {
                                                        translateY: scanLineTranslate,
                                                    },
                                                ],
                                            }}
                                        />
                                    )}

                                </View>

                            )}


                            {/* CAMERA INSTRUCTION */}
                            <View
                                pointerEvents="none"
                                className="absolute bottom-[28px] flex-row items-center justify-center"
                            >

                                <View
                                    className="w-3 h-3 rounded-full mr-3"
                                    style={{
                                        backgroundColor: cameraGranted
                                            ? "#20C96A"
                                            : "#E5A832",
                                    }}
                                />

                                <Text className="text-white text-[11px] font-semibold">
                                    {cameraGranted
                                        ? activeTab === "qr"
                                            ? "Align any UPI QR code inside frame"
                                            : "Align cheque inside frame"
                                        : "Waiting for camera access"}
                                </Text>

                            </View>


                            {/* PROCESSING */}
                            {processing && (

                                <View className="absolute inset-0 bg-black/65 items-center justify-center">

                                    <ActivityIndicator
                                        size="large"
                                        color="#36B9EF"
                                    />

                                    <Text className="text-white mt-3">
                                        Processing
                                    </Text>

                                </View>

                            )}

                        </View>

     
                        {/* GALLERY OR CHEQUE */}
                        {activeTab === "qr" ? (

                            <TouchableOpacity
                                onPress={handleGallery}
                                activeOpacity={0.75}
                                className="h-[60px] rounded-[17px] bg-[#202D43] border border-[#34445F] flex-row items-center justify-center mt-7"
                            >
                                <ImageIcon
                                    size={21}
                                    color="#36B9EF"
                                />

                                <Text className="text-white text-[15px] ml-3">
                                    Scan from Gallery
                                </Text>
                            </TouchableOpacity>

                        ) : (

                            <TouchableOpacity
                                onPress={handleChequeCapture}
                                activeOpacity={0.75}
                                className="h-[60px] rounded-[17px] bg-[#0874B9] flex-row items-center justify-center mt-7"
                            >
                                <ScanLine
                                    size={21}
                                    color="white"
                                />

                                <Text className="text-white text-[15px] ml-3">
                                    Capture Cheque
                                </Text>
                            </TouchableOpacity>

                        )}


                        {/* TEST QR CODES */}
                        {activeTab === "qr" && (

                            <View className="mt-8">

                                <Text className="text-white text-[11px] mb-4">
                                    Test QR Codes (Tap to scan in emulator):
                                </Text>

                                <View className="flex-row gap-3">

                                    {TEST_QR_CODES.map((item) => (

                                        <TouchableOpacity
                                            key={item.id}
                                            onPress={() =>
                                                handleTestQR(item)
                                            }
                                            activeOpacity={0.7}
                                            className="flex-1 bg-[#202D43] border border-[#34445F] rounded-[17px] p-3"
                                        >

                                            <View className="flex-row items-center">

                                                <QrCode
                                                    size={19}
                                                    color="#39B9E9"
                                                />

                                                <Text className="text-white text-[12px] ml-2 flex-1">
                                                    {item.name}
                                                </Text>

                                            </View>

                                            <Text className="text-[#A4B1CC] text-[12px] mt-3">
                                                {item.amount} • Tap to Scan
                                            </Text>

                                        </TouchableOpacity>

                                    ))}

                                </View>

                            </View>

                        )}

                    </ScrollView>

                </View>

            </View>

        </Modal>
    );
}
