import { previewGraphql } from "./api";
import { toursIDs, tours4X4IDs } from "../data/toursIDs";
import { prepareGuestOrder, completeGuestOrder, guestOrderStatus } from "../graphql/guestCheckout";

test("the preview purchase stays in the tab and can recover a completed demonstration", () => {
  sessionStorage.clear();
  const fetchSpy = jest.spyOn(global, "fetch").mockRejectedValue(new Error("Network forbidden"));
  const input = { contact: { email: "demo@example.com", phone: "+524441234567" }, acceptedTerms: true, expectedTotalCents: 240000, items: [{ productId: toursIDs.tourAcamayas, kind: "TOUR", departure: "ciudad-valles", quantity: 2, meal: false }] };
  const prepared = previewGraphql({ query: prepareGuestOrder, variables: { input } }).data.prepareGuestOrder;
  expect(prepared.orderId).toMatch(/^DEMO-/);
  expect(prepared.totalCents).toBe(240000);
  const access = { orderId: prepared.orderId, checkoutToken: prepared.checkoutToken };
  const receipt = previewGraphql({ query: completeGuestOrder, variables: { input: access } }).data.completeGuestOrder;
  expect(receipt.status).toBe("APPROVED");
  expect(receipt.notificationStatus).toBe("DISABLED");
  expect(previewGraphql({ query: guestOrderStatus, variables: { input: access } }).data.guestOrderStatus.id).toBe(receipt.id);
  expect(fetchSpy).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
});

test("demo contact and vehicle quotes need no production service", () => {
  expect(previewGraphql({ query: "query { getTour4x4(id: $id) { id quad } }", variables: { id: tours4X4IDs.rutaTrinidad } }).data.getTour4x4.quad).toBe(900);
  expect(previewGraphql({ query: "mutation { createContactForm(input: $input) { id } }", variables: { input: { email: "demo@example.com" } } }).data.createContactForm.id).toBe("DEMO-CONTACTO");
  expect(() => previewGraphql({ query: "mutation { deleteTour(input: $input) { id } }" })).toThrow("Operación no disponible");
});
