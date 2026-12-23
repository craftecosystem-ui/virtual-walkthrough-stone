<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/lock.svg" width="32" align="top" alt="">&nbsp; Taking payment in the Bazaar

Everything is built and off. What is still missing is keys, one test bill with each company, confirmed prices, and the owner's rules on tax, delivery
and refunds ([CONTENT_STILL_NEEDED.md](CONTENT_STILL_NEEDED.md#the-bazaar)). A payment company is offered to visitors once its keys are in the site's settings, and not before.

## What happens

1. A visitor sends an enquiry from the Bazaar.
2. If everything in it has a **confirmed price** and is *Available* or *Made to order*, they get a link to pay at once.
   Otherwise the workshop opens the enquiry in **/admin → Bazaar → Enquiries**, presses *Ask for payment*, writes the bill
   (the piece, delivery, whatever was agreed) and sends the visitor the link from its own email or phone.
3. The link opens `/bazaar/pay/…`, which lists the bill and the ways to pay. The visitor pays on the company's own page. No
   card number ever reaches this museum.
4. The bill turns to *Paid* when the company itself confirms it. An *Available* piece is then marked *Sold*.

**Guide prices.** The 15 opening prices are the museum's estimates, shown as "About ₹…". Nobody can pay one. Open the
listing, set the real price, switch on *The workshop has confirmed this price*, set the availability and publish.

## Switching a company on

| Company | Takes | Settings | Address for its notices (webhook) | Events |
|---|---|---|---|---|
| Razorpay | INR | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | `/api/market/hooks/razorpay` | `payment_link.paid`, `refund.processed` |
| Stripe | INR, USD, EUR, GBP | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | `/api/market/hooks/stripe` | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` |
| PayPal | USD, EUR, GBP | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENV` (`live`, or anything else for the sandbox) | `/api/market/hooks/paypal` | `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED` |

Add each as `LIVE_<NAME>=…` to `.env.local`, then `node scripts/deploy/settings.mjs`: it puts them in Parameter Store,
GitHub and Vercel. The next deployment uses them. Start with **test keys**: the pay page then says it is a trial, and
nothing is marked as sold. The webhook address starts with the site's own, for example
`https://carved-mountain.vercel.app/api/market/hooks/stripe`.

Before real keys: the workshop decides on tax, delivery and refunds, and publishes them. The payment companies ask for them.

## How it is kept honest

- Sums come from the stored bill, never from the browser.
- A webhook (the routes are in [API.md](API.md#the-bazaar)) must be signed, and even then it only makes the server ask the company (`settle` in
  `src/server/handlers/orders.ts`). Coming back from the payment page does the same, so a lost webhook does no harm.
- A wrong sum, a second payment, or one after cancelling is never swallowed: the bill says so in red in the studio.
- Refunds are made in the company's own dashboard. The bill follows.
- `market_orders` and `market_attempts` hold no name, address or card. Deleting an enquiry leaves the account of the money.

Tested against stand-ins for all three companies (`tests/unit/stone-payments.test.ts`). **Not yet tried against the real
ones, because there are no keys.** Pay one test bill with each before going live.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
