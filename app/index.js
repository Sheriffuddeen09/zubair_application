import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Device from "expo-device";
import { useState } from "react";
import { ActivityIndicator } from "react-native";
import Toast from "react-native-toast-message";
import api from "../app/Api/axios";
import AccountCreatedModal from "../components/AccountCreatedModal";
import { useProcessing } from "../context/ProcessingContext";

import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Calendar,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Smartphone,
  User,
  UserPlus,
} from "lucide-react-native";

// --------------------------------------------------
// COLORS /home
// --------------------------------------------------

const C = {
  navy: "#002B52",
  blue: "#003767",
  background: "#F5F7FA",
  white: "#FFFFFF",
  border: "#A3AFBC",
  muted: "#737D89",
  placeholder: "#9AA4B2",
  red: "#C83B42",
  tab: "#E9EEF5",
  lightBlue: "#EAF0F8",
  darkText: "#202936",
};

// --------------------------------------------------
// INPUT COMPONENT
// --------------------------------------------------


function FormField({
    label,
    placeholder,
    icon: Icon,
    value,
    onChangeText,
    error,
    password,
    visible,
    toggleVisibility,
    keyboardType = "default",
    maxLength,
    prefix,
    iconSize = 29,
}) {
    const [focused, setFocused] = useState(false);

    return (
        <View className="mb-[23px]">
            <Text
                className="text-[14px] font-medium tracking-[0.4px] mb-[11px]"
                style={{ color: C.darkText }}
            >
                {label}
            </Text>

            <View
                className="flex-row items-center rounded-[19px] px-[17px]"
                style={{
                    minHeight: 84,
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1.5,
                    borderColor: error
                        ? "#DC2626"
                        : focused
                            ? C.blue
                            : "#DCE3ED",
                }}
            >
                {/* FIXED ICON SIZE */}
                {Icon && (
                    <View
                        style={{
                            width: 38,
                            alignItems: "flex-start",
                            justifyContent: "center",
                            flexShrink: 0,
                        }}
                    >
                        <Icon
                            size={iconSize}
                            color={focused ? C.blue : C.placeholder}
                            strokeWidth={2.2}
                        />
                    </View>
                )}

                {/* COUNTRY CODE */}
                {!!prefix && (
                    <Text
                        style={{
                            color: C.blue,
                            fontSize: 16,
                            fontWeight: "700",
                            marginRight: 9,
                        }}
                    >
                        {prefix}
                    </Text>
                )}

                <TextInput
                    className="auth-input flex-1 text-[16px]"
                    style={{
                        minWidth: 0,
                        color: C.darkText,
                        backgroundColor: "transparent",
                        paddingVertical: 0,
                        paddingHorizontal: 0,
                        borderWidth: 0,
                        outlineWidth: 0,
                        elevation: 0,
                        flexShrink: 1,
                        ...(Platform.OS === "web"
                            ? {
                                outlineStyle: "none",
                                WebkitAppearance: "none",
                                WebkitBoxShadow: "none",
                            }
                            : {}),
                    }}
                    placeholder={placeholder}
                    placeholderTextColor={C.placeholder}
                    value={value}
                    onChangeText={onChangeText}
                    secureTextEntry={password && !visible}
                    keyboardType={keyboardType}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="off"
                    importantForAutofill="no"
                    textContentType="none"
                    maxLength={maxLength}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    underlineColorAndroid="transparent"
                    selectionColor={C.blue}
                />

                {password && (
                    <TouchableOpacity
                        onPress={toggleVisibility}
                        hitSlop={12}
                        style={{ flexShrink: 0, marginLeft: 8 }}
                    >
                        {visible ? (
                            <Eye size={27} color={C.blue} />
                        ) : (
                            <EyeOff size={27} color={C.blue} />
                        )}
                    </TouchableOpacity>
                )}
            </View>

            {!!error && (
                <Text className="text-red-600 text-[12px] mt-2">
                    {error}
                </Text>
            )}
        </View>
    );
}


