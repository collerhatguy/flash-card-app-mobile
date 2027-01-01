import { useAuth } from '@/components/providers/AuthProvider'
import { useState } from 'react'
import { Button, Text, View } from 'react-native'

export default function LoginScreen() {
  const [error, setError] = useState<string | null>(null)
  const { signInWithGoogle, signInWithCognito, continueAsGuest } = useAuth()

  const start = async (provider?: 'Google') => {
    setError(null)
    try {
      await (provider ? signInWithGoogle() : signInWithCognito())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed')
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 28, fontWeight: '600' }} testID="login-title">
        Flash Cards
      </Text>

      {/* <Button title="Sign in or create account" onPress={() => start()} />
      <Button title="Continue with Google" onPress={() => start('Google')} /> */}
      <Button
        testID="continue-as-guest-button"
        title="Continue as Guest"
        onPress={continueAsGuest}
      />

      {error ? (
        <Text style={{ color: 'crimson' }} testID="login-error">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
