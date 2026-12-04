import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Auth } from "aws-amplify";
import QuoteAdmin from "./QuoteAdmin";
import { quoteRequest } from "./client";
jest.mock("aws-amplify", () => ({ Auth: { currentSession: jest.fn(), signIn: jest.fn(), signOut: jest.fn() } }));
jest.mock("./client", () => ({ quoteRequest: jest.fn(), downloadQuote: jest.fn() }));
jest.mock("./QuoteAdminEditor", () => () => <p>Editor administrativo autorizado</p>);
beforeEach(() => { jest.clearAllMocks(); quoteRequest.mockResolvedValue({ items: [], nextToken: null }); });
test("anonymous visitors see the staff login without fetching quote history", async () => {
  Auth.currentSession.mockRejectedValue(new Error("no session")); render(<QuoteAdmin />);
  expect(await screen.findByRole("heading", { name: "Acceso del personal" })).toBeInTheDocument();
  expect(quoteRequest).not.toHaveBeenCalled(); expect(screen.queryByText("Historial de cotizaciones")).not.toBeInTheDocument();
});
test("a customer account cannot enter the administration panel", async () => {
  Auth.currentSession.mockResolvedValue({ getIdToken: () => ({ payload: { "cognito:groups": ["User"] }, getJwtToken: () => "customer-token" }) });
  Auth.signIn.mockResolvedValue({}); render(<QuoteAdmin />);
  await screen.findByRole("heading", { name: "Acceso del personal" });
  fireEvent.change(screen.getByLabelText("Correo del administrador"), { target: { value: "client@example.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "password-for-test" } });
  fireEvent.click(screen.getByRole("button", { name: "Ingresar al panel" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("no pertenece al grupo administrativo"); expect(quoteRequest).not.toHaveBeenCalled();
});
test("staff in the designated Cognito group can load history and open the editor", async () => {
  Auth.currentSession.mockResolvedValue({ getIdToken: () => ({ payload: { "cognito:groups": ["QuotationAdmins"] }, getJwtToken: () => "staff-token" }) });
  render(<QuoteAdmin />); await screen.findByRole("heading", { name: "Historial de cotizaciones" });
  expect(quoteRequest).toHaveBeenCalledWith("listAdminQuotes", { adminToken: "staff-token", nextToken: null });
  fireEvent.click(screen.getByRole("button", { name: "Nueva cotización personalizada" })); expect(screen.getByText("Editor administrativo autorizado")).toBeInTheDocument();
});
