const test = require("node:test");
const assert = require("node:assert/strict");
const { createCheckoutHandler, normalizeContact, priceItems } = require("../../amplify/backend/function/CapturePayment/src/checkout");

function fixture() {
  const records = new Map();
  const calls = { create: 0, capture: 0, get: 0 };
  let active, captured = false, now = Date.parse("2026-12-03T18:00:00Z");
  const products = {
    TOUR: { id:"tour-1",name:"Acamayas",pppXilitla:1000,pppValles:1600 },
    BUNDLE: { id:"bundle-1",name:"Paquete",p2pXilitla:2000,p3pXilitla:1800,p4pXilitla:1600,p5pXilitla:1500,p2pValles:2300 },
    TOUR4X4: { id:"vehicle-1",name:"Trinidad",quad:900,u2p:1400,rzr900:2500 },
  };
  const catalog = { async get(kind, id) { return id === products[kind]?.id ? products[kind] : null; } };
  const store = {
    async create(order) { active=order; records.set(order.id,{...order}); },
    async get(id) { return records.get(id); },
    async setPayment(id,paymentId) { records.get(id).paymentId=paymentId; },
    async markFailed(id) { records.get(id).status="CREATE_FAILED"; },
    async markPaid(id,details) { const order=records.get(id);Object.assign(order,{status:"APPROVED",...details});delete order.ttl;return order; },
  };
  const payment = () => ({id:"PAYPAL-1",status:"COMPLETED",purchase_units:[{reference_id:active.id,custom_id:active.id,payments:{captures:[{id:"CAPTURE-1",status:"COMPLETED",amount:{currency_code:"MXN",value:(active.totalCents/100).toFixed(2)}}]}}]});
  const paypal = {
    clientId:"public-client-id",
    async createOrder(order) { calls.create++;active=order;return {id:"PAYPAL-1"}; },
    async getOrder() { calls.get++;return captured ? payment() : {id:"PAYPAL-1",status:"APPROVED"}; },
    async capture() { calls.capture++;captured=true;return payment(); },
  };
  const handler = createCheckoutHandler({store,catalog,paypal,clock:()=>now,uuid:()=>"order-fixture-1",newToken:()=>"a".repeat(43)});
  const input = { contact:{email:" ANA@example.com ",phone:"444 189 0212"},acceptedTerms:true,expectedTotalCents:320000,items:[{productId:"tour-1",kind:"TOUR",departure:"ciudad-valles",quantity:2,meal:false}] };
  const event = (fieldName,input) => ({typeName:fieldName==="guestOrderStatus"?"Query":"Mutation",fieldName,arguments:{input}});
  const prepare = () => handler(event("prepareGuestOrder",input));
  const complete = session => handler(event("completeGuestOrder",{orderId:session.orderId,checkoutToken:session.checkoutToken}));
  return {records,calls,catalog,products,store,paypal,payment,handler,input,event,prepare,complete,setTime:value=>{now=value;}};
}
test("guest contact is normalized without an account", () => {
  assert.deepEqual(normalizeContact({email:" ANA@example.com ",phone:"444 189 0212"}),{email:"ana@example.com",phone:"+524441890212",name:""});
  assert.equal(normalizeContact({email:"a@example.com",phone:"+1 (415) 555-0123"}).phone,"+14155550123");
  for(const contact of [{email:"not-email",phone:"4441890212"},{email:"a@example.com",phone:"abc"},{email:"a@example.com\nBcc:x@example.com",phone:"4441890212"}])assert.throws(()=>normalizeContact(contact),/INVALID_CONTACT/);
});
test("prepare computes prices from the catalog and stores a private token hash",async()=>{
  const f=fixture();f.input.expectedTotalCents=1;
  const prepared=await f.prepare();
  assert.equal(prepared.totalCents,320000);assert.equal(prepared.priceChanged,true);assert.equal(prepared.email,"ana@example.com");
  const saved=f.records.get(prepared.orderId);assert.equal(saved.status,"PENDING");assert.equal(saved.totalCents,320000);
  assert.ok(saved.tokenHash);assert.equal(saved.checkoutToken,undefined);assert.notEqual(saved.tokenHash,prepared.checkoutToken);
});
test("tour meals and group package occupancy use the published calculation",async()=>{
  const f=fixture();
  const [tour]=await priceItems([{kind:"TOUR",productId:"tour-1",departure:"xilitla",quantity:3,meal:true}],f.catalog);
  assert.equal(tour.lineTotalCents,360000);
  const [bundle]=await priceItems([{kind:"BUNDLE",productId:"bundle-1",departure:"xilitla",quantity:6,meal:true}],f.catalog);
  assert.equal(bundle.lineTotalCents,900000);assert.equal(bundle.meal,true);
});
test("Gruta de Xilo uses published age rates and excludes the separately quoted Valles transfer", async () => {
  const f = fixture();
  f.input.items = [{ productId: "gruta-de-xilo", kind: "TOUR", departure: "ciudad-valles", quantity: 3, childQuantity: 1, meal: false }];
  f.input.expectedTotalCents = 243000;
  const prepared = await f.prepare();
  assert.equal(prepared.totalCents, 243000);
  assert.equal(prepared.priceChanged, false);
  const [item] = JSON.parse(prepared.cartJson);
  assert.deepEqual(item.rates.map(rate => [rate.quantity, rate.cents]), [[2, 90000], [1, 63000]]);
  assert.match(item.travelNote, /Ciudad Valles se cotiza aparte/);
  for (const changes of [{ quantity: 9 }, { childQuantity: 3 }, { childQuantity: -1 }, { meal: true }]) {
    await assert.rejects(priceItems([{ ...f.input.items[0], ...changes }], f.catalog), /INVALID_CART/);
  }
});
test("Travesía del Café counts free children toward capacity and requires two paying travelers", async () => {
  const f = fixture();
  const selection = { productId: "travesia-del-cafe", kind: "TOUR", departure: "ciudad-valles", quantity: 4, childQuantity: 1, meal: false };
  f.input.items = [selection];
  f.input.expectedTotalCents = 270000;
  const prepared = await f.prepare();
  assert.equal(prepared.totalCents, 270000);
  assert.equal(prepared.priceChanged, false);
  const [item] = JSON.parse(prepared.cartJson);
  assert.deepEqual(item.rates.map(rate => [rate.quantity, rate.cents]), [[3, 90000], [1, 0]]);
  assert.match(item.travelNote, /Ciudad Valles se cotiza aparte/);
  const [fullGroup] = await priceItems([{ ...selection, quantity: 12, childQuantity: 10, departure: "xilitla" }], f.catalog);
  assert.equal(fullGroup.lineTotalCents, 180000);
  assert.match(fullGroup.travelNote, /traslado redondo en RZR/);
  for (const changes of [{ quantity: 13 }, { childQuantity: 3 }, { childQuantity: -1 }, { childQuantity: 1.5 }, { meal: true }]) {
    await assert.rejects(priceItems([{ ...selection, ...changes }], f.catalog), /INVALID_CART/);
  }
});
test("the new tours use published totals and apply Valles transfers consistently", async () => {
  const catalog = { get() { throw new Error("Published rates should not query DynamoDB"); } };
  const departure = "ciudad-valles";
  const [rafting, sunrise, olla, birds] = await priceItems([
    { productId: "rafting-rio-tampaon", kind: "TOUR", departure, quantity: 5, meal: true },
    { productId: "amanecer-de-nubes", kind: "TOUR", departure, quantity: 2, meal: false },
    { productId: "olla-de-la-luz", kind: "TOUR", departure, quantity: 2, meal: false },
    { productId: "tour-sotano-de-las-golondrinas", kind: "TOUR", departure, quantity: 4, childQuantity: 1, freeChildQuantity: 1, meal: false },
  ], catalog);
  assert.equal(rafting.lineTotalCents, 975000);
  assert.equal(rafting.meal, true);
  assert.match(rafting.travelNote, /Xilitla o Ciudad Valles/);
  assert.equal(sunrise.lineTotalCents, 340000);
  assert.equal(olla.lineTotalCents, 360000);
  assert.equal(birds.lineTotalCents, 225000);
  assert.deepEqual(birds.rates.map(({ quantity, cents }) => [quantity, cents]), [[2, 90000], [1, 45000], [1, 0]]);
  [sunrise, olla, birds].forEach(item => assert.match(item.travelNote, /Ciudad Valles se cotiza aparte/));
  for (const item of [{ ...rafting, quantity: 4 }, { ...rafting, meal: false }, { ...olla, childQuantity: 1 }, { ...birds, freeChildQuantity: 3 }]) {
    await assert.rejects(priceItems([item], catalog), /INVALID_CART/);
  }
});
test("4x4 uses the selected vehicle rate per unit",async()=>{
  const f=fixture();const [item]=await priceItems([{kind:"TOUR4X4",productId:"vehicle-1",departure:"xilitla",quantity:2,meal:false,vehicle:"rzr900"}],f.catalog);
  assert.equal(item.lineTotalCents,500000);assert.equal(item.vehicleLabel,"RZR 900");
});
test("4x4 flyer rates are authoritative for all 24 route and vehicle combinations", async () => {
  const routes = [
    ["5151d310-7705-4b0f-980e-63219fd942bc", [1600, 1900, 2500, 3500, 2200, 2500]],
    ["650dcf18-f688-4b73-bc54-a7c8fb965e28", [2600, 2800, 3500, 4500, 3000, 3400]],
    ["ea41bf8e-c08b-461d-b7a2-44f4ac471927", [3800, 4500, 5500, 7000, 5000, 6000]],
    ["163f1e8a-30fe-4f64-a9ce-3a4b13c7869a", [3800, 4500, 5500, 7000, 5000, 6000]],
  ];
  const vehicles = ["u2p", "ranger570", "maverickX3", "polarisProS", "defender", "defenderFamiliar"];
  const catalog = { get() { throw new Error("Published rates should not depend on the legacy catalog"); } };
  for (const [productId, rates] of routes) {
    const items = vehicles.map(vehicle => ({ kind: "TOUR4X4", productId, departure: "xilitla", quantity: 2, meal: false, vehicle }));
    const priced = await priceItems(items, catalog);
    assert.deepEqual(priced.map(item => item.unitAmountCents), rates.map(rate => rate * 100));
    assert.deepEqual(priced.map(item => item.lineTotalCents), rates.map(rate => rate * 200));
    assert.equal(priced[4].vehicleLabel, "Defender");
    assert.equal(priced[5].vehicleLabel, "Defender familiar");
  }
});
test("invalid product, quantities and vehicle selections cannot create a payment",async()=>{
  for(const change of [{quantity:1},{quantity:13},{productId:"missing"},{kind:"BAD"},{departure:"other"},{meal:"yes"}]){
    const f=fixture();Object.assign(f.input.items[0],change);await assert.rejects(f.prepare());assert.equal(f.calls.create,0);assert.equal(f.records.size,0);
  }
  const f=fixture();await assert.rejects(priceItems([{kind:"TOUR4X4",productId:"vehicle-1",departure:"ciudad-valles",quantity:1,meal:false,vehicle:"quad"}],f.catalog),/INVALID_CART/);
});
test("new requests with the former Surrealista ID use the Nanacatli route and price", async () => {
  const oldItem = { kind: "TOUR4X4", productId: "ad72db1b-738d-4fe3-8cf0-1cab3fd5bb1a", departure: "xilitla", quantity: 2, meal: false, vehicle: "u2p" };
  const [item] = await priceItems([oldItem]);
  assert.equal(item.productId, "5151d310-7705-4b0f-980e-63219fd942bc");
  assert.equal(item.name, "Ruta Nanacatli");
  assert.equal(item.lineTotalCents, 320000);
  await assert.rejects(priceItems([{ ...oldItem, vehicle: "quad" }]), /UNAVAILABLE_PRICE/);
});
test("unavailable tariffs stop before creating an order",async()=>{
  const f=fixture();f.products.TOUR.pppValles=0;await assert.rejects(f.prepare(),/UNAVAILABLE_PRICE/);assert.equal(f.records.size,0);
});
test("terms acceptance is required before storing the order",async()=>{
  const f=fixture();f.input.acceptedTerms=false;await assert.rejects(f.prepare(),/TERMS_REQUIRED/);assert.equal(f.records.size,0);
});
test("verified capture marks the order paid and repeated confirmations do not charge again",async()=>{
  const f=fixture(),session=await f.prepare();const result=await f.complete(session);
  assert.equal(result.status,"APPROVED");assert.equal(result.email,"ana@example.com");assert.equal(result.notificationStatus,"PENDING");
  assert.equal(f.records.get(session.orderId).ttl,undefined);
  const repeated=await f.complete(session);assert.equal(repeated.id,result.id);assert.equal(f.calls.capture,1);
});
test("a caller without the checkout token cannot read or capture an order",async()=>{
  const f=fixture(),session=await f.prepare();
  await assert.rejects(f.complete({...session,checkoutToken:"b".repeat(43)}),/ORDER_NOT_FOUND/);
  await assert.rejects(f.handler(f.event("guestOrderStatus",{orderId:session.orderId,checkoutToken:"wrong"})),/ORDER_NOT_FOUND/);
  assert.equal(f.calls.capture,0);
});

