import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

export default function AuthScreen() {
  const [isSignUp, setIsSignUp] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const toggleForm = (showSignUp: boolean) => {
    setIsSignUp(showSignUp);
    Animated.timing(slideAnim, {
      toValue: showSignUp ? 1 : 0,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  const slideX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -width],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.slidingWrapper, { transform: [{ translateX: slideX }] }]}
      >
        <View style={styles.formSection}>
          <View style={styles.card}>
            <Text style={styles.title}>Sign In</Text>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#aaa"
              secureTextEntry
            />
            <TouchableOpacity style={styles.button}>
              <Text style={styles.buttonText}>LOGIN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => toggleForm(true)}
              style={styles.ghostButton}
            >
              <Text style={styles.ghostText}>
                Do not have an account? Create one
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formSection}>
          <View style={styles.card}>
            <Text style={styles.title}>Sign Up</Text>
            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#aaa"
              secureTextEntry
            />
            <TouchableOpacity style={styles.button}>
              <Text style={styles.buttonText}>REGISTER</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => toggleForm(false)}
              style={styles.ghostButton}
            >
              <Text style={styles.ghostText}>
                Already have an account? Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f5f7" },
  slidingWrapper: { flexDirection: "row", width: width * 2, flex: 1 },
  formSection: {
    width: width,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    backgroundColor: "white",
    padding: 35,
    borderRadius: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 25,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#f0f0f0",
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
  },
  button: {
    backgroundColor: "#FF4B2B",
    padding: 18,
    borderRadius: 30,
    marginTop: 20,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "bold" },
  ghostButton: { marginTop: 25, alignItems: "center" },
  ghostText: { color: "#666" },
});
