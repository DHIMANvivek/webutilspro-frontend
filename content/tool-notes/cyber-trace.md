runs: server
privacy: Our server looks up the public records of the name you enter. The speed is measured from your browser, so the website sees a few small requests from you. To compare distances, we use the rough place that belongs to your own internet address, and store nothing.

---

## Why a map alone can be wrong

Every website has an address made of numbers, and databases say which city that address belongs to. They are often right, but there are two traps. Some companies register all their addresses at their head office. And big networks such as Cloudflare or Google answer on the *same* address from many cities at once, so there is no single right place.

That's why this page adds a second opinion.

## The test that can't be fooled

Light travels about 200 km in a millisecond in a glass fibre. A question and its answer have to go there and back, so distance sets a limit that no server can beat:

| Between | Distance | Fastest possible answer |
|---|---:|---:|
| Berlin and Amsterdam | 576 km | 6 ms |
| London and New York | 5,570 km | 56 ms |
| Mumbai and Frankfurt | 6,564 km | 66 ms |
| São Paulo and Virginia | 7,664 km | 77 ms |
| Sydney and Virginia | 15,674 km | 157 ms |

If you sit in Mumbai and a "server in Frankfurt" answers in 12 ms, it isn't in Frankfurt. The test only works in one direction, though. A slow answer proves nothing, because cables take detours and servers need time to think.

## What the other lines tell you

- **Server name.** Providers often write the place into it. `ec2-3-120-0-1.eu-central-1.compute.amazonaws.com` is a rented server at Amazon in Frankfurt.
- **Name servers.** They show who manages the domain. Names ending in `ns.cloudflare.com` mean Cloudflare, and often its network stands in front of the real server too.
- **Mail goes to.** `aspmx.l.google.com` means the company uses Gmail, and `mail.protection.outlook.com` stands for Microsoft 365.

## What nobody can see from outside

- **Where the data is.** The computer that sends the page isn't necessarily the one with the database. For questions about data protection, ask the company.
- **The real server behind a protection network.** You see the network, and that's its job.
- **Who runs the website.** The records name the hosting company, not the person. Look at the imprint, or look up the domain at [lookup.icann.org](https://lookup.icann.org).
