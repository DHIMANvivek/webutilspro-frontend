runs: server
privacy: Requests are stored on our server so that we can show them to you. They are deleted after 3 days, or at once with "Delete all". Use test data, not real customers.

---

## Three steps

1. Create an address above. Only people who know it can use it.
2. Paste it into the settings of the service, where it asks for a webhook or callback URL.
3. Trigger the event, for example a test payment. The request shows up here within a second.

You see the method, the headers, the parameters and the body, exactly as it was sent. An address lasts 7 days. The newest 50 requests are kept, for up to 3 days.

## How long a service waits for you

The real work starts when you write your own receiver. Every service gives you a few seconds to answer. If you miss that, it counts as failed, and what happens next differs a lot:

| Service | Answer within | If you don't |
|---|---|---|
| [GitHub](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries) | 10 seconds | Not sent again. You have to do it by hand or with a script |
| [Shopify](https://shopify.dev/docs/apps/build/webhooks/troubleshooting-webhooks) | 5 seconds | Up to 8 more tries in 4 hours, then the webhook can be removed |
| [Slack](https://docs.slack.dev/apis/events-api/) | 3 seconds | 3 more tries: at once, after 1 minute and after 5 minutes |
| [Stripe](https://docs.stripe.com/webhooks) | "quickly", no number given | Tries for up to 3 days in live mode |

*Checked in the documentation of each service in December 2026.*

So answer first and work later: save the event, reply with status 200, and do the slow part afterwards.

## Expect the same event twice

A service that gets no answer sends the event again, although the first one may have arrived. If your code sends an invoice for each one, a customer gets two. Every event has an ID. Store it, and skip events you have already handled.

They can also arrive in the wrong order. "Subscription changed" may come before "subscription created".

## Check who is calling

Your address is public, so anybody can send something to it. Most services sign their requests with a secret that only you and they know. The signature is in a header such as `Stripe-Signature` or `X-Hub-Signature-256`.

It is calculated from the exact text of the body. If your framework has already turned the body into an object, the check fails even though everything is right. Ask it for the raw body first.

**You can check a signature right here.** When a signed request arrives, a field appears below its body. Enter your signing secret, and your browser says whether the two fit. This works for GitHub, Linear, Razorpay, Shopify, Slack, Stripe, WooCommerce, and for everybody who follows [Standard Webhooks](https://www.standardwebhooks.com/). If it fits here but not in your code, your code changes the body before it checks it.

## When a service wants proof first

Slack, Meta, Dropbox and Microsoft send a code to every new address. They only accept it when the same code comes back. The inspector does that for you. In your own code, you have to add it.
