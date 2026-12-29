title: Security headers of 53 popular websites, graded
description: Which security headers do GitHub, Google, Wikipedia or the BBC send? We checked 53 well-known homepages. See every result, and the gap most of them share.
lead: A few lines in a server's answer decide how well a browser protects its visitors. We read them on the homepages of 53 well-known websites and gave each one a grade.
finding: 16 of 53 | popular websites have a policy that really stops smuggled-in scripts
date: 2026-12-29
tools: http-headers-analyzer, robots-txt-tester, og-image-generator
---

## The short version

- **Ten sites get an A.** GOV.UK is the only one with all 100 points. Facebook and PayPal follow with 97, GitHub with 95.
- **Almost everyone insists on https.** 48 of 53 tell browsers never to use plain http again.
- **The strongest protection is the one that is missing or broken most often.** 35 sites send a Content Security Policy, but only 16 of those policies would stop a script that somebody smuggled into the page.
- **A low grade is not a security hole.** Wikipedia gets an E and is a perfectly good website. The headers are a second line of defence, for the day when the first one fails.

## How many sites send each header?

```bars
Homepages that send the header, out of 53
Always use https (HSTS) | 48
Protection against framing | 45
No guessing of file types | 36
Content Security Policy | 35
… that covers scripts | 32
… and stops smuggled code | 16 | yes
Referrer-Policy | 20
Permissions-Policy | 12
```

In plain words:

- **HSTS** (`Strict-Transport-Security`) makes browsers use https, even if a link says http. Without it, somebody in the same Wi-Fi can lead a visitor to a fake copy.
- **Framing** (`X-Frame-Options`, or `frame-ancestors` in the policy) keeps other websites from showing your page invisibly under their own buttons.
- **File types** (`X-Content-Type-Options: nosniff`) keep an uploaded "picture" from running as a script.
- **Content Security Policy** lists where scripts may come from.
- **Referrer-Policy** decides how much of an address other websites get to see when somebody follows a link.
- **Permissions-Policy** switches off things like the camera and the location for embedded code.

## The gap in every second policy

This is what a policy with a hole looks like:

```
Content-Security-Policy: script-src 'self' 'unsafe-inline'
```

`'unsafe-inline'` allows scripts that stand directly in the page. A smuggled script is exactly that. 32 sites have a rule for scripts, and 16 of them allow this without anything to make up for it.

It's easy to see why. Websites collect small scripts over the years: statistics, consent banners, tests. Forbidding all of them at once would break the page. The way out is called a nonce, a random value that changes with every visit. The server puts it into the policy and into its own script tags, and everything else stays out. GOV.UK, ChatGPT and PayPal do it like this:

```
Content-Security-Policy: script-src 'self' 'nonce-2X73vcQu…'
<script nonce="2X73vcQu…">…</script>
```

Seven sites also send `Content-Security-Policy-Report-Only`, which blocks nothing and only tells the owner what would have been blocked. That is how you find out what a stricter policy would break. For Google, Netflix and python.org it's the only policy on the homepage, so we didn't count them above.

## All results

"Yes" means that the header is there and does its job. Under *Scripts*, "partly" stands for a policy with the gap described above, or one without a rule for scripts. Under *HTTPS*, "short" means that browsers forget the rule within a month. Under *Cookies*, "partly" means that at least one cookie could also travel over http or can be read by scripts.

