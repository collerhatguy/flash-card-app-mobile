import { backendDeckService } from './backendDeckService'
import { GuestCardService } from './cardService'

export const backendGuestCardService = new GuestCardService(backendDeckService)
