# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-11-18

### Added
- Initial release of Multi-Realm Channel Router
- Rule-based routing engine with criteria matching
- Support for multiple messaging platforms:
  - Discord adapter (stub implementation)
  - Slack adapter (stub implementation)
  - LINE adapter (stub implementation)
  - Instagram adapter (stub implementation)
  - Generic/Other adapter (stub implementation)
- RESTful API with the following endpoints:
  - `POST /api/route` - Route messages based on rules
  - `GET/POST/PATCH/DELETE /api/channels` - Manage realm channels
  - `GET/POST/PATCH/DELETE /api/rules` - Manage routing rules
  - `GET /api/stats/:communityId` - Get routing statistics
  - `GET /api/logs` - Get message logs
- Database schema with Prisma ORM:
  - RealmChannel model
  - RoutingRule model
  - RoutedMessageLog model
- Priority-based rule matching system
- Comprehensive audit logging for all routed messages
- Docker and docker-compose support for containerized deployment
- Database seeding with example data
- Unit tests for adapters and routing engine
- Comprehensive documentation:
  - README with quick start guide
  - API documentation
  - Integration guide for upstream systems
  - API examples document
- Development tooling:
  - TypeScript configuration
  - ESLint and Prettier setup
  - Vitest for testing
  - Development scripts (dev, build, test, db:*)
  - Setup script for easy environment initialization
  - API testing script

### Technical Details
- Built with Fastify 4.x for high-performance HTTP
- TypeScript 5.x for type safety
- Prisma 5.x for database management
- PostgreSQL as primary database
- Zod for request validation
- Vitest for unit testing

## [Unreleased]

### Planned Features
- Actual API integrations for each platform (currently stubs)
- Authentication and authorization
- Rate limiting
- Webhook support for incoming messages
- Message templates
- Scheduled message routing
- Advanced analytics and reporting
- Multi-language support
- Batch message routing
- Message retry mechanism
- Circuit breaker pattern for external APIs
- Health checks for individual adapters
- Metrics and monitoring (Prometheus/Grafana)
- Admin UI for managing channels and rules
