export const prepareGuestOrder = /* GraphQL */ `
  mutation PrepareGuestOrder($input: GuestCheckoutInput!) {
    prepareGuestOrder(input: $input) {
      orderId paymentId checkoutToken paypalClientId totalCents currency cartJson email phone priceChanged
    }
  }
`;
export const completeGuestOrder = /* GraphQL */ `
  mutation CompleteGuestOrder($input: GuestOrderAccessInput!) {
    completeGuestOrder(input: $input) {
      id status totalCents currency email phone cartJson paymentId createdAt paidAt notificationStatus
    }
  }
`;
export const guestOrderStatus = /* GraphQL */ `
  query GuestOrderStatus($input: GuestOrderAccessInput!) {
    guestOrderStatus(input: $input) {
      id status totalCents currency email phone cartJson paymentId createdAt paidAt notificationStatus
    }
  }
`;
