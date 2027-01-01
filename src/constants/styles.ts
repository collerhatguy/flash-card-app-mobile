import { StyleSheet } from 'react-native'

export const colors = {
  primary: '#007aff',
  danger: 'crimson',
  success: '#1e7e34',
  text: '#000',
  textSecondary: '#444',
  textMuted: '#666',
  border: '#ccc',
  divider: '#ddd',
  placeholder: '#888',
}

/** For a TextInput's `placeholderTextColor`, which a style cannot set. */
export const PLACEHOLDER_COLOR = colors.placeholder

export const formStyles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    // Set explicitly: some devices default to white text in dark mode.
    color: colors.text,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { flex: 1 },
  hint: { color: colors.textMuted, fontSize: 13 },
})

export const textStyles = StyleSheet.create({
  /** A form's field or submit error. */
  error: { color: colors.danger },
  /** An error under a list item. */
  errorSmall: { color: colors.danger, fontSize: 13 },
  /** An error that takes the place of a whole screen. */
  screenError: { color: colors.danger, padding: 24 },
})

export const buttonStyles = StyleSheet.create({
  /** A filled button for a screen's main action. */
  primary: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryText: { color: 'white', fontSize: 16, fontWeight: '600' },
  /** Text for a plain, borderless action such as "Edit". */
  actionText: { color: colors.primary, fontWeight: '600' },
  /** Text for an action that deletes something. */
  destructiveText: { color: colors.danger, fontWeight: '600' },
})

export const layoutStyles = StyleSheet.create({
  loading: { marginTop: 24 },
})
