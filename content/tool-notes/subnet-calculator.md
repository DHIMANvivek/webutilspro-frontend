runs: device
privacy: The maths happens on your device. No address you enter is contacted or looked up.

---

## Sizes at a glance

The number after the slash says how many bits are fixed. Each step up cuts the network in half:

| Prefix | Mask | Usable hosts | Typical use |
|---|---|---:|---|
| /30 | 255.255.255.252 | 2 | A link between two routers |
| /28 | 255.255.255.240 | 14 | The smallest subnet AWS allows |
| /26 | 255.255.255.192 | 62 | A department |
| /24 | 255.255.255.0 | 254 | A home or a small office |
| /22 | 255.255.252.0 | 1,022 | An office floor with Wi-Fi |
| /16 | 255.255.0.0 | 65,534 | A whole company or a cloud network |

Two addresses are always gone: the first names the network, the last one reaches everybody in it. A /31 is the exception. It has only two addresses, and both may be used for a direct link.

**In a cloud you get fewer.** AWS [keeps five addresses](https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html) in every subnet for itself, so a /28 has 11 left, not 14. If each container gets an address of its own, a /24 can be full sooner than you think.

## Why 10.0.1.0/22 isn't what it looks like

A network can only start at a multiple of its size. A /22 is four blocks of 256, so it starts at 0, 4, 8 and so on in the third number. `10.0.1.0/22` therefore means the network `10.0.0.0` to `10.0.3.255`. The calculator shows you the real start. Many programs refuse such a line or change it without telling you.

## Choosing a range that won't cause trouble

Three ranges are free for private use: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. The middle one ends at `172.31`, so `172.32.0.1` is a public address.

Two networks can only be joined if they don't overlap. These collide all the time:

- `192.168.0.0/24` and `192.168.1.0/24` are what most home routers use. If your office has the same, people can't reach it through a VPN from home.
- `172.17.0.0/16` is where Docker puts its containers.
- `10.0.0.0/16` is the example in nearly every cloud tutorial.

Pick something less common, such as `10.83.0.0/16`, and write down what each part is for. Moving a network later is hard work.

## IPv6 is simpler

There, a network for devices is always a /64, whether it holds two or two million. Your provider usually gives you a /56, which is enough for 256 of them. You never have to count hosts.
