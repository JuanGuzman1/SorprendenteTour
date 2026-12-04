const fields = `id documentJson createdAt expiresAt emailStatus pdfBase64`;
export const createGuestQuote = `mutation CreateGuestQuote($input: GuestQuoteInput!) { createGuestQuote(input: $input) { ${fields} } }`;
export const createAdminQuote = `mutation CreateAdminQuote($input: AdminQuoteInput!, $adminToken: String!) { createAdminQuote(input: $input, adminToken: $adminToken) { ${fields} } }`;
export const retryQuoteEmail = `mutation RetryQuoteEmail($input: QuoteAccessInput!) { retryQuoteEmail(input: $input) { ${fields} } }`;
export const retryAdminQuoteEmail = `mutation RetryAdminQuoteEmail($id: ID!, $adminToken: String!) { retryAdminQuoteEmail(id: $id, adminToken: $adminToken) { ${fields} } }`;
export const listAdminQuotes = `query ListAdminQuotes($adminToken: String!, $nextToken: String) { listAdminQuotes(adminToken: $adminToken, nextToken: $nextToken) { items { id documentJson createdAt expiresAt emailStatus } nextToken } }`;
export const getAdminQuote = `query GetAdminQuote($id: ID!, $adminToken: String!) { getAdminQuote(id: $id, adminToken: $adminToken) { ${fields} } }`;
