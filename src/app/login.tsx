import { signInWithRedirect } from 'aws-amplify/auth'
import { useState } from 'react'
import { Button, Text, View } from 'react-native'

export default function LoginScreen() {
  const [error, setError] = useState<string | null>(null)

  const start = async (provider?: 'Google') => {
    setError(null)
    try {
      await signInWithRedirect(provider ? { provider } : undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed')
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 28, fontWeight: '600' }}>Flash Cards</Text>

      <Button title="Sign in or create account" onPress={() => start()} />
      <Button title="Continue with Google" onPress={() => start('Google')} />

      {error ? <Text style={{ color: 'crimson' }}>{error}</Text> : null}
    </View>
  )
}
