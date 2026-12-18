import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import PriceCard from "./components/PriceCard/PriceCard";
import PriceCard4x4 from "./components/PriceCard4x4/PriceCard4x4";
import { offroadRoutes } from "./data/offroadRates";
import CartContextProvider, { useCartContext } from "./context/CartContext";
import Navbar from "./components/navbar/Navbar";
import Contact from "./pages/Contact/contact";
import { legacyRedirects, pageMeta, privatePaths, publicPaths } from "./data/seo";
import { getExperience } from "./data/catalog";
import { trackWhatsApp, whatsappUrl } from "./utils/analytics";
import { API } from "aws-amplify";

jest.mock("aws-amplify", () => ({ API: { graphql: jest.fn() }, graphqlOperation: (query, variables) => ({ query, variables }) }));
jest.mock("react-hot-toast", () => ({ success: jest.fn(), error: jest.fn() }));
beforeEach(() => { window.sessionStorage.clear(); jest.clearAllMocks(); });
function State() { const { cart } = useCartContext(); const location = useLocation(); return <div data-testid="state">{JSON.stringify({ cart, path: location.pathname })}</div>; }
function mount(element) { return render(<MemoryRouter future={{ v7_startTransition:true, v7_relativeSplatPath:true }} initialEntries={["/tours/ciudad-valles/acamayas"]}><CartContextProvider>{element}<State /></CartContextProvider></MemoryRouter>); }

