import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { API } from "aws-amplify";
import CartContextProvider, { useCartContext } from "../../context/CartContext";
import Shop from "./Shop";

jest.mock("aws-amplify", () => ({ API:{graphql:jest.fn()} }));
jest.mock("@paypal/react-paypal-js", () => ({
  PayPalScriptProvider: ({children}) => <div data-testid="paypal-provider">{children}</div>,
  usePayPalScriptReducer: () => [{isPending:false,isRejected:false}],
  PayPalButtons: ({createOrder,onApprove,onCancel,onError}) => <div><button type="button" onClick={async()=>{await createOrder();await onApprove({orderID:"PAYPAL-1"});}}>Aprobar pago de prueba</button><button type="button" onClick={onCancel}>Cancelar pago de prueba</button><button type="button" onClick={onError}>Error de pago de prueba</button></div>,
}));
const item={cartItemId:"cart-1",productId:"tour-1",kind:"TOUR",departure:"ciudad-valles",quantity:2,meal:false,name:"Acamayas",price:3200,numPeople:2,breakfast:"no"};
const cartJson=JSON.stringify([{productId:"tour-1",kind:"TOUR",departure:"ciudad-valles",quantity:2,meal:false,name:"Acamayas",unitAmountCents:160000,lineTotalCents:320000}]);
const prepared={orderId:"order-1",paymentId:"PAYPAL-1",checkoutToken:"a".repeat(43),paypalClientId:"public-test-id",totalCents:320000,currency:"MXN",cartJson,email:"client@example.com",phone:"+524441890212",priceChanged:false};
const paid={id:"order-1",status:"APPROVED",totalCents:320000,currency:"MXN",cartJson,email:"client@example.com",phone:"+524441890212",paymentId:"PAYPAL-1",createdAt:"2026-12-03T18:00:00Z",paidAt:"2026-12-03T18:01:00Z",notificationStatus:"PENDING"};
function State(){const {cart}=useCartContext();return <div data-testid="cart-state">{JSON.stringify(cart)}</div>;}
function mount(){return render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}} initialEntries={["/checkout"]}><CartContextProvider><Shop /><State /></CartContextProvider></MemoryRouter>);}
beforeEach(()=>{
  window.sessionStorage.clear();API.graphql.mockReset();
  window.sessionStorage.setItem("sorprendente-cart-v2",JSON.stringify([item]));
  API.graphql.mockImplementation(({query})=>{
    if(query.includes("PrepareGuestOrder"))return Promise.resolve({data:{prepareGuestOrder:{...prepared}}});
    if(query.includes("CompleteGuestOrder"))return Promise.resolve({data:{completeGuestOrder:{...paid}}});
    return Promise.resolve({data:{guestOrderStatus:{...paid,status:"PENDING"}}});
  });
});
async function fillContact(phone="444 189 0212"){
  fireEvent.change(await screen.findByLabelText("Correo electrónico"),{target:{value:"client@example.com"}});
  fireEvent.change(screen.getByLabelText("Número de celular"),{target:{value:phone}});
  fireEvent.click(screen.getByRole("checkbox",{name:/Revisé mi selección/}));
}
async function prepare(){await fillContact();fireEvent.click(screen.getByRole("button",{name:"Continuar al pago"}));return screen.findByRole("button",{name:"Aprobar pago de prueba"});}

