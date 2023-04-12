import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert } from 'react-native';
import EncryptedStorage from 'react-native-encrypted-storage';
import ReactNativeBiometrics from 'react-native-biometrics';
import CryptoJS from 'crypto-js';

const rnBiometrics = new ReactNativeBiometrics();

interface PasswordEntry {
  id: string;
  service: string;
  username: string;
  password: string;
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwords, setPasswords] = useState<PasswordEntry[]>([]);
  const [service, setService] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    authenticateUser();
  }, []);

  const authenticateUser = async () => {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();

      if (available) {
        const { success } = await rnBiometrics.simplePrompt({
          promptMessage: 'Authenticate to access passwords',
        });

        if (success) {
          setAuthenticated(true);
          loadPasswords();
        }
      } else {
        setAuthenticated(true);
        loadPasswords();
      }
    } catch (error) {
      console.error('Authentication error:', error);
    }
  };

  const loadPasswords = async () => {
    try {
      const stored = await EncryptedStorage.getItem('passwords');
      if (stored) {
        setPasswords(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Load error:', error);
    }
  };

  const savePassword = async () => {
    if (!service || !username || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const newEntry: PasswordEntry = {
      id: Date.now().toString(),
      service,
      username,
      password: CryptoJS.AES.encrypt(password, 'secret-key').toString(),
    };

    const updated = [...passwords, newEntry];
    setPasswords(updated);

    await EncryptedStorage.setItem('passwords', JSON.stringify(updated));

    setService('');
    setUsername('');
    setPassword('');
    Alert.alert('Success', 'Password saved');
  };

  const deletePassword = async (id: string) => {
    const updated = passwords.filter(p => p.id !== id);
    setPasswords(updated);
    await EncryptedStorage.setItem('passwords', JSON.stringify(updated));
  };

  if (!authenticated) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Authenticating...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔐 Password Manager</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Service (e.g., Gmail)"
          value={service}
          onChangeText={setService}
        />
        <TextInput
          style={styles.input}
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <TouchableOpacity style={styles.button} onPress={savePassword}>
          <Text style={styles.buttonText}>Save Password</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={passwords}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View>
              <Text style={styles.itemService}>{item.service}</Text>
              <Text style={styles.itemUsername}>{item.username}</Text>
            </View>
            <TouchableOpacity onPress={() => deletePassword(item.id)}>
              <Text style={styles.deleteButton}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  form: { marginBottom: 20 },
  input: { backgroundColor: 'white', padding: 12, marginBottom: 10, borderRadius: 8 },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold' },
  item: { backgroundColor: 'white', padding: 15, marginBottom: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemService: { fontSize: 16, fontWeight: 'bold' },
  itemUsername: { fontSize: 14, color: '#666' },
  deleteButton: { color: 'red', fontWeight: 'bold' },
});
