import Header from "@/components/Header";
import Loading from "@/components/Loading";
import ScreenWrapper from "@/components/ScreenWrapper";
import TransactionList from "@/components/TransactionList";
import { colors, radius, spacingX, spacingY } from "@/constants/theme";
import { useAuth } from "@/contexts/authContext";
import {
  fetchMonthlyStats,
  fetchWeeklyStats,
  fetchYearlyStats,
} from "@/services/transactionService";
import { scale, verticalScale } from "@/utils/styling";
import SegmentedControl from "@react-native-segmented-control/segmented-control";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
const Statistics = () => {
  const [transactions, setTransactions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [chartLoading, setChartLoading] = useState(false);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const { user } = useAuth();

  // Fetch data when the screen comes into focus (tab is selected or returning from another screen)
  useFocusEffect(
    useCallback(() => {
      if (user?.uid) {
        // Refresh data when screen comes into focus based on the current active tab
        if (activeIndex === 0) {
          getWeeklyStats();
        } else if (activeIndex === 1) {
          getMonthlyStats();
        } else if (activeIndex === 2) {
          getYearlyStats();
        }
      }
      return () => {
        // Cleanup function if needed
      };
    }, [user?.uid, activeIndex])
  );

  const getWeeklyStats = async () => {
    try {
      setChartLoading(true);
      setTransactionsLoading(true);
      setTransactions([]); // Clear previous transactions
      const res = await fetchWeeklyStats(user?.uid!);
      if (!res.success) {
        Alert.alert("Error", res.msg);
        setChartLoading(false);
        setTransactionsLoading(false);
        return;
      }
      setChartData(res?.data?.stats);
      // Short delay to ensure loading spinner is visible even on fast connections
      setTimeout(() => {
        setTransactions(res?.data?.transactions);
        setTransactionsLoading(false);
      }, 500);
      setChartLoading(false);
    } catch (error) {
      Alert.alert("Error", "Failed to fetch weekly statistics.");
      setChartLoading(false);
      setTransactionsLoading(false);
    }
  };
  const getMonthlyStats = async () => {
    try {
      setChartLoading(true);
      setTransactionsLoading(true);
      setTransactions([]); // Clear previous transactions
      const res = await fetchMonthlyStats(user?.uid!);
      if (!res.success) {
        Alert.alert("Error", res.msg);
        setChartLoading(false);
        setTransactionsLoading(false);
        return;
      }
      setChartData(res?.data?.stats);
      // Short delay to ensure loading spinner is visible even on fast connections
      setTimeout(() => {
        setTransactions(res?.data?.transactions);
        setTransactionsLoading(false);
      }, 500);
      setChartLoading(false);
    } catch (error) {
      Alert.alert("Error", "Failed to fetch monthly statistics.");
      setChartLoading(false);
      setTransactionsLoading(false);
    }
  };
  const getYearlyStats = async () => {
    try {
      setChartLoading(true);
      setTransactionsLoading(true);
      setTransactions([]); // Clear previous transactions
      const res = await fetchYearlyStats(user?.uid!);
      if (!res.success) {
        Alert.alert("Error", res.msg);
        setChartLoading(false);
        setTransactionsLoading(false);
        return;
      }
      setChartData(res?.data?.stats);
      // Short delay to ensure loading spinner is visible even on fast connections
      setTimeout(() => {
        setTransactions(res?.data?.transactions);
        setTransactionsLoading(false);
      }, 500);
      setChartLoading(false);
    } catch (error) {
      Alert.alert("Error", "Failed to fetch yearly statistics.");
      setChartLoading(false);
      setTransactionsLoading(false);
    }
  };
  const [chartData, setChartData] = useState([]);
  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.header}>
          <Header title="Statistics" />
        </View>
        <ScrollView
          contentContainerStyle={{
            gap: spacingY._20,
            paddingTop: spacingY._5,
            paddingBottom: verticalScale(100),
          }}
          showsVerticalScrollIndicator={false}
        >
          <SegmentedControl
            values={["Weekly", "Monthly", "Yearly"]}
            selectedIndex={activeIndex}
            onChange={(event) => {
              setActiveIndex(event.nativeEvent.selectedSegmentIndex);
            }}
            tintColor={colors.neutral200}
            backgroundColor={colors.neutral800}
            appearance="dark"
            activeFontStyle={styles.segmentFontStyle}
            style={styles.segmentStyle}
            fontStyle={{ ...styles.segmentFontStyle, color: colors.white }}
          />
          <View style={styles.chartContainer}>
            {chartData.length > 0 ? (
              <BarChart
                data={chartData}
                barWidth={scale(12)}
                spacing={[1, 2].includes(activeIndex) ? scale(25) : scale(16)}
                scrollToEnd={true}
                // initialSpacing={20}
                // endSpacing={20}
                // showScrollIndicator={true}
                // rtl={true}
                roundedTop
                roundedBottom
                hideRules
                yAxisLabelPrefix="$"
                yAxisThickness={0}
                xAxisThickness={0}
                xAxisLabelTextStyle={{
                  color: colors.neutral350,
                  fontSize: verticalScale(12),
                }}
                yAxisLabelWidth={
                  [1, 2].includes(activeIndex) ? scale(38) : scale(35)
                }
                // hideYAxisText
                // maxValue={100}
                yAxisTextStyle={{
                  color: colors.neutral350,
                  fontSize: verticalScale(12),
                }}
                noOfSections={4}
                minHeight={5}
                isAnimated={true}
                animationDuration={1000}
              />
            ) : (
              <View style={styles.noChart}></View>
            )}
            {chartLoading && (
              <View style={styles.chartLoadingContainer}>
                <Loading color={colors.white} />
              </View>
            )}
          </View>

          <View>
            <TransactionList
              data={transactions}
              title="Transactions"
              emptyListMessage="No Transactions Found"
              loading={transactionsLoading}
            />
          </View>
        </ScrollView>
      </View>
    </ScreenWrapper>
  );
};

export default Statistics;

const styles = StyleSheet.create({
  chartContainer: {
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  chartLoadingContainer: {
    position: "absolute",
    borderRadius: radius._12,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  header: {},
  noChart: {
    backgroundColor: "rgba(0,0,0,0.6)",
    height: verticalScale(210),
  },
  segmentFontStyle: {
    fontWeight: "bold",
    fontSize: verticalScale(13),
    color: colors.black,
  },
  container: {
    paddingHorizontal: spacingX._20,
    paddingVertical: spacingY._5,
    gap: spacingY._10,
  },
  segmentStyle: {
    height: scale(37),
  },
});