export default function AuthScreen() {

  const router = useRouter();

  const [mode, setMode] = useState("login");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [accepted, setAccepted] = useState(false);

  const [accountType, setAccountType] = useState("Savings Advantage");

  const [errors, setErrors] = useState({});

  const [loading, setLoading] = useState(false);
  const { showProcessing, hideProcessing } = useProcessing();
 
  const [showAccountCreated, setShowAccountCreated] = useState(false);

  const [accountCreated, setAccountCreated] = useState(null);

  const initialForm = {
    username: "",
    fullName: "",
    mobile: "",
    email: "",
    dob: "",
    accountType: "Savings Advantage",
    referenceNumber: "",
    password: "",
    confirmPassword: "",
};

const [form, setForm] = useState(initialForm);


  const update = (key, value) => {

    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: "",
    }));

  };


  const changeMode = (next) => {

    Keyboard.dismiss();

    setMode(next);
    setErrors({});
    setShowPassword(false);
    setShowConfirm(false);

  };



  const resetForm = () => {
    setForm({ ...initialForm });

    setAccountType("Savings Advantage");

    setAccepted(false);

    setErrors({});

    setShowPassword(false);

    setShowConfirm(false);
};


const closeAccountCreated = () => {
    setShowAccountCreated(false);

    // Reset inputs only after closing the modal.
    resetForm();
};

  const validate = () => {

    const e = {};

    if (mode === "login") {

      if (!form.username.trim()) {
        e.username = "Username is required";
      }

    } else {

      if (!form.fullName.trim()) {
        e.fullName = "Full name is required";
      }

            
      if (!form.mobile.trim()) {
          e.mobile = "Mobile number is required";
      } else if (!/^\d{10}$/.test(form.mobile)) {
          e.mobile = "Enter a valid 10-digit Indian mobile number";
      }

      if (!form.referenceNumber.trim()) {
          e.referenceNumber = "PAN number is required";
      } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.referenceNumber)) {
          e.referenceNumber = "Enter a valid 10-character PAN number";
      }


      if (!form.email.trim()) {
        e.email = "Email address is required";
      } else if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
      ) {
        e.email = "Enter a valid email address";
      }

      if (!form.dob.trim()) {
        e.dob = "Date of birth is required";
      }

    }

    if (!form.password.trim()) {

      e.password = "Password is required";

    } else if (form.password.length < 8) {

      e.password = "Minimum 8 characters required";

    }

    if (mode === "register") {

      if (!form.confirmPassword.trim()) {

        e.confirmPassword = "Confirm your password";

      } else if (
        form.password !== form.confirmPassword
      ) {

        e.confirmPassword = "Passwords do not match";

      }

      if (!accepted) {
        e.terms = "Please accept the terms and conditions";
      }

    }

    setErrors(e);

    return Object.keys(e).length === 0;

  };


  const convertDob = (value) => {
    const digits = String(value || "").replace(/\D/g, "");

    if (digits.length !== 8) {
        return "";
    }

    const day = digits.slice(0, 2);
    const month = digits.slice(2, 4);
    const year = digits.slice(4, 8);

    const date = new Date(`${year}-${month}-${day}T00:00:00`);

    // Validate the actual calendar date.
    if (
        date.getFullYear() !== Number(year) ||
        date.getMonth() + 1 !== Number(month) ||
        date.getDate() !== Number(day)
    ) {
        return "";
    }

    return `${year}-${month}-${day}`;
};
  

