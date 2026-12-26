
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
    FlatList,
    Pressable,
    Text,
    View,
} from "react-native";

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

const RecentTransactions = ({
    transactions = [],
    onViewAll,
    onFilterPress,
}) => {
    const renderTransaction = ({ item }) => {
        const isCredit =
            item.type === "credit" ||
            item.type === "received" ||
            item.direction === "incoming";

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
                            {item.date || item.created_at
                                ? formatDate(item.date || item.created_at)
                                : ""}
                        </Text>

                        {item.status ? (
                            <Text
                                className={`mt-1 text-xs ${
                                    String(item.status).toLowerCase() ===
                                    "successful"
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
                        isCredit ? "text-green-600" : "text-slate-800"
                    }`}
                >
                    {isCredit ? "+" : "-"}
                    {item.currency || "₹"}
                    {Number(item.amount || 0).toLocaleString()}
                </Text>
            </View>
        );
    };

    return (
        <View className="bg-[#F5F7FC] px-5 py-6">
            {/* Header */}
            <View className="mb-5 flex-row items-center justify-between">
                <View className="flex-row items-center">
                    <Text className="text-base font-bold text-[#173653]">
                        Recent Transactions
                    </Text>

                    <Pressable
                        onPress={onFilterPress}
                        className="ml-3 rounded-full bg-[#E7EEF6] px-3 py-1.5"
                    >
                        <Text className="text-[11px] font-semibold text-[#31516F]">
                            Last 7 Days
                        </Text>
                    </Pressable>
                </View>

                <Pressable
                    onPress={onViewAll}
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

            {/* Empty state */}
            {transactions.length === 0 ? (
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
                        Transfers and payments made in the last 7 days will
                        appear here.
                    </Text>
                </View>
            ) : (
                <View className="rounded-[22px] border border-slate-200 bg-white px-4">
                    <FlatList
                        data={transactions.slice(0, 5)}
                        keyExtractor={(item, index) =>
                            String(item.id ?? index)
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
