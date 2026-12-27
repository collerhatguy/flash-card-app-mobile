import type { ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'

import { colors } from '@/constants/styles'

export type DialogAction = {
  label: string
  onPress: () => void
  style?: 'default' | 'cancel' | 'destructive'
  testID?: string
}

type Props = {
  visible: boolean
  title: string
  message?: string
  children?: ReactNode
  actions: DialogAction[]
  onRequestClose: () => void
  testID?: string
}

export function Dialog({
  visible,
  title,
  message,
  children,
  actions,
  onRequestClose,
  testID,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRequestClose}
      statusBarTranslucent
      navigationBarTranslucent
      testID={testID && `${testID}-modal`}
    >
      <View style={styles.centered}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          testID={testID && `${testID}-backdrop`}
        />
        <View style={styles.dialog} accessibilityViewIsModal testID={testID}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {message && <Text style={styles.message}>{message}</Text>}
          {children}

          <View style={styles.actions}>
            {actions.map(action => (
              <Pressable
                key={action.label}
                style={styles.action}
                onPress={action.onPress}
                accessibilityRole="button"
                hitSlop={4}
                testID={action.testID}
              >
                <Text
                  style={[
                    styles.actionText,
                    action.style === 'cancel' && styles.cancelText,
                    action.style === 'destructive' && styles.destructiveText,
                  ]}
                >
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  dialog: {
    width: '85%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    gap: 8,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
  message: { fontSize: 15, color: colors.textSecondary },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  action: { paddingVertical: 8, paddingHorizontal: 12 },
  actionText: { fontSize: 16, fontWeight: '600', color: colors.primary },
  cancelText: { color: '#555', fontWeight: '500' },
  destructiveText: { color: colors.danger },
})
