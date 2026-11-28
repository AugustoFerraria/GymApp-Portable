import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

export default function ProgressTable({ data, header, contentContainerStyle, isDark, labelColor }) {
  const cellStyle = [styles.tableCell, { color: labelColor }];
  return (
    <FlatList
      data={data}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
      keyExtractor={entry => entry.entryId}
      ListHeaderComponent={
        <>
          {header}
          <View style={[styles.tableRowHeader, { backgroundColor: isDark ? "#000" : "#f0f0f0" }]}>
            {["Fecha", "Peso", "Reps", "Fallo"].map(label => (
              <Text key={label} style={cellStyle}>{label}</Text>
            ))}
          </View>
        </>
      }
      renderItem={({ item }) => (
        <View style={[styles.tableRow, { backgroundColor: isDark ? "#363636" : "#fff" }]}>
          <Text style={cellStyle}>{new Date(item.date).toLocaleDateString()}</Text>
          <Text style={cellStyle}>{item.weight}</Text>
          <Text style={cellStyle}>{item.reps}</Text>
          <Text style={cellStyle}>{item.failure ? "Sí" : "No"}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  tableRowHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    marginTop: 24,
    borderTopWidth: 1,
    borderColor: "#CCC",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: "#000000ff",
  },
  tableCell: { flex: 1, textAlign: "center" },
});
