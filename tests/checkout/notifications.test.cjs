const test=require("node:test"),assert=require("node:assert/strict");
const {createNotificationHandler,buildEmail,buildWhatsApp}=require("../../amplify/backend/function/OrderNotifications/src/notifications");
function fixture(enabled=false) {
 const order={id:"order-1",status:"APPROVED",email:"client@example.com",phone:"+524441890212",name:"<Ana>",paymentId:"PAYPAL-1",totalCents:320000,cartJson:JSON.stringify([{name:"Acamayas <Meco>",departure:"ciudad-valles",quantity:2,kind:"TOUR",lineTotalCents:320000}]),customerEmailStatus:"PENDING",companyEmailStatus:"PENDING",companyWhatsAppStatus:"PENDING"};
 const settings={email:{sender:"verified@example.com",company:"business@example.com"},whatsapp:{enabled,recipient:"524441890212",phoneNumberId:"123456",accessToken:"test-token",apiVersion:"v27.0",templateName:"pedido_recibido",language:"es_MX"}};
 const emails=[],messages=[],logs=[];
 const store={
  async get(){return {...order};},
  async claim(id,channel){if(order[channel+"Status"]==="SENT")return null;order[channel+"Status"]="SENDING";return channel+"-claim";},
  async markSent(id,channel,claim,messageId){order[channel+"Status"]="SENT";order[channel+"MessageId"]=messageId;},
  async release(id,channel){order[channel+"Status"]="PENDING";},
  async markDisabled(id,channel){order[channel+"Status"]="DISABLED";},
 };
 const event={Records:[{eventName:"MODIFY",dynamodb:{SequenceNumber:"42",OldImage:{status:{S:"PENDING"}},NewImage:{id:{S:order.id},status:{S:"APPROVED"}}}}]};
 const deps={store,getSettings:async()=>settings,sendEmail:async mail=>{emails.push(mail);return{id:"mail-"+emails.length};},sendWhatsApp:async message=>{messages.push(message);return{id:"message-1"};},log:details=>logs.push(details)};
 return {order,settings,emails,messages,logs,store,event,deps,handler:()=>createNotificationHandler(deps)};
}
test("paid orders email the customer and business while WhatsApp is disabled",async()=>{
 const f=fixture();assert.deepEqual(await f.handler()(f.event),{batchItemFailures:[]});
 assert.deepEqual(f.emails.map(mail=>mail.to).sort(),["business@example.com","client@example.com"]);
 assert.equal(f.messages.length,0);assert.equal(f.order.companyWhatsAppStatus,"DISABLED");
 assert.equal(f.order.customerEmailStatus,"SENT");assert.equal(f.order.companyEmailStatus,"SENT");
});
test("replayed successful events do not resend accepted emails",async()=>{
 const f=fixture(),handler=f.handler();await handler(f.event);await handler(f.event);assert.equal(f.emails.length,2);
});
test("one channel failure retries that channel without resending successful notifications",async()=>{
 const f=fixture(true);let attempts=0;
 f.deps.sendEmail=async mail=>{if(mail.to==="client@example.com"&&attempts++===0)throw Error("SES temporarily unavailable");f.emails.push(mail);return{id:"accepted"};};
 const handler=f.handler();assert.deepEqual(await handler(f.event),{batchItemFailures:[{itemIdentifier:"42"}]});
 assert.equal(f.order.companyEmailStatus,"SENT");assert.equal(f.messages.length,1);
 assert.deepEqual(await handler(f.event),{batchItemFailures:[]});
 assert.equal(f.emails.filter(mail=>mail.to==="business@example.com").length,1);
 assert.equal(f.emails.filter(mail=>mail.to==="client@example.com").length,1);
 assert.equal(f.messages.length,1);
});
test("unpaid orders and delivery flag updates cannot trigger purchase notifications",async()=>{
 const f=fixture();f.order.status="PENDING";await f.handler()(f.event);assert.equal(f.emails.length,0);
 f.order.status="APPROVED";f.event.Records[0].dynamodb.OldImage.status.S="APPROVED";await f.handler()(f.event);assert.equal(f.emails.length,0);
});
test("email includes order details, currency and contact and escapes markup",()=>{
 const f=fixture(),mail=buildEmail(f.order,f.settings,false);
 assert.equal(mail.to,"client@example.com");assert.equal(mail.replyTo,"business@example.com");
 assert.ok(mail.text.includes("Pedido: order-1"));assert.ok(mail.text.includes("$3,200.00"));assert.ok(mail.text.includes("Ciudad Valles"));
 assert.ok(mail.html.includes("&lt;Ana&gt;"));assert.ok(mail.html.includes("&lt;Meco&gt;"));assert.ok(!mail.html.includes("<Ana>"));
});
test("WhatsApp template is addressed only to the business recipient",()=>{
 const f=fixture(true);const result=buildWhatsApp(f.order,f.settings);
 assert.equal(result.body.to,"524441890212");assert.equal(result.body.type,"template");
 assert.equal(result.body.template.components[0].parameters.length,5);
 assert.equal(result.body.template.components[0].parameters[0].text,"order-1");
 assert.equal(result.body.template.components[0].parameters[1].text,"client@example.com");
});

test("purchase messages preserve meal and vehicle selections",()=>{
 const f=fixture(true);
 f.order.cartJson=JSON.stringify([
  {name:"Acamayas",departure:"xilitla",quantity:2,kind:"TOUR",meal:true,lineTotalCents:240000},
  {name:"Trinidad",departure:"xilitla",quantity:1,kind:"TOUR4X4",vehicleLabel:"RZR 900",lineTotalCents:250000}
 ]);
 const mail=buildEmail(f.order,f.settings,true),message=buildWhatsApp(f.order,f.settings);
 for(const text of [mail.text,message.body.template.components[0].parameters[4].text]){
  assert.ok(text.includes("Alimentos incluidos"));assert.ok(text.includes("RZR 900"));assert.ok(text.includes("1 vehículo(s)"));
 }
});
test("missing WhatsApp configuration does not prevent email delivery",async()=>{
 const f=fixture(true);f.settings.whatsapp.accessToken="";
 assert.deepEqual(await f.handler()(f.event),{batchItemFailures:[{itemIdentifier:"42"}]});
 assert.equal(f.emails.length,2);assert.equal(f.messages.length,0);assert.equal(f.order.companyWhatsAppStatus,"PENDING");
});
test("a busy delivery claim is retried rather than silently discarded",async()=>{
 const f=fixture();f.store.claim=async()=>null;
 assert.deepEqual(await f.handler()(f.event),{batchItemFailures:[{itemIdentifier:"42"}]});
 assert.equal(f.emails.length,0);
});
test("manual replay uses the existing paid order and never captures a payment",async()=>{
 const f=fixture();await f.handler()({orderId:"order-1"});assert.equal(f.emails.length,2);
});
