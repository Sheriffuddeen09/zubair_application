import React, { useCallback, useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    Pressable,
    ActivityIndicator,
    StyleSheet,
} from "react-native";

import { X, RefreshCw } from "lucide-react-native";

import api from "../app/Api/axios";


const getBeneficiaryName = (item) => {
    return (
        item.name ||
        item.account_name ||
        item.beneficiary_name ||
        item.account_holder_name ||
        item.accountName ||
        "Beneficiary"
    );
};

const getInitials = (name) => {
    const parts = String(name).trim().split(/\s+/);

    if (parts.length === 1) {
        return parts[0].substring(0, 2).toUpperCase();
    }

    return (
        parts[0][0] + parts[parts.length - 1][0]
    ).toUpperCase();
};


export default function FrequentBeneficiaries({ onSelect }) {
    const [beneficiaries, setBeneficiaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    // FETCH BENEFICIARIES
    const fetchBeneficiaries = useCallback(async () => {
        try {
            setErrorMessage("");

            const response = await api.get(
                "/api/bank-transfer/beneficiaries"
            );

            const result = response.data;

            const list =
                result?.beneficiaries ||
                result?.data?.beneficiaries ||
                result?.data ||
                [];

            setBeneficiaries(
                Array.isArray(list) ? list : []
            );

        } catch (error) {
            console.log(
                "Fetch beneficiaries error:",
                error.response?.data || error.message
            );

            setErrorMessage(
                "Unable to load beneficiaries."
            );
        } finally {
            setLoading(false);
        }
    }, []);


    useEffect(() => {
        fetchBeneficiaries();
    }, [fetchBeneficiaries]);


    // DELETE BENEFICIARY
    const handleDelete = async (beneficiary) => {
        if (!beneficiary?.id || deletingId) return;

        try {
            setDeletingId(beneficiary.id);

            await api.delete(
                `/api/bank-transfer/beneficiaries/${beneficiary.id}`
            );

            setBeneficiaries((previous) =>
                previous.filter(
                    (item) => item.id !== beneficiary.id
                )
            );

        } catch (error) {
            console.log(
                "Delete beneficiary error:",
                error.response?.data || error.message
            );

            setErrorMessage(
                error.response?.data?.message ||
                "Unable to remove this beneficiary."
            );
        } finally {
            setDeletingId(null);
        }
    };


    if (loading) {
        return (
            <View style={styles.container}>
                <Text style={styles.heading}>
                    Frequent Beneficiaries
                </Text>

                <View style={styles.loadingContainer}>
                    <ActivityIndicator
                        size="small"
                        color="#003767"
                    />
                </View>
            </View>
        );
    }


    return (
        <View style={styles.container}>

            <View style={styles.headingRow}>
                <Text style={styles.heading}>
                    Frequent Beneficiaries
                </Text>

                <Pressable
                    onPress={fetchBeneficiaries}
                    hitSlop={10}
                >
                    <RefreshCw
                        size={16}
                        color="#64748B"
                    />
                </Pressable>
            </View>


            {beneficiaries.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>
                        No frequent beneficiaries yet.
                    </Text>
                </View>
            ) : (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.list}
                >
                    {beneficiaries.map((beneficiary) => {
                        const name = getBeneficiaryName(beneficiary);

                        return (
                            <View
                                key={beneficiary.id}
                                style={styles.beneficiaryItem}
                            >
                                <View style={styles.avatarWrapper}>

                                    <View style={styles.avatar}>
                                        <Text style={styles.initials}>
                                            {getInitials(name)}
                                        </Text>
                                    </View>


                                    <Pressable
                                        style={styles.deleteButton}
                                        onPress={() =>
                                            handleDelete(beneficiary)
                                        }
                                        disabled={
                                            deletingId === beneficiary.id
                                        }
                                        hitSlop={5}
                                    >
                                        {deletingId === beneficiary.id ? (
                                            <ActivityIndicator
                                                size={10}
                                                color="#FFFFFF"
                                            />
                                        ) : (
                                            <X
                                                size={12}
                                                color="#FFFFFF"
                                                strokeWidth={3}
                                            />
                                        )}
                                    </Pressable>

                                </View>

                                <Text
                                    style={styles.beneficiaryName}
                                    numberOfLines={1}
                                >
                                    {name.toLowerCase()}
                                </Text>
                            </View>
                        );
                    })}
                </ScrollView>
            )}


            {!!errorMessage && (
                <Text style={styles.errorText}>
                    {errorMessage}
                </Text>
            )}

        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        width: "100%",
        backgroundColor: "#F6F7FB",
        paddingTop: 18,
        paddingBottom: 18,
    },

    headingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 12,
        marginBottom: 20,
    },

    heading: {
        fontSize: 18,
        fontWeight: "700",
        color: "#102C4C",
        paddingVertical: 10
    },

    list: {
        paddingHorizontal: 22,
        gap: 22,
    },

    beneficiaryItem: {
        alignItems: "center",
        width: 66,
    },

    avatarWrapper: {
        position: "relative",
        width: 74,
        height: 74,
        alignItems: "center",
        justifyContent: "center",
    },

    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: "#E7EDF6",
        alignItems: "center",
        justifyContent: "center",
    },

    initials: {
        fontSize: 18,
        fontWeight: "700",
        color: "#173D64",
    },

    deleteButton: {
        position: "absolute",
        top: -2,
        right: -3,
        width: 21,
        height: 21,
        borderRadius: 11,
        backgroundColor: "#E5484D",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: "#F6F7FB",
        zIndex: 2,
    },

    beneficiaryName: {
        fontSize: 12,
        fontWeight: "500",
        color: "#475569",
        marginTop: 8,
        maxWidth: 76,
        textAlign: "center",
    },

    loadingContainer: {
        height: 100,
        alignItems: "center",
        justifyContent: "center",
    },

    emptyContainer: {
        paddingHorizontal: 22,
        paddingVertical: 15,
    },

    emptyText: {
        color: "#64748B",
        fontSize: 13,
    },

    errorText: {
        color: "#DC2626",
        fontSize: 12,
        marginHorizontal: 22,
        marginTop: 10,
    },
});