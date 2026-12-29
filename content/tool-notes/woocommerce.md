runs: device
privacy: Your browser talks to your shop directly. The keys, orders and customers never reach our server, and everything is forgotten when you close the page.

---

## Why not just use WordPress?

For most things you should. But opening the admin area on a phone, with twenty plugins and their messages, takes patience. This page loads two lists and nothing else: your orders and your products. It's good for the short questions of the day. Has the order from this morning been paid? How many of these are left? Which prices do I have to change today?

## Before you connect

1. **Your shop needs `https://`.** Without it, WooCommerce refuses this way of signing in, and your keys could be read on the way.
2. **Make a key only for this.** You find the steps next to the form. Choose *Read* if you only want to look. With *Read/Write* you can also change prices, stock and the status of orders.
3. **Delete the key when you're done.** It takes one click in the same place, and nobody else is affected.

## What you can do

| Part | Look | Change |
|---|---|---|
| Orders | Search by name, email or number, filter by status, open one to see the items | The status, after a second click |
| Products | Search by name or SKU, filter by stock | Price, sale price and stock |

*Save as CSV* writes all orders that match your search into a file for Excel or your accountant.

**Changing a status can send an email.** WooCommerce writes to the customer when an order becomes *Processing* or *Completed*, for example. That's why this page asks first.

For a product with variations, such as sizes, the price belongs to each size. Change those in WordPress.

## It doesn't connect

| Message or sign | Usual cause |
|---|---|
| The shop can't be reached | The address is wrong, or a security plugin blocks requests from other websites |
| The keys are refused | A space was copied along, or the key was deleted |
| 404 | The permalinks are set to *Plain*. In WordPress, go to Settings → Permalinks and choose another kind |
| Looking works, saving doesn't | The key has only the permission *Read* |

Some hosts strip the sign-in from the request before WordPress sees it. If your keys are right and still refused, ask them about the "Authorization header".

## Is this safe?

The keys stay in this tab, and you can check that: press `F12`, open *Network*, and you'll see requests to your own shop only. Still, a key with *Read/Write* is powerful. Don't enter it on a computer that isn't yours.
