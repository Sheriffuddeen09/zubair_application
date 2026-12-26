import React, { useState } from "react";

import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  Search,
  ArrowDown,
  ArrowUp,
  BookText,
} from "lucide-react-native";

export default function AccountStatement() {

  const [activeFilter, setActiveFilter] = useState("All");
  const [searchText, setSearchText] = useState("");

  // No transactions available yet
  const transactions = [];

  const filters = [
    {
      name: "All",
      count: 0,
    },
    {
      name: "Debits",
      count: null,
    },
    {
      name: "Credits",
      count: null,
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

        {/* ================================= */}
        {/* PAGE HEADING */}
        {/* ================================= */}

        <View style={styles.header}>
          <Text style={styles.heading}>
            Account Statement & Passbook
          </Text>
        </View>

        {/* ================================= */}
        {/* SEARCH TRANSACTIONS */}
        {/* ================================= */}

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

        {/* ================================= */}
        {/* FILTER BUTTONS */}
        {/* ================================= */}

        <View style={styles.filterContainer}>

          {filters.map((filter) => {

            const isActive =
              activeFilter === filter.name;

            return (
              <TouchableOpacity
                key={filter.name}
                activeOpacity={0.8}
                style={[
                  styles.filterButton,
                  isActive && styles.activeFilter,
                ]}
                onPress={() =>
                  setActiveFilter(filter.name)
                }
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
                  {filter.name}
                  {filter.count !== null
                    ? ` (${filter.count})`
                    : ""}
                </Text>

              </TouchableOpacity>
            );
          })}

        </View>

        {/* ================================= */}
        {/* TRANSACTION EMPTY STATE */}
        {/* ================================= */}

        <View style={styles.emptyCard}>

          {/* BANK STATEMENT ICON */}

          <View style={styles.emptyIconContainer}>

            <BookText
              size={39}
              color="#91A0B3"
              strokeWidth={2.5}
            />

          </View>

          {/* EMPTY STATE TITLE */}

          <Text style={styles.emptyTitle}>
            No transactions in the last 7 days
          </Text>

          {/* EMPTY STATE DESCRIPTION */}

          <Text style={styles.emptyDescription}>
            Your transfers and payments from the last 7 days
            will appear here.
          </Text>

        </View>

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

  // HEADING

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

  // SEARCH BOX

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

  // FILTER BUTTONS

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

  // EMPTY STATE CARD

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

});
