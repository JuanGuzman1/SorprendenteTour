const fields = `id documentJson createdAt expiresAt emailStatus pdfBase64`;
export const createGuestQuote = `mutation CreateGuestQuote($input: GuestQuoteInput!) { createGuestQuote(input: $input) { ${fields} } }`;
export const retryQuoteEmail = `mutation RetryQuoteEmail($input: QuoteAccessInput!) { retryQuoteEmail(input: $input) { ${fields} } }`;
