runs: server
privacy: Exports are stored on our server for 3 days so that we can show them. Traces can contain addresses, IDs and SQL, so don't send any from a live system.

---

## Nothing shows up in your dashboard?

Then the question is on which side it got lost: does your app send nothing, or does the service refuse it? Send the same export here. If the spans appear, your app is fine, and the problem is the address, the key or the network of the other service.

These are the usual reasons for silence:

| Cause | How to tell |
|---|---|
| Wrong port or protocol | 4318 is for HTTP, 4317 for gRPC. They don't understand each other |
| `/v1/traces` twice, or not at all | `OTEL_EXPORTER_OTLP_ENDPOINT` adds the path by itself. `…_TRACES_ENDPOINT` doesn't |
| The program ends too early | Spans are sent in batches every 5 seconds. A short script has to call `shutdown()` |
| Sampling | A sampler set to 1% drops 99 of 100 traces |
| The setup is loaded too late | It must run before the libraries it watches, hence `--require` in Node.js |

## It needs JSON

This endpoint reads OTLP over HTTP with JSON. Most SDKs send the shorter binary form unless you ask for something else. For Node.js, one line is enough:

```
OTEL_EXPORTER_OTLP_PROTOCOL=http/json
```

Some languages, such as Go, have no JSON exporter. Use the *Collector* setup above there: your app keeps talking to the Collector as before, and the Collector passes a copy on. That way you see what a real Collector makes of your data, and it works with every language.

Binary exports are accepted too. You see that they arrived and how large they were, but not the spans inside.

## Reading a trace

A trace is one request on its way through your system. Every piece of work in it is a span, with a start, an end and a parent. On the timeline, look for:

- **A staircase of short, equal bars.** It is often one database query per row, the "N+1" problem.
- **A gap** in which the parent runs but no child does. Time is spent there in code that nobody measures yet.
- **A span without a parent** in the middle. The trace ID got lost between two services, often in a queue.

Also check `service.name`. If it says `unknown_service`, set `OTEL_SERVICE_NAME`, or all your apps end up in one pile.

An endpoint lasts 7 days, and an export can be up to 15 MB.
