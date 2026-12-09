
const { NodeSDK } = require('@opentelemetry/sdk-node');

const {
  getNodeAutoInstrumentations
} = require('@opentelemetry/auto-instrumentations-node');

const {
  OTLPTraceExporter
} = require('@opentelemetry/exporter-trace-otlp-http');

const {
  Resource
} = require('@opentelemetry/resources');

const sdk = new NodeSDK({
  resource: new Resource({
    'service.name':
      process.env.OTEL_SERVICE_NAME ||
      process.env.SERVICE_NAME ||
      'arunops-wishlist-service',

    'deployment.environment':
      process.env.APP_ENV || 'dev'
  }),

  traceExporter: new OTLPTraceExporter({
    url:
      process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ||
      'http://otel-collector.arunops.svc.cluster.local:4318/v1/traces'
  }),

  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': {
        enabled: false
      }
    })
  ]
});

sdk.start();

process.on('SIGTERM', () => {
  sdk.shutdown().finally(() => process.exit(0));
});

