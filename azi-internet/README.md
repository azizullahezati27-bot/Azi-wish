# AZi Internet

AZi Internet is a proposed Afghanistan-focused platform for discovering, purchasing, activating, and managing mobile-data bundles from participating licensed network operators.

## Product principles
- One app for multiple participating networks.
- Clear bundle price, allowance, validity, coverage, and fair-use terms before purchase.
- No claim of nationwide or unlimited service until an operator contract and technical evidence support it.
- Secure payment and activation through authorized operator/reseller APIs.
- Start with existing prepaid bundles; evaluate wholesale and genuinely unlimited plans only after written operator approval.

## MVP scope
1. Operator and bundle catalogue.
2. Customer phone number and operator selection.
3. Order creation and payment status.
4. Activation status from the provider API.
5. Purchase history, receipts, and support.
6. Admin dashboard for operators, products, orders, reconciliation, and support cases.

## Not included in the prototype
- No live telecom integration.
- No payment processing.
- No real customer data.
- No promise of automatic network switching. Multi-network roaming/SIM/eSIM capability requires explicit operator agreements and compatible infrastructure.

## Proposed architecture
- Mobile client: Android first, then iOS.
- Backend API: authentication, catalogue, order orchestration, provider adapters, audit logs.
- Database: users, operators, bundles, orders, payment records, activation events.
- Admin web: role-based access for catalogue, orders, provider health, refunds, and reports.
- Provider adapter: sandbox first; production credentials stored only in a secret manager.

## Launch gates
- Confirm company/authorized adult representative and local legal advice.
- Confirm applicable telecom, reseller, consumer-protection, tax, and payment requirements with the Afghan regulator and qualified counsel.
- Obtain signed operator/reseller agreement and API documentation.
- Verify bundle terms, coverage, fair-use rules, service-level commitments, refunds, and settlement.
- Complete security, privacy, and operational testing before public launch.

## Brand
- Parent brand: AZi Wish
- Service: AZi Internet
- Proposed contact alias: internet@aziwish.com (requires ownership and mail hosting for aziwish.com; not yet created or verified).
