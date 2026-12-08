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
