
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    Text,
    View,
} from "react-native";

// Adjust this path if RecentTransactions is in a different folder.
import api from "../../app/Api/axios";

const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const RecentTransactions = () => {
    const router = useRouter();

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    // Fetch transaction history directly from Laravel.
    const fetchTransactions = useCallback(async () => {
        try {
            setLoading(true);

            const response = await api.get("/api/transaction-history");

            const data = response.data;

            if (data?.success) {
                setTransactions(
                    Array.isArray(data.transactions)
                        ? data.transactions
                        : []
                );
            } else {
                setTransactions([]);
            }
        } catch (error) {
            console.log(
                "Recent transactions error:",
                error.response?.data || error.message
            );

            setTransactions([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    // Newest transactions first, maximum of 10.
    const recentTransactions = useMemo(() => {
        return [...transactions]
            .sort((a, b) => {
                const dateA = new Date(
                    a.created_at || a.date || 0
                ).getTime();

                const dateB = new Date(
                    b.created_at || b.date || 0
                ).getTime();

                return dateB - dateA;
            })
            .slice(0, 10);
    }, [transactions]);

    const handleViewAll = () => {
        router.push("/(tabs)/account");
    };

    const renderTransaction = ({ item }) => {
        const isCredit =
            item.type === "credit" ||
            item.type === "received" ||
            item.direction === "incoming";

        const status = String(item.status || "").toLowerCase();

        const isSuccessful = [
            "completed",
            "successful",
            "success",
        ].includes(status);

        return (
            <View className="flex-row items-center justify-between border-b border-slate-100 py-4">
                <View className="flex-row flex-1 items-center">
                    <View
                        className={`h-11 w-11 rounded-full items-center justify-center ${
                            isCredit ? "bg-green-50" : "bg-blue-50"
                        }`}
                    >
                        <MaterialCommunityIcons
                            name={
                                isCredit
                                    ? "arrow-bottom-left"
                                    : "arrow-top-right"
                            }
                            size={22}
                            color={isCredit ? "#16A34A" : "#17416B"}
                        />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text
                            className="text-sm font-bold text-slate-800"
                            numberOfLines={1}
                        >
                            {item.title ||
                                item.description ||
                                item.name ||
                                "Transaction"}
                        </Text>

                        <Text className="mt-1 text-xs text-slate-500">
                            {formatDate(
                                item.created_at || item.date
                            )}
                        </Text>

                        {item.status ? (
                            <Text
                                className={`mt-1 text-xs ${
                                    isSuccessful
                                        ? "text-green-600"
                                        : "text-slate-500"
                                }`}
                            >
                                {item.status}
                            </Text>
                        ) : null}
                    </View>
                </View>

                <Text
                    className={`ml-3 text-sm font-bold ${
                        isCredit
                            ? "text-green-600"
                            : "text-slate-800"
                    }`}
                >
                    {isCredit ? "+" : "-"}
                    {item.currency || "₹"}
                    {formatAmount(item.amount)}
                </Text>
            </View>
        );
    };

    return (
        <View className="bg-[#F5F7FC] px-5 py-6">
            {/* Header */}
            <View className="mb-5 flex-row items-center justify-between">
                <Text className="text-base font-bold text-[#173653]">
                    Recent Transactions
                </Text>

                <Pressable
                    onPress={handleViewAll}
                    className="flex-row items-center"
                    hitSlop={10}
                >
                    <Text className="mr-1 text-sm font-bold text-[#173653]">
                        View All
                    </Text>

                    <MaterialCommunityIcons
                        name="arrow-right"
                        size={19}
                        color="#173653"
                    />
                </Pressable>
            </View>

            {/* Loading */}
            {loading ? (
                <View className="min-h-[205px] items-center justify-center rounded-[24px] border border-slate-200 bg-white">
                    <ActivityIndicator
                        size="large"
                        color="#17416B"
                    />

                    <Text className="mt-3 text-sm text-slate-500">
                        Loading transactions...
                    </Text>
                </View>
            ) : recentTransactions.length === 0 ? (
                /* Empty State */
                <View className="min-h-[205px] items-center justify-center rounded-[24px] border border-slate-200 bg-white px-5 py-7">
                    <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-[#EAF0F8]">
                        <MaterialCommunityIcons
                            name="receipt-text-outline"
                            size={29}
                            color="#173F68"
                        />
                    </View>

                    <Text className="text-base font-bold text-[#173653]">
                        No Recent Transactions
                    </Text>

                    <Text className="mt-2 text-center text-sm leading-5 text-slate-500">
                        Your recent transfers and payments will appear here.
                    </Text>
                </View>
            ) : (
                /* Recent Transactions */
                <View className="rounded-[22px] border border-slate-200 bg-white px-4">
                    <FlatList
                        data={recentTransactions}
                        keyExtractor={(item, index) =>
                            String(
                                item.source_type && item.source_id
                                    ? `${item.source_type}-${item.source_id}`
                                    : item.id ?? index
                            )
                        }
                        renderItem={renderTransaction}
                        scrollEnabled={false}
                        ItemSeparatorComponent={() => null}
                    />
                </View>
            )}
        </View>
    );
};

export default RecentTransactions;