| Site | Grade | Points | HTTPS | Scripts | Frames | File types | Cookies | Referrer | Features |
|---|---|---:|---|---|---|---|---|---|---|
| gov.uk | A | 100 | yes | yes | yes | yes | yes | yes | yes |
| facebook.com | A | 97 | yes | yes | yes | yes | yes | no | yes |
| paypal.com | A | 97 | yes | yes | yes | yes | yes | no | yes |
| github.com | A | 95 | yes | yes | yes | yes | yes | yes | no |
| chatgpt.com | A | 95 | yes | yes | yes | yes | yes | yes | no |
| x.com | A | 95 | yes | yes | yes | yes | yes | yes | no |
| developer.mozilla.org | A | 95 | yes | yes | yes | yes | yes | yes | no |
| kernel.org | A | 95 | yes | yes | yes | yes | yes | yes | no |
| reddit.com | A | 92 | yes | yes | yes | yes | yes | no | no |
| stripe.com | A | 91 | yes | yes | yes | yes | yes | weak | no |
| open.spotify.com | B | 89 | yes | yes | yes | yes | yes | no | no |
| dropbox.com | B | 85 | yes | yes | yes | yes | partly | yes | no |
| youtube.com | B | 84 | yes | partly | yes | yes | yes | no | yes |
| wise.com | B | 84 | yes | partly | yes | yes | yes | no | yes |
| linkedin.com | B | 83 | yes | yes | yes | yes | partly | yes | no |
| theguardian.com | B | 83 | yes | partly | yes | yes | yes | weak | yes |
| ikea.com | B | 82 | yes | yes | yes | no | yes | no | no |
| hsbc.com | B | 82 | yes | partly | yes | yes | yes | yes | no |
| cloudflare.com | B | 80 | yes | partly | yes | yes | partly | yes | yes |
| figma.com | B | 79 | yes | partly | yes | yes | yes | no | no |
| npmjs.com | B | 79 | yes | partly | yes | yes | yes | no | no |
| slack.com | B | 78 | yes | yes | yes | no | partly | yes | no |
| visa.com | B | 78 | yes | partly | yes | yes | yes | weak | no |
| who.int | B | 78 | yes | partly | yes | yes | yes | weak | no |
| nytimes.com | B | 77 | yes | partly | yes | yes | partly | no | yes |
| docker.com | B | 75 | yes | no | yes | yes | yes | yes | yes |
| debian.org | B | 75 | yes | no | yes | yes | yes | yes | yes |
| lemonde.fr | C | 72 | yes | partly | yes | yes | partly | no | no |
| apple.com | C | 71 | yes | partly | yes | yes | partly | weak | no |
| zoom.us | C | 69 | yes | partly | yes | no | yes | no | no |
| usa.gov | C | 67 | yes | no | yes | yes | yes | no | no |
| europa.eu | C | 67 | yes | no | yes | yes | yes | no | no |
| bbc.com | C | 66 | yes | no | yes | yes | yes | weak | no |
| cnn.com | C | 65 | no | partly | yes | yes | yes | no | no |
| spiegel.de | C | 65 | yes | partly | yes | no | yes | no | no |
| netflix.com | C | 65 | yes | only reports | yes | yes | partly | no | no |
| walmart.com | C | 63 | yes | partly | yes | no | partly | no | yes |
| store.steampowered.com | C | 62 | yes | partly | yes | no | partly | no | no |
| python.org | C | 62 | yes | only reports | yes | no | yes | no | no |
| airbnb.com | C | 60 | yes | no | yes | yes | partly | no | no |
| nhs.uk | D | 59 | yes | no | yes | yes | partly | weak | no |
| mit.edu | D | 57 | short | partly | yes | no | yes | no | no |
| twitch.tv | D | 55 | yes | no | yes | yes | partly | no | no |
| about.gitlab.com | D | 54 | yes | partly | no | no | yes | no | no |
| wordpress.org | D | 49 | short | no | yes | no | yes | no | no |
| google.com | D | 46 | no | only reports | yes | no | partly | no | yes |
| flipkart.com | E | 43 | no | yes | no | no | partly | no | no |
| cdc.gov | E | 42 | yes | no | no | no | yes | no | no |
| ox.ac.uk | E | 40 | short | no | no | yes | yes | no | no |
| wikipedia.org | E | 38 | yes | no | no | no | yes | no | no |
| microsoft.com | E | 35 | yes | no | no | no | partly | no | no |
| harvard.edu | E | 28 | no | no | no | no | yes | no | no |
| aliexpress.com | F | 21 | no | no | no | no | partly | no | no |

[Download the table as a CSV file](/data/security-headers-2026-12-29.csv)

## What else we noticed

- **Five homepages don't insist on https:** Google, CNN, Flipkart, Harvard and AliExpress. They all send visitors on to https, but the very first request can still go out unprotected. None of the five is in the list of https-only sites that is built into Chrome either.
- **Three rules are too short to help much.** MIT's lasts for 10 minutes, the one of WordPress.org for an hour, and Oxford's for 30 days. That may well be on purpose: a short time is the safe way to start.
- **18 sites still send `X-XSS-Protection`.** It switched on a filter in old browsers. Chrome removed that filter in 2019, so the line does nothing today.
- **Only two servers tell which software version they run.** That saves an attacker nothing more than a little time, but there's no reason to help.
- **Money makes a difference.** The five payment and banking sites reach 86 points on average, the nine public institutions 60. With so few sites, that's a hint and not a proof.

## What to copy for your own site

Start with the parts that rarely break anything:

```
Strict-Transport-Security: max-age=300
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
```

If everything still works after a few days, raise `max-age` to a year (31536000). A browser that has seen the first line won't go back to http before the time is over, so don't begin with a year.

Then send a Content Security Policy as `Report-Only`, look at the browser's console for a while, and make it real once it stays quiet. [Our header checker](/tools/http-headers-analyzer) reads your headers, explains each one, and writes the lines for Nginx, Apache, Vercel and others.

## How we did it

On 29 December 2026 we opened 60 homepages with Chrome, once each and without signing in, and saved the headers of the page and the cookies it set. Seven didn't let an automated browser in or showed it a check first: Amazon, Booking.com, eBay, Etsy, IMDb, Reuters and Stack Overflow. That leaves 53. Some, like CNN and Visa, sent us to a regional page.

The points are the same as in our header checker: 25 for the script policy, 20 for HSTS, 15 each for framing and cookies, 10 for file types, and 5 each for the referrer, the permissions, and not telling the software version. An A needs 90 points, a B 75, a C 60, a D 45 and an E 25. The weights are our own judgement. Another scanner may weigh things differently and come to another grade.

**What this can't tell you.** We saw one page of each site at one moment. The page behind the login, where the valuable things are, may send other headers. And a cookie that scripts can read is sometimes meant to be read, which nobody can see from the outside.
