import { Redirect } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Backdrop } from "@/components/Screen";
import { Colors, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { errorMessage } from "@/lib/api";
import { useFrameWidth } from "@/components/AppFrame";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen() {
  const width = useFrameWidth();
  const { user, profile, signIn, signUp } = useApp();

  const slideAnim = useRef(new Animated.Value(0)).current;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  if (user) return <Redirect href={profile ? "/planner" : "/onboarding"} />;

  const toggleForm = (showSignUp: boolean) => {
    setError("");
    Animated.timing(slideAnim, {
      toValue: showSignUp ? 1 : 0,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  const validate = (isSignUp: boolean) => {
    if (isSignUp && !name.trim()) return "Please enter your name.";
    if (!EMAIL_RE.test(email.trim())) return "Please enter a valid email.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    return "";
  };

  const submit = async (isSignUp: boolean) => {
    const problem = validate(isSignUp);
    if (problem) return setError(problem);
    setError("");
    setLoading(true);
    // The hosted API sleeps when idle; explain a long wait instead of just spinning.
    const slowTimer = setTimeout(() => setSlow(true), 5000);
    try {
      // On success the <Redirect> above sends the user on.
      if (isSignUp) await signUp(name.trim(), email.trim(), password);
      else await signIn(email.trim(), password);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  };

  const slideX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -width],
  });

  const renderForm = (isSignUp: boolean) => (
    <View style={[styles.formSection, { width }]}>
      <Text style={styles.brand}>NOURISH</Text>
      <View style={styles.card}>
        <Text style={styles.title}>{isSignUp ? "Sign Up" : "Sign In"}</Text>
        <Text style={styles.subtitle}>
          {isSignUp
            ? "Create an account to start planning."
            : "Welcome back. Let's eat well today."}
        </Text>

        {isSignUp && (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Kwame"
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
              autoComplete="name"
            />
          </>
        )}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={Colors.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="At least 8 characters"
          placeholderTextColor={Colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={isSignUp ? "new-password" : "current-password"}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}
        {loading && slow && (
          <Text style={styles.slow} accessibilityLiveRegion="polite">
            Waking up the server. This can take up to a minute the first time.
          </Text>
        )}

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={() => submit(isSignUp)}
          disabled={loading}
          accessibilityRole="button"
        >
          {loading ? (
            <ActivityIndicator color={Colors.onPrimary} />
          ) : (
            <Text style={styles.buttonText}>
              {isSignUp ? "Create account" : "Log in"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => toggleForm(!isSignUp)}
          style={styles.ghostButton}
          accessibilityRole="button"
        >
          <Text style={styles.ghostText}>
            {isSignUp ? "Already have an account? " : "No account yet? "}
            <Text style={styles.ghostLink}>
              {isSignUp ? "Sign In" : "Create one"}
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Backdrop />
      <Animated.View
        style={[
          styles.slidingWrapper,
          { width: width * 2, transform: [{ translateX: slideX }] },
        ]}
      >
        {renderForm(false)}
        {renderForm(true)}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, overflow: "hidden" },
  slidingWrapper: { flexDirection: "row", flex: 1 },
  formSection: { justifyContent: "center", padding: 20 },
  brand: {
    ...Type.display,
    color: Colors.accent,
    textAlign: "center",
    letterSpacing: 4,
    marginBottom: 24,
  },
  card: {
    backgroundColor: Colors.card,
    padding: 28,
    borderRadius: Radius.lg,
    ...Shadow,
  },
  title: { ...Type.heading, fontSize: 30, marginBottom: 6 },
  subtitle: { ...Type.muted, marginBottom: 20 },
  label: { ...Type.label, marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: Colors.cardRaised,
    color: Colors.text,
    minHeight: MIN_TAP,
    paddingHorizontal: 16,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 16,
  },
  error: { color: Colors.danger, marginTop: 12, fontWeight: "600" },
  slow: { color: Colors.textMuted, marginTop: 12, lineHeight: 20 },
  button: {
    backgroundColor: Colors.primary,
    minHeight: 54,
    borderRadius: Radius.pill,
    marginTop: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: Type.button,
  ghostButton: {
    marginTop: 16,
    minHeight: MIN_TAP,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: { color: Colors.textMuted, fontSize: 15 },
  ghostLink: { color: Colors.accent, fontWeight: "800" },
});
