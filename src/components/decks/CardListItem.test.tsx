import { render, screen } from '@testing-library/react-native'

import { CardListItem } from './CardListItem'

describe('CardListItem', () => {
  it('shows the front and back of the card', async () => {
    await render(
      <CardListItem card={{ id: 'c1', front: 'hablar', back: 'to speak' }} />,
    )

    expect(screen.getByTestId('card-front')).toHaveTextContent('hablar')
    expect(screen.getByTestId('card-back')).toHaveTextContent('to speak')
  })
})
