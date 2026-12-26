
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
 
const API_URL =
    process.env.EXPO_PUBLIC_API_URL ||
    (Platform.OS === "web"
        ? "http://localhost:8000"
        : "http://10.0.2.2:8000");

const api = axios.create({
    baseURL: API_URL,
    timeout: 60000,
    withCredentials: Platform.OS === "web",
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

 
api.interceptors.request.use(
    async (config) => {
        try {
            // Native apps use Bearer token authentication.
            // Web can also use a token if one exists.
            const token = await AsyncStorage.getItem("token");

            if (token) {
                config.headers = config.headers || {};
                config.headers.Authorization = `Bearer ${token}`;
            }

            return config;
        } catch (error) {
            console.log("Token retrieval error:", error);
            return Promise.reject(error);
        }
    },
    (error) => Promise.reject(error)
);

// =====================================
// RESPONSE INTERCEPTOR
// =====================================

api.interceptors.response.use(
    (response) => response,

    (error) => {
        if (!error.response) {
            Toast.show({
                type: "error",
                text1: "Connection problem",
                text2: "Unable to reach the server. Check your connection.",
                visibilityTime: 4000,
            });
        } else {
            const status = error.response.status;

            const message =
                error.response.data?.message ||
                "Something went wrong. Please try again.";

            if (status === 401) {
                    const isAuthRequest = [
                        "/api/login",
                        "/api/register",
                        "/api/verify-login-otp",
                        "/api/resend-login-otp",
                    ].some((url) => error.config?.url?.includes(url));

                    if (!isAuthRequest) {
                        Toast.show({
                            type: "error",
                            text1: "Session expired",
                            text2: "Please log in again.",
                            visibilityTime: 4000,
                        });
                    }
                } else if (status >= 500) {
                Toast.show({
                    type: "error",
                    text1: "Server error",
                    text2: message,
                    visibilityTime: 4000,
                });
            } else {
                Toast.show({
                    type: "error",
                    text1: "Request failed",
                    text2: message,
                    visibilityTime: 4000,
                });
            }
        }

        return Promise.reject(error);
    }
);

export default api;

