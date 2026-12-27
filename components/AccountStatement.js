
import React, { useState, useEffect, useMemo } from "react";

import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  Search,
  ArrowDown,
  ArrowUp,
  BookText,
  X,
} from "lucide-react-native";

import api from "../app/Api/axios";

export default function AccountStatement() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    debits: 0,
    credits: 0,
  });
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  // -----------------------------------------
  // FETCH TRANSACTION HISTORY
  // -----------------------------------------

  const fetchTransactions = async () => {
    try {
      setLoading(true);

      const response = await api.get("/api/transaction-history");

      const data = response.data;

      if (data.success) {
        setTransactions(data.transactions || []);
        setCounts(data.counts || {
          all: 0,
          debits: 0,
          credits: 0,
        });
      }
    } catch (error) {
      console.log(
        "Transaction history error:",
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // -----------------------------------------
  // FILTER + SEARCH
  // -----------------------------------------

  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    if (activeFilter === "Debits") {
      result = result.filter(
        item => item.type === "debit"
      );
    }

    if (activeFilter === "Credits") {
      result = result.filter(
        item => item.type === "credit"
      );
    }

    const search = searchText.trim().toLowerCase();

    if (search) {
      result = result.filter(item => {
        const searchableText = [
          item.title,
          item.description,
          item.category,
          item.reference,
          item.payment_mode,
          item.status,
          item.amount,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(search);
      });
    }

    return result;
  }, [transactions, activeFilter, searchText]);

  // -----------------------------------------
  // FORMAT MONEY
  // -----------------------------------------

  const formatMoney = (amount, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(Number(amount || 0));
  };

  // -----------------------------------------
  // FORMAT DATE
  // -----------------------------------------

  const formatDate = value => {
    if (!value) return "";

    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // -----------------------------------------
  // REMOVE TRANSACTION FROM HISTORY
  // -----------------------------------------

  const handleDelete = async item => {
    if (!item?.source_type || !item?.source_id || deletingId) {
      return;
    }

    try {
      setDeletingId(item.id);

      await api.delete(
        `/api/transaction-history/${item.source_type}/${item.source_id}`
      );

      setTransactions(previous =>
        previous.filter(transaction => transaction.id !== item.id)
      );

      setCounts(previous => ({
        all: Math.max(0, previous.all - 1),
        debits:
          item.type === "debit"
            ? Math.max(0, previous.debits - 1)
            : previous.debits,
        credits:
          item.type === "credit"
            ? Math.max(0, previous.credits - 1)
            : previous.credits,
      }));
    } catch (error) {
      console.log(
        "Delete history error:",
        error.response?.data || error.message
      );
    } finally {
      setDeletingId(null);
    }
  };

  // -----------------------------------------
  // FILTER BUTTONS
  // -----------------------------------------

  const filters = [
    {
      name: "All",
      count: counts.all,
    },
    {
      name: "Debits",
      count: counts.debits,
    },
    {
      name: "Credits",
      count: counts.credits,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        backgroundColor="#F5F7FB"
        barStyle="dark-content"
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* PAGE HEADING */}

        <View style={styles.header}>
          <Text style={styles.heading}>
            Account Statement & Passbook
          </Text>
        </View>

        {/* SEARCH TRANSACTIONS */}

        <View style={styles.searchContainer}>
          <Search
            size={27}
            color="#718096"
            strokeWidth={2.5}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Search transactions by merchant, UPI..."
            placeholderTextColor="#C5CEDB"
            value={searchText}
            onChangeText={setSearchText}
            multiline={true}
          />
        </View>

        {/* FILTER BUTTONS */}

        <View style={styles.filterContainer}>
          {filters.map(filter => {
            const isActive = activeFilter === filter.name;

            return (
              <TouchableOpacity
                key={filter.name}
                activeOpacity={0.8}
                style={[
                  styles.filterButton,
                  isActive && styles.activeFilter,
                ]}
                onPress={() => setActiveFilter(filter.name)}
              >
                {filter.name === "Debits" && (
                  <ArrowDown
                    size={19}
                    color="#D94B55"
                    strokeWidth={2.5}
                  />
                )}

                {filter.name === "Credits" && (
                  <ArrowUp
                    size={19}
                    color="#47945D"
                    strokeWidth={2.5}
                  />
                )}

                <Text
                  style={[
                    styles.filterText,
                    isActive && styles.activeFilterText,
                  ]}
                >
                  {filter.name} ({filter.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* TRANSACTION HISTORY */}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="large"
              color="#003767"
            />

            <Text style={styles.loadingText}>
              Loading transactions...
            </Text>
          </View>
        ) : filteredTransactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <BookText
                size={39}
                color="#91A0B3"
                strokeWidth={2.5}
              />
            </View>

            <Text style={styles.emptyTitle}>
              {searchText
                ? "No matching transactions found"
                : "No transactions found"}
            </Text>

            <Text style={styles.emptyDescription}>
              {searchText
                ? "Try searching with another transaction name or reference."
                : "Your transfers and payments will appear here."}
            </Text>
          </View>
        ) : (
          <View style={styles.transactionList}>
            {filteredTransactions.map(item => {
              const isCredit = item.type === "credit";
              const isDeleting = deletingId === item.id;

              return (
                <View
                  key={item.id}
                  style={styles.transactionCard}
                >
                  <View style={styles.transactionMain}>
                    <View
                      style={[
                        styles.transactionIcon,
                        isCredit
                          ? styles.creditIcon
                          : styles.debitIcon,
                      ]}
                    >
                      {isCredit ? (
                        <ArrowDown
                          size={22}
                          color="#47945D"
                          strokeWidth={2.5}
                        />
                      ) : (
                        <ArrowUp
                          size={22}
                          color="#D94B55"
                          strokeWidth={2.5}
                        />
                      )}
                    </View>

                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionTitle}>
                        {item.title}
                      </Text>

                      <Text style={styles.transactionDescription}>
                        {item.description}
                      </Text>

                      <Text style={styles.transactionDate}>
                        {formatDate(item.created_at)}
                      </Text>

                      <Text style={styles.transactionReference}>
                        Ref: {item.reference || "N/A"}
                      </Text>

                      <Text style={styles.transactionStatus}>
                        {String(item.status || "pending")
                          .replaceAll("_", " ")
                          .toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.transactionRight}>
                    <Text
                      style={[
                        styles.transactionAmount,
                        isCredit
                          ? styles.creditAmount
                          : styles.debitAmount,
                      ]}
                    >
                      {isCredit ? "+" : "-"}
                      {formatMoney(item.amount, item.currency)}
                    </Text>

                    <TouchableOpacity
                      activeOpacity={0.7}
                      disabled={isDeleting}
                      style={styles.deleteButton}
                      onPress={() => handleDelete(item)}
                    >
                      {isDeleting ? (
                        <ActivityIndicator
                          size="small"
                          color="#D94B55"
                        />
                      ) : (
                        <X
                          size={19}
                          color="#D94B55"
                          strokeWidth={2.5}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// =============================================
// STYLES
// =============================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  header: {
    paddingHorizontal: 23,
    paddingTop: 22,
    paddingBottom: 18,
  },

  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: "#183651",
    letterSpacing: -0.3,
  },

  searchContainer: {
    minHeight: 104,
    marginHorizontal: 23,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#667487",
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  searchInput: {
    flex: 1,
    marginLeft: 22,
    fontSize: 18,
    color: "#344256",
    fontWeight: "500",
    textAlignVertical: "center",
    padding: 0,
    minHeight: 65,
  },

  filterContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginHorizontal: 23,
    marginTop: 25,
  },

  filterButton: {
    minHeight: 46,
    paddingHorizontal: 17,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#667487",
    backgroundColor: "#F5F7FB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  activeFilter: {
    backgroundColor: "#494456",
    borderColor: "#494456",
  },

  filterText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#C5CEDB",
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  emptyCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 23,
    marginTop: 36,
    minHeight: 194,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "#E3E9F0",
    paddingHorizontal: 23,
    paddingVertical: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyIconContainer: {
    marginBottom: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    color: "#303947",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },

  emptyDescription: {
    color: "#8290A2",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 21,
    textAlign: "center",
  },

  loadingContainer: {
    marginTop: 65,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    color: "#8290A2",
    fontSize: 13,
    fontWeight: "600",
  },

  transactionList: {
    marginHorizontal: 23,
    marginTop: 25,
    marginBottom: 30,
    gap: 13,
  },

  transactionCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E3E9F0",
    borderRadius: 17,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  transactionMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  transactionIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  creditIcon: {
    backgroundColor: "#EAF6ED",
  },

  debitIcon: {
    backgroundColor: "#FCEBED",
  },

  transactionDetails: {
    flex: 1,
  },

  transactionTitle: {
    color: "#303947",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 4,
  },

  transactionDescription: {
    color: "#667487",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 5,
  },

  transactionDate: {
    color: "#8290A2",
    fontSize: 11,
    marginBottom: 4,
  },

  transactionReference: {
    color: "#91A0B3",
    fontSize: 10,
    marginBottom: 5,
  },

  transactionStatus: {
    color: "#667487",
    fontSize: 10,
    fontWeight: "800",
  },

  transactionRight: {
    alignItems: "flex-end",
    marginLeft: 8,
  },

  transactionAmount: {
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },

  creditAmount: {
    color: "#47945D",
  },

  debitAmount: {
    color: "#D94B55",
  },

  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#FCEBED",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 13,
  },
});
