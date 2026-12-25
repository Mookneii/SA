# ADR-002: Internal structure of the FoodHub backend

**Status:** Accepted  
**Date:** 2026-11-06

## Context

FoodHub currently has a small NestJS backend, but its HTTP controllers held
storage access, idempotency, restaurant validation, and order transition
rules. That makes the rules difficult to reuse and lets one feature reach
directly into another feature's data. The backend needs clear boundaries now
while remaining simple to run as one deployable application.

## Decision

Use a modular monolith organized by business capability, with ports and
adapters at persistence boundaries. Catalog and Ordering are separate NestJS
modules. Catalog exports `CatalogService` but keeps `CatalogRepository`
private. Ordering depends on that service and on the `OrderRepository` port;
the module binds the port to `InMemoryOrderRepository`. Controllers handle
HTTP input/output while services own business rules. Identity remains a
separate controller/provider area for this exercise; Payment, Delivery, and
Notification are planned modules.

The dependency direction is Ordering -> Catalog. Future cross-module
outcomes use events where a callback would create a cycle. The application
remains a single process and deployment.

## Consequences

- Feature ownership and allowed dependencies are visible in Nest module
  imports and exports.
- Order rules can be tested without coupling them to a storage implementation.
- Replacing the in-memory order adapter with PostgreSQL requires changing the
  module binding and adding an adapter, while leaving the service port intact.
- Nest's provider visibility prevents Ordering from injecting Catalog's
  private repository; an invalid dependency fails during application startup.
- The in-memory order and idempotency stores are process-local and do not
  survive restarts or coordinate multiple application instances.
- Additional modules and event infrastructure add some structure and code,
  so they should be introduced as those capabilities become real requirements.
