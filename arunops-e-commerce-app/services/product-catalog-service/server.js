
const express = require('express');
const prom = require('prom-client');

const app = express();
app.use(express.json({ limit: '1mb' }));

const registry = new prom.Registry();
prom.collectDefaultMetrics({ register: registry });

const requests = new prom.Counter({
  name: 'http_requests_total',
  help: 'HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [registry]
});

const duration = new prom.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration seconds',
  labelNames: ['method', 'route'],
  registers: [registry]
});

app.use((req, res, next) => {
  const end = duration.startTimer({
    method: req.method,
    route: req.path
  });

  res.on('finish', () => {
    end();
    requests.inc({
      method: req.method,
      route: req.path,
      status_code: String(res.statusCode)
    });
  });

  next();
});

// Temporary sample product data
const products = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: 1999,
    description: 'Wireless headphones with clear sound.',
    image: 'https://placehold.co/400x300?text=Headphones',
    stock: 25
  },
  {
    id: 2,
    name: 'Smart Watch',
    category: 'Electronics',
    price: 2499,
    description: 'Smart watch with fitness tracking.',
    image: 'https://placehold.co/400x300?text=Smart+Watch',
    stock: 15
  },
  {
    id: 3,
    name: 'Running Shoes',
    category: 'Fashion',
    price: 1799,
    description: 'Comfortable shoes for everyday running.',
    image: 'https://placehold.co/400x300?text=Running+Shoes',
    stock: 30
  },
  {
    id: 4,
    name: 'Travel Backpack',
    category: 'Accessories',
    price: 1299,
    description: 'Durable backpack for travel and daily use.',
    image: 'https://placehold.co/400x300?text=Backpack',
    stock: 20
  },
  {
    id: 5,
    name: 'Bluetooth Speaker',
    category: 'Electronics',
    price: 999,
    description: 'Portable speaker with rich sound.',
    image: 'https://placehold.co/400x300?text=Speaker',
    stock: 18
  },
  {
    id: 6,
    name: 'Classic T-Shirt',
    category: 'Fashion',
    price: 599,
    description: 'Comfortable cotton everyday T-shirt.',
    image: 'https://placehold.co/400x300?text=T-Shirt',
    stock: 40
  }
];

app.get('/health', (_req, res) => {
  res.json({
    service: 'product-catalog-service',
    status: 'ok'
  });
});

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
});

// Get all products, optionally search by name/category
app.get('/api/products', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(q) ||
    product.category.toLowerCase().includes(q)
  );

  res.json({
    application: 'arunops.online',
    service: 'product-catalog-service',
    status: 'success',
    count: filtered.length,
    data: filtered
  });
});

// Get one product by ID
app.get('/api/products/:id', (req, res) => {
  const product = products.find(
    item => item.id === Number(req.params.id)
  );

  if (!product) {
    return res.status(404).json({
      message: 'Product not found'
    });
  }

  res.json({ data: product });
});

app.listen(3000, () => {
  console.log('product-catalog-service listening on 3000');
});