test("public routes have unique canonicals and private or unknown routes are noindex", () => {
  expect(new Set(publicPaths).size).toBe(publicPaths.length);
  expect(new Set(publicPaths.map(path => pageMeta(path).canonical)).size).toBe(publicPaths.length);
  for (const route of publicPaths) { expect(pageMeta(route).robots).toBe("index,follow"); expect(pageMeta(route).description.length).toBeGreaterThan(60); }
  expect(pageMeta("/checkout").robots).toBe("noindex,follow");
  expect(privatePaths).toEqual(["/checkout"]);
  expect(pageMeta("/admin").title).toContain("Página no encontrada");
  expect(pageMeta("/admin/cotizaciones").title).toContain("Página no encontrada");
  expect(publicPaths).not.toContain("/tours4x4/surrealista");
  expect(legacyRedirects["/tours4x4/surrealista"]).toBe("/tours4x4/nanacatli");
  expect(pageMeta("/tours/no-existe/acamayas").robots).toBe("noindex,follow");
  expect(pageMeta("/tours/ciudad-valles/acamayas").title).toContain("Cascadas del Meco y El Salto");
});
test("WhatsApp has the existing business phone and contextual tour and tracks explicit clicks", () => {
  const url = new URL(whatsappUrl(getExperience("/tours/ciudad-valles/acamayas")));
  expect(url.pathname).toBe("/524441890212");
  expect(url.searchParams.get("text")).toContain("Tour Acamayas");
  expect(url.searchParams.get("text")).toContain("Ciudad Valles");
  delete window.gtag; expect(() => trackWhatsApp("acamayas")).not.toThrow();
  window.gtag = jest.fn(); trackWhatsApp("acamayas", "ficha");
  expect(window.gtag).toHaveBeenCalledTimes(2);
  expect(window.gtag).toHaveBeenCalledWith("event","whatsapp_click",expect.objectContaining({tour_id:"acamayas"}));
  delete window.gtag;
});
test("tour quote updates quantity and meals and carries server-pricing identifiers into cart", () => {
  mount(<PriceCard tour={{ id:"tour-fixture",name:"Acamayas",price:1000 }} />);
  fireEvent.change(screen.getByLabelText("Número de personas"),{target:{value:"3"}});
  fireEvent.change(screen.getByLabelText(/Agregar comida/),{target:{value:"si"}});
  expect(screen.getByText("$3,600.00")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Agregar al carrito"}));
  const state=JSON.parse(screen.getByTestId("state").textContent);
  expect(state.path).toBe("/checkout");
  expect(state.cart).toEqual([expect.objectContaining({productId:"tour-fixture",kind:"TOUR",departure:"ciudad-valles",quantity:3,meal:true,name:"Acamayas",price:3600,breakfast:"si",numPeople:3})]);
  expect(state.cart[0].cartItemId).toBeTruthy();
  expect(JSON.parse(window.sessionStorage.getItem("sorprendente-cart-v2"))).toHaveLength(1);
});
test("hotel package food is included and occupancy selects the correct rate", () => {
  mount(<PriceCard bundle={{id:"bundle-fixture",name:"Paquete",p2price:2000,p3price:1800,p4price:1600,p5price:1500}} />);
  expect(screen.getByText("$4,000.00")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Número de personas"),{target:{value:"3"}});
  expect(screen.getByText("$5,400.00")).toBeInTheDocument();
});
test("the 4x4 picker offers the current fleet and quotes vehicles without a rate on WhatsApp", () => {
  mount(<PriceCard4x4 tour={{ id: "vehicle-fixture", name: "Trinidad", quad: 900, rzr900: 2500, u2p: 1400 }} />);
  expect(screen.getAllByRole("radio")).toHaveLength(6);
  expect(screen.queryByRole("radio", { name: /cuatrimoto|rzr 900/i })).not.toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Polaris Pro S 4 personas" })).toBeInTheDocument();
  expect(screen.getByText("$1,400.00")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Ranger 570 4 personas" }));
  fireEvent.change(screen.getByLabelText("Número de unidades"), { target: { value: "2" } });
  expect(screen.queryByRole("button",{name:"Agregar al carrito"})).not.toBeInTheDocument();
  const inquiry = new URL(screen.getByRole("link", { name: "Consultar tarifa por WhatsApp" }).href).searchParams.get("text");
  expect(inquiry).toContain("Vehículo: Ranger 570. Unidades: 2.");
});
test("the published 4x4 rate and model are carried into the cart", () => {
  mount(<PriceCard4x4 tour={offroadRoutes.miradores} />);
  fireEvent.click(screen.getByRole("radio", { name: "Defender familiar 6 adultos + 2 niños" }));
  fireEvent.change(screen.getByLabelText("Número de unidades"), { target: { value: "2" } });
  expect(screen.getByText("$6,800.00")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
  const state = JSON.parse(screen.getByTestId("state").textContent);
  expect(state.cart[0]).toMatchObject({ productId: offroadRoutes.miradores.id, vehicle: "defenderFamiliar", vehicleLabel: "Defender familiar", quantity: 2, price: 6800 });
});
test("mobile menu closes with Escape and after navigation and offers no account gate", () => {
  mount(<Navbar />);
  expect(screen.queryByRole("button",{name:"Mi cuenta"})).not.toBeInTheDocument();
  expect(screen.queryByRole("link",{name:/Iniciar sesión/})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Abrir menú"}));
  expect(screen.getByRole("button",{name:"Cerrar menú"})).toHaveAttribute("aria-expanded","true");
  fireEvent.keyDown(document,{key:"Escape"});
  expect(screen.getByRole("button",{name:"Abrir menú"})).toHaveAttribute("aria-expanded","false");
  fireEvent.click(screen.getByRole("button",{name:"Abrir menú"}));
  fireEvent.click(screen.getByRole("link",{name:"Paquetes con hotel"}));
  expect(screen.getByRole("button",{name:"Abrir menú"})).toHaveAttribute("aria-expanded","false");
});
test("failed contact submission retains the entered fields", async () => {
  API.graphql.mockRejectedValueOnce(new Error("offline")); mount(<Contact />);
  for(const [label,value]of [["Nombre","Juan"],["Correo electrónico","juan@example.com"],["Teléfono de 10 dígitos","4441890212"],["Asunto","Cotización"],["Mensaje","Quisiera consultar una fecha."]])fireEvent.change(screen.getByLabelText(label),{target:{value}});
  fireEvent.click(screen.getByRole("button",{name:"Enviar mensaje"}));
  expect(await screen.findByRole("status")).toHaveTextContent("No pudimos enviar tu mensaje");
  expect(screen.getByLabelText("Nombre")).toHaveValue("Juan");
  expect(screen.getByRole("button",{name:"Enviar mensaje"})).toBeEnabled();
});
