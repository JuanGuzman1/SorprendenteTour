import { API as amplifyAPI } from "aws-amplify";
import { getTour, getBundle, getTour4x4 } from "../graphql/queries";
import { isPreview } from "./previewMode";
export { graphqlOperation } from "aws-amplify";

const catalogQueries = new Set([getTour, getBundle, getTour4x4]);
export const API = isPreview ? {
  async graphql(options) {
    if (!catalogQueries.has(options.query)) throw new Error("Operación no disponible.");
    return amplifyAPI.graphql({ ...options, authMode: "API_KEY" });
  }
} : amplifyAPI;

export const checkoutAPI = {
  async graphql(options) {
    const endpoint = process.env.REACT_APP_CHECKOUT_GRAPHQL_URL;
    const apiKey = process.env.REACT_APP_CHECKOUT_API_KEY;
    if (isPreview || (!endpoint && !apiKey)) return API.graphql(options);
    if (!endpoint || !apiKey) throw new Error("Configuración de checkout incompleta.");
    const { query, variables } = options;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ query, variables }),
    });
    return response.json();
  },
};
