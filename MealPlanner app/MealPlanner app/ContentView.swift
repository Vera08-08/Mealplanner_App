import SwiftUI
import { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const goals = ["Lose weight", "Build muscle", "Stay healthy"];
const diets = ["No preference", "Vegetarian", "Vegan", "Low carb"];

export default function OnboardingScreen({ navigation }: any) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("");
  const [selectedDiet, setSelectedDiet] = useState("");

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Welcome!</Text>
      <Text style={styles.subtitle}>
        {"Let's set up your personal meal plan"}
      </Text>

      <Text style={styles.label}>Your Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Kwame"
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Your Age</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 25"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
      />

      <Text style={styles.label}>Your Weight (kg)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 72"
        keyboardType="numeric"
        value={weight}
        onChangeText={setWeight}
      />

      <Text style={styles.label}>Your Goal</Text>
      <View style={styles.pillRow}>
        {goals.map((goal) => (
          <TouchableOpacity
            key={goal}
            style={[styles.pill, selectedGoal === goal && styles.pillActive]}
            onPress={() => setSelectedGoal(goal)}
          >
            <Text
              style={[
                styles.pillText,
                selectedGoal === goal && styles.pillTextActive,
              ]}
            >
              {goal}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Dietary Preference</Text>
      <View style={styles.pillRow}>
        {diets.map((diet) => (
          <TouchableOpacity
            key={diet}
            style={[styles.pill, selectedDiet === diet && styles.pillActive]}
            onPress={() => setSelectedDiet(diet)}
          >
            <Text
              style={[
                styles.pillText,
                selectedDiet === diet && styles.pillTextActive,
              ]}
            >
              {diet}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() =>
          navigation.navigate("Home", {
            name,
            age,
            weight,
            goal: selectedGoal,
            diet: selectedDiet,
          })
        }
      >
        <Text style={styles.buttonText}>Create my plan</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 60,
    backgroundColor: "#fff",
    flexGrow: 1,
  },
  title: { fontSize: 28, fontWeight: "700", color: "#1a1a1a", marginBottom: 6 },
  subtitle: { fontSize: 15, color: "#666", marginBottom: 32 },
  label: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    marginBottom: 20,
    color: "#1a1a1a",
  },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#f9f9f9",
  },
  pillActive: { backgroundColor: "#1D9E75", borderColor: "#1D9E75" },
  pillText: { fontSize: 13, color: "#555" },
  pillTextActive: { color: "#fff", fontWeight: "600" },
  button: {
    backgroundColor: "#1D9E75",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});

