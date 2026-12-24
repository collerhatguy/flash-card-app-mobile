import { fireEvent, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'

import { Dialog, type DialogAction } from './Dialog'

function actions(): DialogAction[] {
  return [
    { label: 'Cancel', style: 'cancel', onPress: jest.fn(), testID: 'cancel' },
    {
      label: 'Delete',
      style: 'destructive',
      onPress: jest.fn(),
      testID: 'confirm',
    },
  ]
}

describe('Dialog', () => {
  it('shows nothing while hidden', async () => {
    await render(
      <Dialog
        visible={false}
        title="Delete deck?"
        actions={actions()}
        onRequestClose={jest.fn()}
        testID="dialog"
      />,
    )

    expect(screen.queryByTestId('dialog')).not.toBeOnTheScreen()
    expect(screen.queryByText('Delete deck?')).not.toBeOnTheScreen()
  })

  it('shows the title, message, extra content and actions', async () => {
    await render(
      <Dialog
        visible
        title="Delete deck?"
        message="This can't be undone."
        actions={actions()}
        onRequestClose={jest.fn()}
        testID="dialog"
      >
        <Text>Extra</Text>
      </Dialog>,
    )

    expect(screen.getByRole('header')).toHaveTextContent('Delete deck?')
    expect(screen.getByText("This can't be undone.")).toBeOnTheScreen()
    expect(screen.getByText('Extra')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeOnTheScreen()
  })

  it('leaves out the message when there is none', async () => {
    await render(
      <Dialog
        visible
        title="Delete deck?"
        actions={actions()}
        onRequestClose={jest.fn()}
        testID="dialog"
      />,
    )

    // Just the title and the two action labels.
    expect(screen.getAllByText(/./)).toHaveLength(3)
  })

  it("calls an action's onPress when it is pressed", async () => {
    const [cancel, confirm] = actions()
    await render(
      <Dialog
        visible
        title="Delete deck?"
        actions={[cancel, confirm]}
        onRequestClose={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByTestId('confirm'))

    expect(confirm.onPress).toHaveBeenCalledTimes(1)
    expect(cancel.onPress).not.toHaveBeenCalled()
  })

  it('asks to close when the backdrop is pressed', async () => {
    const onRequestClose = jest.fn()
    await render(
      <Dialog
        visible
        title="Delete deck?"
        actions={actions()}
        onRequestClose={onRequestClose}
        testID="dialog"
      />,
    )

    // Hidden from screen readers, which reach Cancel instead.
    await fireEvent.press(
      screen.getByTestId('dialog-backdrop', { includeHiddenElements: true }),
    )

    expect(onRequestClose).toHaveBeenCalledTimes(1)
  })

  it('asks to close on the Android back button', async () => {
    const onRequestClose = jest.fn()
    await render(
      <Dialog
        visible
        title="Delete deck?"
        actions={actions()}
        onRequestClose={onRequestClose}
        testID="dialog"
      />,
    )

    // The Modal turns the back button into onRequestClose.
    await fireEvent(screen.getByTestId('dialog-modal'), 'requestClose')

    expect(onRequestClose).toHaveBeenCalledTimes(1)
  })
})