const handleSubmit = async () => {
    Keyboard.dismiss();

    if (loading) {
        return;
    }

    // Clear previous errors before validating again.
    setErrors({});

    if (!validate()) {
        return;
    }

    setLoading(true);
    showProcessing();

    try {
        let response;

        // =====================================================
        // REGISTER
        // =====================================================
        if (mode === "register") {

            // Convert DDMMYYYY into YYYY-MM-DD.
            const digits = String(form.dob || "").replace(/\D/g, "");

            if (digits.length !== 8) {
                setErrors((previous) => ({
                    ...previous,
                    dob: "Enter date of birth in DDMMYYYY format.",
                }));

                Toast.show({
                    type: "error",
                    text1: "Invalid date of birth",
                    text2: "Enter your date of birth using DDMMYYYY.",
                });

                return;
            }

            const day = digits.slice(0, 2);
            const month = digits.slice(2, 4);
            const year = digits.slice(4, 8);

            const date = new Date(
                `${year}-${month}-${day}T00:00:00`
            );

            // Check that the date is a real calendar date.
            if (
                date.getFullYear() !== Number(year) ||
                date.getMonth() + 1 !== Number(month) ||
                date.getDate() !== Number(day)
            ) {
                setErrors((previous) => ({
                    ...previous,
                    dob: "Please enter a valid date of birth.",
                }));

                Toast.show({
                    type: "error",
                    text1: "Invalid date",
                    text2: "Please check your day, month and year.",
                });

                return;
            }

            const formattedDob = `${year}-${month}-${day}`;

            // Send registration details to Laravel.
            response = await api.post("/api/register", {
                fullName: form.fullName.trim(),
                mobile: `+91${form.mobile}`,
                email: form.email.trim().toLowerCase(),
                dob: formattedDob,
                accountType,
                referenceNumber: form.referenceNumber.trim(),
                password: form.password,
                password_confirmation: form.confirmPassword,
            });

            const data = response.data;

            // Check registration response.
            if (!data.success) {
                Toast.show({
                    type: "error",
                    text1: "Registration failed",
                    text2: data.message || "Please try again.",
                });

                return;
            }

            // Ensure account details were returned.
            if (!data.account_details) {
                Toast.show({
                    type: "error",
                    text1: "Account details unavailable",
                    text2: "Please contact support.",
                });

                return;
            }

            // Save account details for the account-created modal.
            setAccountCreated(data.account_details);

            // Save authentication token.
            if (data.token) {
                await AsyncStorage.setItem("token", data.token);
            }

            // Save registered user information.
            if (data.user) {
                await AsyncStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );
            }

            // Save account information.
            await AsyncStorage.setItem(
                "account_details",
                JSON.stringify(data.account_details)
            );

            Toast.show({
                type: "success",
                text1: "Registration successful",
                text2: data.message || "Your account has been created successfully.",
            });

            // Display the account-created modal.
            setShowAccountCreated(true);

            // Stop here so the modal can be displayed.
            // Navigate from the modal's Continue button.
            return;
        }

        // =====================================================
        // LOGIN
        // =====================================================
        response = await api.post("/api/login", {
            username: form.username.trim(),
            password: form.password,
            device_name:
                Device.deviceName ||
                Device.modelName ||
                "Mobile device",
        });

        const data = response.data;

        // OTP verification required.
        if (data.success && data.otp_required) {
            router.push({
                pathname: "/verify-login-otp",
                params: {
                    username: form.username.trim(),
                    email: data.email || "",
                },
            });

            return;
        }

        // Successful login without OTP.
        if (data.success && data.token) {

            await AsyncStorage.setItem("token", data.token);

            if (data.user) {
                await AsyncStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );
            }

            Toast.show({
                type: "success",
                text1: "Login successful",
                text2: data.message || "Welcome back!",
            });

            router.replace("/(tabs)/home");

            return;
        }

        // Login unsuccessful.
        Toast.show({
            type: "error",
            text1: "Login failed",
            text2: data.message || "Unable to log in. Please try again.",
        });

    } catch (error) {

        console.log(
            "AUTHENTICATION ERROR:",
            error.response?.data || error.message
        );

        const status = error.response?.status;
        const responseData = error.response?.data;

        // =====================================================
        // LARAVEL VALIDATION ERRORS
        // =====================================================
        if (status === 422 && responseData?.errors) {

            const backendErrors = responseData.errors;
            const mappedErrors = {};

            const fieldMapping = {
                fullName: "fullName",
                mobile: "mobile",
                email: "email",
                dob: "dob",
                accountType: "accountType",
                referenceNumber: "referenceNumber",
                password: "password",
                password_confirmation: "confirmPassword",
            };

            Object.keys(backendErrors).forEach((field) => {
                const localField = fieldMapping[field] || field;

                mappedErrors[localField] =
                    backendErrors[field]?.[0] || "Invalid value.";
            });

            setErrors((previous) => ({
                ...previous,
                ...mappedErrors,
            }));
        }

        // =====================================================
        // ERROR MESSAGE
        // =====================================================
        let errorMessage =
            responseData?.message ||
            "Something went wrong. Please try again.";

        if (!error.response) {
            errorMessage =
                "Unable to connect to the server. Check your internet connection.";
        } else if (status === 401) {
            errorMessage =
                responseData?.message || "Invalid login details.";
        } else if (status === 422) {
            errorMessage =
                responseData?.message || "Please check your details.";
        } else if (status >= 500) {
            errorMessage =
                "Server error. Please try again later.";
        }

        Toast.show({
            type: "error",
            text1:
                mode === "register"
                    ? "Registration failed"
                    : "Login failed",
            text2: errorMessage,
        });

    } finally {
        hideProcessing();
        setLoading(false);
    }
};



 
  const accountTypes = [
    "Savings Advantage",
    "Salary Account",
    "YES Prosperity",
  ];

   
  return (

    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: C.background }}
      edges={["top", "left", "right"]}
    >

      <StatusBar
        backgroundColor={C.navy}
        barStyle="light-content"
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={
          Platform.OS === "ios" ? "padding" : undefined
        }
      >

        