test("a minimal capture response is reconciled with the full PayPal order",async()=>{
  for(const minimal of [true,false]) {
    const f=fixture(),session=await f.prepare(),capture=f.paypal.capture;
    f.paypal.capture=async(...args)=>{
      const payment=await capture(...args);
      if(minimal)return {id:payment.id,status:payment.status};
      delete payment.purchase_units[0].custom_id;
      return payment;
    };
    assert.equal((await f.complete(session)).status,"APPROVED");
    assert.equal(f.calls.capture,1);assert.equal(f.calls.get,2);
  }
});

test("missing metadata never bypasses reference validation after reconciliation",async()=>{
  const f=fixture(),session=await f.prepare();let gets=0;
  f.paypal.capture=async()=>({id:"PAYPAL-1",status:"COMPLETED"});
  f.paypal.getOrder=async()=>{
    if(!gets++)return {id:"PAYPAL-1",status:"APPROVED"};
    const payment=f.payment();payment.purchase_units[0].custom_id="another-order";return payment;
  };
  await assert.rejects(f.complete(session),/PAYMENT_MISMATCH/);
  assert.equal(f.records.get(session.orderId).status,"PENDING");
});
test("reading a pending receipt has no payment side effects",async()=>{
  const f=fixture(),session=await f.prepare();const result=await f.handler(f.event("guestOrderStatus",{orderId:session.orderId,checkoutToken:session.checkoutToken}));
  assert.equal(result.status,"PENDING");assert.equal(f.calls.capture,0);assert.equal(f.calls.get,0);
});
test("unapproved PayPal orders remain pending",async()=>{
  const f=fixture(),session=await f.prepare();f.paypal.getOrder=async()=>({status:"CREATED"});
  await assert.rejects(f.complete(session),/PAYMENT_NOT_APPROVED/);assert.equal(f.calls.capture,0);assert.equal(f.records.get(session.orderId).status,"PENDING");
});
test("capture failures do not mark an unpaid order approved",async()=>{
  const f=fixture(),session=await f.prepare();f.paypal.capture=async()=>{throw Error("provider unavailable");};
  await assert.rejects(f.complete(session),/CONFIRMATION_PENDING/);assert.equal(f.records.get(session.orderId).status,"PENDING");
});
test("a captured payment recovers after a database failure without another charge",async()=>{
  const f=fixture(),session=await f.prepare();const original=f.store.markPaid;let fail=true;
  f.store.markPaid=async(...args)=>{if(fail){fail=false;throw Error("database offline");}return original(...args);};
  await assert.rejects(f.complete(session),/CONFIRMATION_PENDING/);assert.equal(f.calls.capture,1);
  assert.equal((await f.complete(session)).status,"APPROVED");assert.equal(f.calls.capture,1);
});
test("mismatched amounts, currency and purchase references are never marked approved",async()=>{
  for(const mutate of [payment=>payment.purchase_units[0].payments.captures[0].amount.value="1.00",payment=>payment.purchase_units[0].payments.captures[0].amount.currency_code="USD",payment=>payment.purchase_units[0].custom_id="another-order"]){
    const f=fixture(),session=await f.prepare();f.paypal.capture=async()=>{const payment=f.payment();mutate(payment);return payment;};
    await assert.rejects(f.complete(session),/PAYMENT_MISMATCH/);assert.equal(f.records.get(session.orderId).status,"PENDING");
  }
});
test("pending provider settlements are not treated as completed",async()=>{
  const f=fixture(),session=await f.prepare();f.paypal.capture=async()=>{const payment=f.payment();payment.purchase_units[0].payments.captures[0].status="PENDING";return payment;};
  await assert.rejects(f.complete(session),/PAYMENT_PENDING/);assert.equal(f.records.get(session.orderId).status,"PENDING");
});
test("expired quotes stop new captures but can reconcile a previously completed payment",async()=>{
  const f=fixture(),session=await f.prepare();f.setTime(Date.parse("2026-12-03T20:00:00Z"));
  await assert.rejects(f.complete(session),/QUOTE_EXPIRED/);assert.equal(f.calls.capture,0);
  f.paypal.getOrder=async()=>f.payment();assert.equal((await f.complete(session)).status,"APPROVED");assert.equal(f.calls.capture,0);
});
test("a provider creation failure cannot produce a paid order",async()=>{
  const f=fixture();f.paypal.createOrder=async()=>{throw Error("secret must not reach clients");};
  await assert.rejects(f.prepare(),error=>error.code==="PAYMENT_UNAVAILABLE"&&!error.message.includes("secret"));
  assert.equal(f.records.get("order-fixture-1").status,"CREATE_FAILED");
});
