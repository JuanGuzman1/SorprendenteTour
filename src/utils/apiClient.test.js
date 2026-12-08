jest.mock("aws-amplify", () => ({
  API: { graphql: jest.fn() },
  graphqlOperation: (query, variables) => ({ query, variables }),
}));
jest.mock("./previewMode", () => ({ isPreview: true }));

import { API as amplifyAPI } from "aws-amplify";
import { getTour, getBundle, getTour4x4 } from "../graphql/queries";
import { createContactForm } from "../graphql/mutations";
import { prepareGuestOrder } from "../graphql/guestCheckout";
import { createGuestQuote } from "../graphql/quotes";
import { API, graphqlOperation } from "./apiClient";

test("the review site reads the AWS catalog without placing orders or sending inquiries", async () => {
  const result = { data: {} };
  amplifyAPI.graphql.mockResolvedValue(result);
  for (const query of [getTour, getBundle, getTour4x4]) {
    const options = graphqlOperation(query, { id: "catalog-id" });
    await expect(API.graphql(options)).resolves.toBe(result);
    expect(amplifyAPI.graphql).toHaveBeenLastCalledWith({ ...options, authMode: "API_KEY" });
  }
  amplifyAPI.graphql.mockClear();
  for (const query of [createContactForm, prepareGuestOrder, createGuestQuote]) {
    await expect(API.graphql({ query })).rejects.toThrow("Operación no disponible.");
  }
  expect(amplifyAPI.graphql).not.toHaveBeenCalled();
});
