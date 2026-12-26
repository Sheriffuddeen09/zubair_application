
import React from "react";
import { Stack } from "expo-router";
import { ProcessingProvider } from "../context/ProcessingContext";
import "../global.css";

export default function RootLayout() {
    return (
        <ProcessingProvider>
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: "fade",
                }}
            >
                <Stack.Screen name="index" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="forgot-password" />
                <Stack.Screen name="reset-password" />
            </Stack>
        </ProcessingProvider>
    );
}
