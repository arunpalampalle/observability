const services = [
{name:"API Gateway",slug:"api-gateway",desc:"Gateway and routing service"},
{name:"Identity Service",slug:"identity-service",desc:"Authentication and token lifecycle"},
{name:"Customer Service",slug:"customer-service",desc:"Customer profiles"},
{name:"Seller Service",slug:"seller-service",desc:"Seller profiles and onboarding"},
{name:"Product Catalog",slug:"product-catalog-service",desc:"Product catalogue"},
{name:"Category Service",slug:"category-service",desc:"Product categories"},
{name:"Search Service",slug:"search-service",desc:"Product search"},
{name:"Inventory Service",slug:"inventory-service",desc:"Stock availability"},
{name:"Pricing Service",slug:"pricing-service",desc:"Product pricing"},
{name:"Cart Service",slug:"cart-service",desc:"Shopping cart"},
{name:"Wishlist Service",slug:"wishlist-service",desc:"Saved products"},
{name:"Order Service",slug:"order-service",desc:"Order lifecycle"},
{name:"Payment Service",slug:"payment-service",desc:"Simulated payment processing"},
{name:"Shipping Service",slug:"shipping-service",desc:"Shipment creation"},
{name:"Delivery Service",slug:"delivery-service",desc:"Delivery tracking"},
{name:"Notification Service",slug:"notification-service",desc:"Notification dispatch"},
{name:"Review Service",slug:"review-service",desc:"Product ratings and reviews"},
{name:"Promotion Service",slug:"promotion-service",desc:"Promotional campaigns"},
{name:"Coupon Service",slug:"coupon-service",desc:"Discount codes"},
{name:"Invoice Service",slug:"invoice-service",desc:"Invoice generation"},
{name:"Returns Service",slug:"returns-service",desc:"Returns and refund requests"}
];
document.querySelector('#grid').innerHTML=services.map((s,i)=>`<article class="service"><small>SERVICE ${String(i+1).padStart(2,'0')}</small><b>${s.name}</b><small>${s.slug}</small><p>${s.desc}</p></article>`).join('');