test("guest checkout asks for email and phone and never presents an account requirement",async()=>{
  mount();expect(await screen.findByLabelText("Correo electrónico")).toBeRequired();expect(screen.getByLabelText("Número de celular")).toBeRequired();
  expect(screen.queryByText(/Inicia sesi[oó]n/i)).not.toBeInTheDocument();expect(screen.queryByLabelText(/Contraseña/i)).not.toBeInTheDocument();
  expect(screen.queryByTestId("paypal-provider")).not.toBeInTheDocument();
});
test("invalid contact is caught before requesting a payment",async()=>{
  mount();await fillContact("123");fireEvent.click(screen.getByRole("button",{name:"Continuar al pago"}));
  expect(await screen.findByRole("alert")).toHaveTextContent("Revisa el celular");expect(API.graphql).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Correo electrónico")).toHaveValue("client@example.com");
});
test("preparation sends product identifiers and normalized contact with API key auth",async()=>{
  mount();await prepare();const call=API.graphql.mock.calls[0][0];
  expect(call.authMode).toBe("API_KEY");
  expect(call.variables.input.contact).toEqual({email:"client@example.com",phone:"+524441890212",name:""});
  expect(call.variables.input.items).toEqual([{kind:"TOUR",productId:"tour-1",departure:"ciudad-valles",quantity:2,meal:false,vehicle:null}]);
  expect(call.variables.input.items[0]).not.toHaveProperty("price");
  expect(call.variables.input.expectedTotalCents).toBe(320000);
});
test("an approved server receipt clears purchased items and offers the company WhatsApp summary",async()=>{
  mount();fireEvent.click(await prepare());
  expect(await screen.findByRole("heading",{name:"Pago recibido, pedido registrado"})).toBeInTheDocument();
  expect(JSON.parse(screen.getByTestId("cart-state").textContent)).toEqual([]);
  const link=screen.getByRole("link",{name:"Compartir pedido por WhatsApp con la empresa"});
  const url=new URL(link.href);expect(url.pathname).toBe("/524441890212");expect(url.searchParams.get("text")).toContain("order-1");expect(url.searchParams.get("text")).toContain("client@example.com");
  const completeCall=API.graphql.mock.calls.find(([call])=>call.query.includes("CompleteGuestOrder"))[0];
  expect(completeCall.variables.input).toEqual({orderId:"order-1",checkoutToken:"a".repeat(43)});
  expect(JSON.parse(window.sessionStorage.getItem("sorprendente-guest-checkout-v1"))).not.toHaveProperty("checkoutToken");
});
test("confirmation errors retain the cart and recover through checking the same payment",async()=>{
  let confirmation=0;API.graphql.mockImplementation(({query})=>{
    if(query.includes("PrepareGuestOrder"))return Promise.resolve({data:{prepareGuestOrder:prepared}});
    if(confirmation++===0)return Promise.reject({errors:[{message:"CONFIRMATION_PENDING: pending"}]});
    return Promise.resolve({data:{completeGuestOrder:paid}});
  });
  mount();fireEvent.click(await prepare());
  expect(await screen.findByRole("alert")).toHaveTextContent("No vuelvas a pagar");
  expect(screen.queryByRole("heading",{name:"Pago recibido, pedido registrado"})).not.toBeInTheDocument();
  expect(JSON.parse(screen.getByTestId("cart-state").textContent)).toHaveLength(1);
  expect(screen.queryByRole("button",{name:"Editar datos o pedido"})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Comprobar pago"}));
  expect(await screen.findByRole("heading",{name:"Pago recibido, pedido registrado"})).toBeInTheDocument();
  expect(API.graphql.mock.calls.filter(([call])=>call.query.includes("PrepareGuestOrder"))).toHaveLength(1);
});
test("PayPal cancellation preserves contact, cart and the option to edit",async()=>{
  mount();await prepare();fireEvent.click(screen.getByRole("button",{name:"Cancelar pago de prueba"}));
  expect(await screen.findByRole("status")).toHaveTextContent("El pago se canceló");
  expect(JSON.parse(screen.getByTestId("cart-state").textContent)).toHaveLength(1);
  fireEvent.click(screen.getByRole("button",{name:"Editar datos o pedido"}));
  expect(screen.getByLabelText("Correo electrónico")).toHaveValue("client@example.com");
  expect(screen.queryByRole("heading",{name:"Pago recibido, pedido registrado"})).not.toBeInTheDocument();
});
test("changed server prices require explicit review before showing payment options",async()=>{
  API.graphql.mockResolvedValue({data:{prepareGuestOrder:{...prepared,priceChanged:true,totalCents:350000}}});
  mount();await fillContact();fireEvent.click(screen.getByRole("button",{name:"Continuar al pago"}));
  const review=await screen.findByRole("checkbox",{name:/Confirmo el total de/});
  expect(screen.queryByTestId("paypal-provider")).not.toBeInTheDocument();fireEvent.click(review);
  expect(await screen.findByRole("button",{name:"Aprobar pago de prueba"})).toBeInTheDocument();
});
test("refresh recovers an already-paid order without creating or capturing a new payment",async()=>{
  window.sessionStorage.setItem("sorprendente-guest-checkout-v1",JSON.stringify({...prepared,cartItemIds:["cart-1"],approvalSeen:true}));
  API.graphql.mockResolvedValue({data:{guestOrderStatus:paid}});
  mount();expect(await screen.findByRole("heading",{name:"Pago recibido, pedido registrado"})).toBeInTheDocument();
  expect(API.graphql).toHaveBeenCalledTimes(1);expect(API.graphql.mock.calls[0][0].query).toContain("GuestOrderStatus");
  await waitFor(()=>expect(JSON.parse(screen.getByTestId("cart-state").textContent)).toEqual([]));
});
