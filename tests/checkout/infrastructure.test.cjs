const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs");
const read=file=>JSON.parse(fs.readFileSync(file,"utf8"));
const payment=read("amplify/backend/function/CapturePayment/CapturePayment-cloudformation-template.json");
const notifications=read("amplify/backend/function/OrderNotifications/OrderNotifications-cloudformation-template.json");
const schema=fs.readFileSync("amplify/backend/api/SorprendenteTour/schema.graphql","utf8");
test("guest financial records are kept in an encrypted retained table outside public GraphQL models",()=>{
 const table=payment.Resources.CheckoutTable;assert.equal(table.DeletionPolicy,"Retain");assert.equal(table.UpdateReplacePolicy,"Retain");
 assert.equal(table.Properties.SSESpecification.SSEEnabled,true);assert.equal(table.Properties.PointInTimeRecoverySpecification.PointInTimeRecoveryEnabled,true);
 assert.equal(table.Properties.StreamSpecification.StreamViewType,"NEW_AND_OLD_IMAGES");assert.ok(!schema.includes("type GuestOrder @model"));
});
test("anonymous clients can read prices but cannot change the catalog or read historical customer records",()=>{
 for(const model of ["Tour","Tour4x4","Bundle"])assert.ok(schema.includes("type "+model+" @model @auth(rules: [{ allow: public, operations: [read] }, { allow: private, provider: iam }])"));
 for(const model of ["User","Order"])assert.ok(schema.includes("type "+model+" @model @auth(rules: [{ allow: private, provider: iam }])"));
 assert.ok(schema.includes("type ContactForm @model @auth(rules: [{ allow: public, operations: [create] }"));
});
test("notification stream only accepts transitions into paid state and retains failures",()=>{
 const mapping=notifications.Resources.OrderStream.Properties;const filter=JSON.parse(mapping.FilterCriteria.Filters[0].Pattern);
 assert.deepEqual(filter.eventName,["MODIFY"]);assert.deepEqual(filter.dynamodb.NewImage.status.S,["APPROVED"]);
 assert.deepEqual(filter.dynamodb.OldImage.status.S,[{"anything-but":"APPROVED"}]);
 assert.deepEqual(mapping.FunctionResponseTypes,["ReportBatchItemFailures"]);assert.ok(mapping.DestinationConfig.OnFailure.Destination);
 assert.equal(notifications.Resources.NotificationFailureQueue.Properties.MessageRetentionPeriod,1209600);
});
test("the notification function dependencies resolve to declared checkout outputs",()=>{
 const backend=read("amplify/backend/backend-config.json");
 for(const attribute of backend.function.OrderNotifications.dependsOn[0].attributes){
  assert.ok(payment.Outputs[attribute]);assert.ok(notifications.Parameters["functionCapturePayment"+attribute]);
 }
});
test("initial settings contain no payment or WhatsApp credentials and leave WhatsApp disabled",()=>{
 const settings=JSON.parse(payment.Resources.CheckoutSettingsSecret.Properties.SecretString);
 assert.equal(settings.paypal.secret,"");assert.equal(settings.whatsapp.accessToken,"");assert.equal(settings.whatsapp.enabled,false);
 assert.equal(payment.Resources.CheckoutSettingsSecret.DeletionPolicy,"Retain");
});
