import { API as amplifyAPI } from "aws-amplify";
export { graphqlOperation } from "aws-amplify";

// Preview data stays in this browser tab. The production client is unchanged.
export const API = process.env.REACT_APP_PREVIEW === "true" ? {
  async graphql(options) {
    return require("../preview/api").previewGraphql(options);
  }
} : amplifyAPI;