<View
    style={{ backgroundColor: C.navy }}
    className="flex-1 relative"
>
    {/* FIXED BLUE HEADER */}

    <View
        pointerEvents="none"
        className="absolute top-0 left-0 right-0"
        style={{
            height: 353,
            backgroundColor: C.navy,
            zIndex: 0,
        }}
    />

    {/* FIXED HEADER CONTENT MOBILE */}

    <View
        pointerEvents="box-none"
        className="absolute top-0 left-0 right-0 px-[36px] pt-[62px]"
        style={{
            height: 260,
            zIndex: 20,
            elevation: 20,
            backgroundColor: C.navy,
            alignItems: "flex-start",
        }}
    >
        {/* APP LOGO */}

        <Image
            source={require("../assets/images/logo.png")}
            style={{
                width: 60,
                height: 60
            }}
        />

        {/* HEADER TITLE */}

        <Text
            className="text-white text-[28px] font-bold mt-[27px]"
            style={{
                alignSelf: "flex-start",
                textAlign: "left",
            }}
        >
            {mode === "login"
                ? "Welcome to Yes Bank"
                : "Join Our Platform"}
        </Text>

        {/* SUBTITLE */}

        <Text
            className="text-[15px] mt-[4px]"
            style={{
                color: "#DCE8F4",
                alignSelf: "flex-start",
                textAlign: "left",
            }}
        >
            {mode === "login"
                ? "Secure Login to Your Account"
                : "Create your account with us"}
        </Text>
    </View>

          <ScrollView
            className="flex-1"
            style={{ zIndex: 1 }}
            contentContainerStyle={{
              paddingTop: 280,
              paddingBottom: 40,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >

            {/* MAIN WHITE CARD */}

            <View
              className="mx-[30px] bg-white px-[33px] pt-[33px] pb-[34px]"
              style={{
                borderRadius: 32,
                elevation: 9,
                shadowColor: "#000",
                shadowOpacity: 0.13,
                shadowRadius: 13,
                shadowOffset: {
                  width: 0,
                  height: 6,
                },
              }}
            >

              {/* LOGIN / REGISTER TOGGLE */}

              <View
                className="flex-row p-[6px] rounded-[22px] mb-[32px]"
                style={{
                  backgroundColor: C.tab,
                }}
              >

                {/* SIGN IN */}

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => changeMode("login")}
                  className="flex-1 flex-row items-center justify-center py-[19px] rounded-[17px]"
                  style={{
                    backgroundColor:
                      mode === "login"
                        ? C.blue
                        : "transparent",
                  }}
                >

                  <LogIn
                    size={21}
                    color={
                      mode === "login"
                        ? "#FFFFFF"
                        : C.blue
                    }
                  />

                  <Text
                    className="ml-[9px] text-[14px] font-bold"
                    style={{
                      color:
                        mode === "login"
                          ? "#FFFFFF"
                          : C.blue,
                    }}
                  >
                    Sign In
                  </Text>

                </TouchableOpacity>

                {/* CREATE */}

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => changeMode("register")}
                  className="flex-1 flex-row items-center justify-center py-[19px] rounded-[17px]"
                  style={{
                    backgroundColor:
                      mode === "register"
                        ? C.blue
                        : "transparent",
                  }}
                >

                  <UserPlus
                    size={21}
                    color={
                      mode === "register"
                        ? "#FFFFFF"
                        : C.blue
                    }
                  />

                  <Text
                    className="ml-[9px] text-[14px] font-bold"
                    style={{
                      color:
                        mode === "register"
                          ? "#FFFFFF"
                          : C.blue,
                    }}
                  >
                    Create
                  </Text>

                </TouchableOpacity>

              </View>

              {/* FORM TITLE */}

              <Text
                className="text-[27px] font-bold"
                style={{ color: C.blue }}
              >
                {mode === "login"
                  ? "Secure Login"
                  : "Open Your Account"}
              </Text>

              <Text
                className="text-[14px] tracking-[0.4px] mt-[3px] mb-[30px]"
                style={{
                  color: C.muted,
                  lineHeight: 21,
                }}
              >
                {mode === "login"
                  ? "Enter your Username and Password to continue"
                  : "Enter your details to create an account"}
              </Text>

              {/* REGISTRATION FORM */}

              {mode === "register" && (
                <>

                  {/* ACCOUNT TYPE */}

                  <View className="mb-[25px]">

                    <Text
                      className="text-[14px] font-medium mb-[13px]"
                      style={{ color: C.darkText }}
                    >
                      Account Type
                    </Text>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >

                      {accountTypes.map((type) => {

                        const selected = accountType === type;

                        return (

                          <TouchableOpacity
                            key={type}
                            onPress={() => {
                              setAccountType(type);
                              update("accountType", type);
                            }}
                            className="px-[17px] py-[15px] rounded-[17px] mr-[10px]"
                            style={{
                              backgroundColor: selected
                                ? C.blue
                                : "#F1F4F8",
                              borderWidth: 1.5,
                              borderColor: selected
                                ? C.blue
                                : "#E0E5EB",
                            }}
                          >

                            <Text
                              className="text-[14px] font-semibold"
                              style={{
                                color: selected
                                  ? "#FFFFFF"
                                  : C.darkText,
                              }}
                            >
                              {type}
                            </Text>

                          </TouchableOpacity>

                        );

                      })}

                    </ScrollView>

                  </View>

                  {/* FULL NAME */}

                  <FormField
                    label="Full Name *"
                    placeholder="Enter your full name"
                    icon={User}
                    value={form.fullName}
                    onChangeText={(v) => update("fullName", v)}
                    error={errors.fullName}
                  />

                  {/* MOBILE NUMBER */}

                  
                    <FormField
                        label="Mobile Number *"
                        placeholder="Enter 10-digit mobile number"
                        icon={Smartphone}
                        iconSize={30}
                        prefix="+91"
                        value={form.mobile}
                        onChangeText={(value) =>
                            update("mobile", value.replace(/\D/g, "").slice(0, 10))
                        }
                        keyboardType="number-pad"
                        maxLength={10}
                        error={errors.mobile}
                    />


                  {/* EMAIL */}

                  <FormField
                    label="Email Address *"
                    placeholder="name@example.com"
                    icon={Mail}
                    value={form.email}
                    onChangeText={(v) => update("email", v)}
                    keyboardType="email-address"
                    error={errors.email}
                  />

                  {/* DATE OF BIRTH */}

                  <FormField
                    label="Date of Birth *"
                    placeholder="DD-MM-YYYY"
                    icon={Calendar}
                    value={form.dob}
                    onChangeText={(v) => update("dob", v)}
                    error={errors.dob}
                  />

                  {/* REFERENCE NUMBER */}

                  
                  <FormField
                      label="PAN Number *"
                      placeholder="E.g ABGHGFVV12"
                      icon={CreditCard}
                      iconSize={30}
                      value={form.referenceNumber}
                      onChangeText={(value) =>
                          update(
                              "referenceNumber",
                              value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10)
                          )
                      }
                      keyboardType="default"
                      maxLength={10}
                      error={errors.referenceNumber}
                  />


                </>
              )}

              {/* LOGIN USERNAME */}

              {mode === "login" && (
                <FormField
                  label="Username"
                  placeholder="Enter your Username"
                  icon={User}
                  value={form.username}
                  onChangeText={(v) => update("username", v)}
                  error={errors.username}
                />
              )}

              {/* PASSWORD */}

              <FormField
                label={
                  mode === "register"
                    ? "Set Password / MPIN"
                    : "Password / MPIN"
                }
                placeholder="Enter your password"
                icon={Lock}
                value={form.password}
                onChangeText={(v) => update("password", v)}
                password
                visible={showPassword}
                toggleVisibility={() =>
                  setShowPassword(!showPassword)
                }
                error={errors.password}
              />

              {/* CONFIRM PASSWORD */}

              {mode === "register" && (
                <>

                  <FormField
                    label="Confirm Password / MPIN"
                    placeholder="Re-enter your password"
                    icon={ShieldCheck}
                    value={form.confirmPassword}
                    onChangeText={(v) =>
                      update("confirmPassword", v)
                    }
                    password
                    visible={showConfirm}
                    toggleVisibility={() =>
                      setShowConfirm(!showConfirm)
                    }
                    error={errors.confirmPassword}
                  />

                  {/* TERMS */}

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      setAccepted(!accepted);

                      setErrors((previous) => ({
                        ...previous,
                        terms: "",
                      }));
                    }}
                    className="flex-row items-start mb-[22px]"
                  >

                    <View
                      className="w-[31px] h-[31px] rounded-[4px] items-center justify-center mr-[18px] mt-[2px]"
                      style={{
                        backgroundColor: accepted
                          ? C.blue
                          : "#FFFFFF",
                        borderWidth: 1.5,
                        borderColor: C.blue,
                      }}
                    >

                      {accepted && (
                        <Text className="text-white font-bold text-[19px]">
                          ✓
                        </Text>
                      )}

                    </View>

                    <Text
                      className="flex-1 text-[14px]"
                      style={{
                        color: C.muted,
                        lineHeight: 21,
                      }}
                    >
                      I accept the Terms and Conditions and Privacy Policy.
                    </Text>

                  </TouchableOpacity>

                  {!!errors.terms && (
                    <Text className="text-red-600 text-xs mb-4">
                      {errors.terms}
                    </Text>
                  )}

                </>
              )}

              {/* FORGOT PASSWORD */}

              {mode === "login" && (
                 
    <View className="flex-row justify-end mt-[-10px] mb-[22px]">
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.push("/forgot-password")}
            hitSlop={10}
        >
            <Text
                style={{
                    color: C.blue,
                    fontSize: 14,
                    fontWeight: "700",
                }}
            >
                Forgot Password?
            </Text>
        </TouchableOpacity>
    </View>
)}
                
              

              {/* SUBMIT BUTTON */}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSubmit}
                disabled={loading}
                className="flex-row items-center justify-center rounded-[19px] py-[23px]"
                style={{
                    backgroundColor: loading ? "#66829C" : C.blue,
                    opacity: loading ? 0.8 : 1,
                }}
            >
                {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                    <>
                        {mode === "login" ? (
                            <LogIn size={23} color="#FFFFFF" />
                        ) : (
                            <UserPlus size={23} color="#FFFFFF" />
                        )}

                        <Text className="text-white text-[18px] font-bold ml-[12px]">
                            {mode === "login"
                                ? "Log In"
                                : "Create Account"}
                        </Text>
                    </>
                )}
            </TouchableOpacity>
              {/* DIVIDER */}

              <View
                className="h-[1px] mt-[28px]"
                style={{
                  backgroundColor: "#E6E8EB",
                }}
              />

              {/* BOTTOM SWITCH */}

              <View className="flex-row items-center justify-center flex-wrap mt-[48px]">

                <Text
                  className="text-[14px]"
                  style={{ color: C.muted }}
                >
                  {mode === "login"
                    ? "New to the app? "
                    : "Already have an account? "}
                </Text>

                <TouchableOpacity
                  onPress={() =>
                    changeMode(
                      mode === "login"
                        ? "register"
                        : "login"
                    )
                  }
                >

                  <Text
                    className="text-[14px] font-bold"
                    style={{ color: C.blue }}
                  >
                    {mode === "login"
                      ? "Create Account"
                      : "Sign In"}
                  </Text>

                </TouchableOpacity>

              </View>

            </View>

            {/* SECURITY logo TIP CARD */}

            <View
              className="mx-[30px] mt-[27px] p-[20px] rounded-[23px] flex-row items-center"
              style={{
                borderWidth: 1.5,
                borderColor: "#E2E7EC",
                backgroundColor: "#FAFBFD",
              }}
            >

              <View
                className="w-[57px] h-[57px] rounded-full items-center justify-center mr-[16px]"
                style={{
                  backgroundColor: C.lightBlue,
                }}
              >

                <ShieldCheck
                  size={30}
                  color={C.blue}
                  fill={C.blue}
                  stroke="#FFFFFF"
                />

              </View>

              <View className="flex-1">

                <Text
                  className="text-[14px] font-bold"
                  style={{ color: C.blue }}
                >
                  Security Tip
                </Text>

                <Text
                  className="text-[13px] mt-[3px]"
                  style={{
                    color: C.muted,
                    lineHeight: 19,
                  }}
                >
                  Keep your account information private and secure.
                </Text>

              </View>

            </View>

          </ScrollView>

        </View>

      </KeyboardAvoidingView>

                  <AccountCreatedModal
    visible={showAccountCreated}
    account={accountCreated}
    onProceed={() => {
        closeAccountCreated()
        setAccountCreated(null);

        setMode("login");
        setErrors({});

        setForm((previous) => ({
            ...previous,
            username: previous.email,
            password: "",
            confirmPassword: "",
        }));

        setShowPassword(false);
        setShowConfirm(false);
        setAccepted(false);
    }}
/>
 
    </SafeAreaView>
  );
}
