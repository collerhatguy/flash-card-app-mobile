import { render, screen } from '@testing-library/react-native'

import { CardListItem } from './CardListItem'

describe('CardListItem', () => {
  it('shows the front and back of the card', async () => {
    await render(
      <CardListItem card={{ id: 'c1', front: 'hablar', back: 'to speak' }} />,
    )

    expect(screen.getByText('hablar')).toBeOnTheScreen()
    expect(screen.getByText('to speak')).toBeOnTheScreen()
  })
})
