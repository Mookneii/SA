# FoodHub module map

The current application implements Catalog, Ordering, and Identity. Payment,
Delivery, and Notification are mapped as future modules so each area can be
added without creating a dependency cycle.

| Module | Responsibility | Data it owns | Operations offered |
| --- | --- | --- | --- |
| Catalog | Maintains restaurants and, later, their products and prices. | Restaurants, products, prices | List restaurants; check whether a restaurant exists; later list products and prices |
| Ordering | Places orders and enforces order status transitions. | Orders and idempotency keys | Place an order; get an order; change its status |
| Identity | Authenticates users and manages sessions. | Sessions and user identity | Log in; get the current user |
| Payment (planned) | Authorizes and refunds payments for orders. | Payments and payment status | Process payment; refund; check payment |
| Delivery (planned) | Assigns couriers and tracks delivery progress. | Deliveries and delivery addresses | Assign delivery; update status; track delivery |
| Notification (planned) | Sends customer notifications and records delivery outcomes. | Notification requests and logs | Send email/SMS or chat notification |

## Dependency arrows

```text
Ordering -> Catalog
Ordering -> Payment (planned; request/response for authorization)
Payment -> Notification (planned; emit payment outcome event)
Delivery -> Notification (planned; emit delivery update event)
Ordering -> Delivery (planned; create delivery after order is accepted)
Identity -> (no domain module)
```

For asynchronous outcomes, Payment and Delivery publish events that
Notification consumes. Notification does not call back into those modules.
This avoids a reverse dependency and keeps the graph acyclic. In the current
code, the only cross-module dependency is Ordering -> CatalogService.

## Boundary check

Ordering may depend on `CatalogService`, which CatalogModule exports. It must
not depend on `CatalogRepository`, which CatalogModule keeps private. Nest
cannot resolve an injected CatalogRepository in OrderingService because that
provider is not exported from CatalogModule or registered in OrderingModule.
