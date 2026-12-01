const express = require('express');
const prom = require('prom-client');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();
const registry = new prom.Registry();
prom.collectDefaultMetrics({ register: registry });
const counter = new prom.Counter({name:'http_requests_total',help:'HTTP requests',labelNames:['method','path','status'],registers:[registry]});
const latency = new prom.Histogram({name:'http_request_duration_seconds',help:'HTTP request duration seconds',labelNames:['method','path'],registers:[registry]});
app.get('/health', (_req,res)=>res.json({service:'api-gateway',status:'ok'}));
app.get('/metrics', async (_req,res)=>{res.set('Content-Type',registry.contentType);res.end(await registry.metrics());});
app.use((req,res,next)=>{const end=latency.startTimer({method:req.method,path:req.path});res.on('finish',()=>{end();counter.inc({method:req.method,path:req.path,status:String(res.statusCode)});});next();});
const routes = [
  ['/api/identity', 'http://identity-service.arunops.svc.cluster.local:3000'],
  ['/api/customers', 'http://customer-service.arunops.svc.cluster.local:3000'],
  ['/api/sellers', 'http://seller-service.arunops.svc.cluster.local:3000'],
  ['/api/products', 'http://product-catalog-service.arunops.svc.cluster.local:3000'],
  ['/api/categories', 'http://category-service.arunops.svc.cluster.local:3000'],
  ['/api/search', 'http://search-service.arunops.svc.cluster.local:3000'],
  ['/api/inventory', 'http://inventory-service.arunops.svc.cluster.local:3000'],
  ['/api/pricing', 'http://pricing-service.arunops.svc.cluster.local:3000'],
  ['/api/cart', 'http://cart-service.arunops.svc.cluster.local:3000'],
  ['/api/wishlist', 'http://wishlist-service.arunops.svc.cluster.local:3000'],
  ['/api/orders', 'http://order-service.arunops.svc.cluster.local:3000'],
  ['/api/payments', 'http://payment-service.arunops.svc.cluster.local:3000'],
  ['/api/shipping', 'http://shipping-service.arunops.svc.cluster.local:3000'],
  ['/api/delivery', 'http://delivery-service.arunops.svc.cluster.local:3000'],
  ['/api/notifications', 'http://notification-service.arunops.svc.cluster.local:3000'],
  ['/api/reviews', 'http://review-service.arunops.svc.cluster.local:3000'],
  ['/api/promotions', 'http://promotion-service.arunops.svc.cluster.local:3000'],
  ['/api/coupons', 'http://coupon-service.arunops.svc.cluster.local:3000'],
  ['/api/invoices', 'http://invoice-service.arunops.svc.cluster.local:3000'],
  ['/api/returns', 'http://returns-service.arunops.svc.cluster.local:3000'],
];
for (const [path,target] of routes) {
  app.use(path, createProxyMiddleware({target, changeOrigin:true, pathRewrite: (_path, req)=>req.originalUrl}));
}
app.get('/', (_req,res)=>res.json({application:'arunops.online',service:'api-gateway',microservices:20,status:'running'}));
app.listen(3000,()=>console.log('arunops.online API Gateway listening on 3000'));
