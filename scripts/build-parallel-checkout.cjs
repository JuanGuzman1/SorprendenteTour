const fs = require("node:fs");
const path = require("node:path");
const { buildASTSchema, parse, print, validateSchema, visit } = require("graphql");

const project = path.resolve(__dirname, "..");
const backend = path.join(project, "amplify", "backend");
const ref = id => ({ Ref: id });
const attr = (id, name) => ({ "Fn::GetAtt": [id, name] });
const sub = value => ({ "Fn::Sub": value });
const parameter = { Type: "String" };
const readFunction = name => JSON.parse(fs.readFileSync(path.join(
  backend, "function", name, name + "-cloudformation-template.json"
), "utf8"));

function makeParallelCheckoutTemplates() {
  const source = parse(fs.readFileSync(path.join(backend, "api", "SorprendenteTour", "schema.graphql"), "utf8"));
  const start = source.definitions.findIndex(def => def.kind === "ObjectTypeDefinition" && def.name.value === "Mutation");
  if (start === -1) throw new Error("Checkout schema is missing its mutation definitions");
  const checkout = visit({ ...source, definitions: source.definitions.slice(start) }, {
    Directive(directive) {
      if (directive.name.value === "function") return null;
    },
  });
  const schemaErrors = validateSchema(buildASTSchema(checkout));
  if (schemaErrors.length) throw schemaErrors[0];

  const capture = readFunction("CapturePayment");
  capture.Resources.LambdaFunction.Properties.FunctionName = sub("SorprendenteGuestCheckout-${env}");
  // The legacy function still owns the original role name.
  delete capture.Resources.LambdaExecutionRole.Properties.RoleName;

  const notifications = readFunction("OrderNotifications");
  const captures = name => attr("CheckoutFunction", "Outputs." + name);
  const templateUrl = name => sub("https://${ArtifactsBucket}.s3.${AWS::Region}.${AWS::URLSuffix}/${ArtifactPrefix}/" + name);
  const assetKey = name => sub("${ArtifactPrefix}/" + name);
  const authorization = {
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Action: "sts:AssumeRole", Principal: { Service: "appsync.amazonaws.com" } }],
  };
  const resources = {
    CheckoutFunction: {
      Type: "AWS::CloudFormation::Stack",
      Properties: {
        TemplateURL: templateUrl("capture.json"),
        Parameters: {
          env: ref("CatalogEnvironment"),
          deploymentBucketName: ref("ArtifactsBucket"),
          s3Key: assetKey("checkout.zip"),
          CatalogApiId: ref("CatalogApiId"),
          QuoteUserPoolId: ref("QuoteUserPoolId"),
          QuoteClientId: ref("QuoteClientId"),
        },
      },
    },
    OrderNotifications: {
      Type: "AWS::CloudFormation::Stack",
      Properties: {
        TemplateURL: templateUrl("notifications.json"),
        Parameters: {
          env: sub("${CatalogEnvironment}-checkout"),
          deploymentBucketName: ref("ArtifactsBucket"),
          s3Key: assetKey("notifications.zip"),
          functionCapturePaymentCheckoutTableName: captures("CheckoutTableName"),
          functionCapturePaymentCheckoutTableArn: captures("CheckoutTableArn"),
          functionCapturePaymentCheckoutStreamArn: captures("CheckoutStreamArn"),
          functionCapturePaymentCheckoutSettingsSecretArn: captures("CheckoutSettingsSecretArn"),
        },
      },
    },
    CheckoutApi: {
      Type: "AWS::AppSync::GraphQLApi",
      Properties: { Name: sub("Sorprendente Tour checkout - ${CatalogEnvironment}"), AuthenticationType: "API_KEY" },
    },
    CheckoutSchema: {
      Type: "AWS::AppSync::GraphQLSchema",
      Properties: { ApiId: attr("CheckoutApi", "ApiId"), Definition: print(checkout) },
    },
    CheckoutKey: {
      Type: "AWS::AppSync::ApiKey",
      Properties: { ApiId: attr("CheckoutApi", "ApiId"), Expires: ref("ApiKeyExpires"), Description: "Sorprendente Tour checkout browser client" },
    },
    AppSyncInvocationRole: {
      Type: "AWS::IAM::Role",
      Properties: {
        AssumeRolePolicyDocument: authorization,
        Policies: [{
          PolicyName: "InvokeCheckoutFunction",
          PolicyDocument: {
            Version: "2012-10-17",
            Statement: [{ Effect: "Allow", Action: "lambda:InvokeFunction", Resource: captures("Arn") }],
          },
        }],
      },
    },
    CheckoutDataSource: {
      Type: "AWS::AppSync::DataSource",
      Properties: {
        ApiId: attr("CheckoutApi", "ApiId"),
        Name: "CheckoutLambda",
        Type: "AWS_LAMBDA",
        ServiceRoleArn: attr("AppSyncInvocationRole", "Arn"),
        LambdaConfig: { LambdaFunctionArn: captures("Arn") },
      },
    },
  };
  for (const type of checkout.definitions.filter(def => ["Query", "Mutation"].includes(def.name?.value))) {
    for (const field of type.fields) {
      const fieldName = field.name.value;
      resources["Resolve" + fieldName] = {
        Type: "AWS::AppSync::Resolver",
        DependsOn: ["CheckoutSchema"],
        Properties: {
          ApiId: attr("CheckoutApi", "ApiId"),
          TypeName: type.name.value,
          FieldName: fieldName,
          DataSourceName: attr("CheckoutDataSource", "Name"),
          RequestMappingTemplate: '{"version":"2018-05-29","operation":"Invoke","payload":{"fieldName":$util.toJson($ctx.info.fieldName),"arguments":$util.toJson($ctx.arguments)}}',
          ResponseMappingTemplate: "#if($ctx.error)\n$util.error($ctx.error.message, $ctx.error.type)\n#end\n$util.toJson($ctx.result)",
        },
      };
    }
  }
  const root = {
    AWSTemplateFormatVersion: "2010-09-09",
    Description: "Parallel Sorprendente Tour checkout and quotations. Reads the existing catalog without replacing its API.",
    Parameters: {
      ArtifactsBucket: parameter,
      ArtifactPrefix: parameter,
      CatalogEnvironment: parameter,
      CatalogApiId: parameter,
      QuoteUserPoolId: parameter,
      QuoteClientId: parameter,
      ApiKeyExpires: { Type: "Number" },
    },
    Resources: resources,
    Outputs: {
      CheckoutApiId: { Value: attr("CheckoutApi", "ApiId") },
      CheckoutGraphqlUrl: { Value: attr("CheckoutApi", "GraphQLUrl") },
      CheckoutSettingsSecretArn: { Value: captures("CheckoutSettingsSecretArn") },
      CheckoutFunctionName: { Value: captures("Name") },
      OrderNotificationsFunctionName: { Value: attr("OrderNotifications", "Outputs.Name") },
    },
  };
  return { "root.json": root, "capture.json": capture, "notifications.json": notifications };
}

if (require.main === module) {
  const output = path.join(project, "tmp", "parallel-checkout");
  fs.mkdirSync(output, { recursive: true });
  for (const [file, template] of Object.entries(makeParallelCheckoutTemplates())) {
    fs.writeFileSync(path.join(output, file), JSON.stringify(template, null, 2) + "\n");
  }
  console.log("Parallel checkout templates generated in tmp/parallel-checkout.");
}

module.exports = { makeParallelCheckoutTemplates };
