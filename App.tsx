// SwiftMailerApp.tsx
// Cold-email generator for job applications based on niche + role + skills.

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  Share,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Clipboard from "@react-native-clipboard/clipboard";

/* =========================
   CONFIG
   ========================= */
const OPENAI_API_KEY =
  "";

const ASYNC_MAIL_TEMPLATES_KEY = "swiftmailer:templates";

export default function SwiftMailerApp() {
  const [niche, setNiche] = useState("");
  const [role, setRole] = useState("");
  const [skills, setSkills] = useState("");
  const [priority, setPriority] = useState("");
  const [generatedEmail, setGeneratedEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(ASYNC_MAIL_TEMPLATES_KEY);
        if (raw) setTemplates(JSON.parse(raw));
      } catch (e) {}
    })();
  }, []);

  const saveTemplate = async () => {
    if (!niche || !role || !skills) {
      Alert.alert("Missing Fields", "Please fill all fields before saving a template.");
      return;
    }
    const next = [{ niche, role, skills, priority }, ...templates];
    setTemplates(next);
    await AsyncStorage.setItem(ASYNC_MAIL_TEMPLATES_KEY, JSON.stringify(next));
    Alert.alert("Saved", "Template saved.");
  };

  const loadTemplate = (t: any) => {
    setNiche(t.niche);
    setRole(t.role);
    setSkills(t.skills);
    setPriority(t.priority);
  };

  const generate = async () => {
    if (!OPENAI_API_KEY) {
      Alert.alert("API Key Missing", "Please insert your OpenAI API key inside the file.");
      return;
    }
    if (!niche || !role || !skills) {
      Alert.alert("Missing Fields", "Fill niche, role, skills.");
      return;
    }

    setLoading(true);
    setGeneratedEmail(null);

    const prompt = `Write a short, clean, high-converting cold email for a job application.
Niche: ${niche}
Role Applying For: ${role}
Skills: ${skills}
Priority / Focus: ${priority}

Email requirements:
- Strong subject line
- Very short, direct, professional
- Highlight relevant skills clearly
- Show confidence but not arrogance
- Include light CTA for replying or quick call
- No filler
Return email in this format:
Subject:
Body:`;

    try {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "You are SwiftMailer — an elite cold email generator." },
            { role: "user", content: prompt },
          ],
          max_tokens: 1000,
          temperature: 0.55,
        }),
      });
      const data = await resp.json();
      setGeneratedEmail(data?.choices?.[0]?.message?.content ?? "Failed to generate.");
    } catch (e) {
      setGeneratedEmail("Error generating email.");
    }

    setLoading(false);
  };

  const copyText = () => {
    if (!generatedEmail) return;
    Clipboard.setString(generatedEmail);
    Alert.alert("Copied", "Email copied to clipboard.");
  };

  const shareEmail = async () => {
    if (!generatedEmail) return;
    try {
      await Share.share({ message: generatedEmail });
    } catch (e) {}
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 14 }}>
        <Text style={styles.title}>Swift Mailer</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cold Email Generator</Text>

          <TextInput
            style={styles.input}
            placeholder="Niche (e.g. SaaS, Real Estate, Marketing)"
            value={niche}
            onChangeText={setNiche}
          />

          <TextInput
            style={styles.input}
            placeholder="Role you're applying for"
            value={role}
            onChangeText={setRole}
          />

          <TextInput
            style={styles.bodyInput}
            placeholder="Your skills (comma-separated)"
            value={skills}
            onChangeText={setSkills}
            multiline
          />

          <TextInput
            style={styles.input}
            placeholder="Priority (optional) — e.g. experience, speed, conversions"
            value={priority}
            onChangeText={setPriority}
          />

          <TouchableOpacity style={styles.button} onPress={generate}>
            <Text style={styles.buttonText}>{loading ? "Generating..." : "Generate Email"}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.smallButton} onPress={saveTemplate}>
            <Text style={styles.smallButtonText}>Save Template</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Generated Email</Text>
          {generatedEmail ? (
            <Text style={styles.generated}>{generatedEmail}</Text>
          ) : (
            <Text style={{ color: "#666", marginTop: 8 }}>No email yet.</Text>
          )}

          {generatedEmail && (
            <View style={{ flexDirection: "row", marginTop: 10 }}>
              <TouchableOpacity style={styles.smallButton} onPress={copyText}>
                <Text style={styles.smallButtonText}>Copy</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.smallButton} onPress={shareEmail}>
                <Text style={styles.smallButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Saved Templates</Text>
          {templates.map((t, i) => (
            <View key={i} style={styles.templateBox}>
              <Text style={styles.templateTitle}>{t.niche} — {t.role}</Text>
              <Text style={styles.templateBody}>{t.skills}</Text>

              <TouchableOpacity style={styles.smallButton} onPress={() => loadTemplate(t)}>
                <Text style={styles.smallButtonText}>Load</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* =========================
   STYLES
   ========================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#e8f2ff" },
  title: { fontSize: 26, fontWeight: "700", color: "#003f7f", textAlign: "center", marginBottom: 12 },
  card: { backgroundColor: "#fff", padding: 14, borderRadius: 12, marginBottom: 14, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: "700", color: "#003f7f" },

  input: {
    borderWidth: 1,
    borderColor: "#aac7ff",
    backgroundColor: "#f4f8ff",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  bodyInput: {
    borderWidth: 1,
    borderColor: "#aac7ff",
    backgroundColor: "#f4f8ff",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    minHeight: 80,
    textAlignVertical: "top",
  },

  button: {
    backgroundColor: "#0057cc",
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700" },

  smallButton: {
    backgroundColor: "#0057cc",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 10,
    marginRight: 8,
  },
  smallButtonText: { color: "#fff", fontWeight: "600" },

  generated: { color: "#000", marginTop: 10, lineHeight: 20 },

  templateBox: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#d2e1ff",
    paddingTop: 10,
  },
  templateTitle: { fontWeight: "700", color: "#003f7f" },
  templateBody: { color: "#000", marginTop: 4 },
});