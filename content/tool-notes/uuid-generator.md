runs: device
privacy: Your browser makes the IDs with its own random generator. We never see them.

---

## Version 4 or version 7?

Both are 36 characters long and fit into the same columns. The difference is at the start:

- **Version 4** is random from beginning to end. Nobody can tell anything from it.
- **Version 7** begins with the time in milliseconds, followed by random characters. Newer ones come after older ones when you sort.

For a database that makes a real difference. We loaded two million IDs of each kind into PostgreSQL 17, three times in turn:

| Primary key | Time (middle of three) | Size of the index |
|---|---:|---:|
| Version 4 | 6.8 s | 75 MB |
| Version 7 | 3.2 s | 60 MB |

Random IDs land all over the index, so the database keeps opening and splitting pages in the middle. Sorted ones are added at the end.

**So take 7 for primary keys, and 4 for anything that shouldn't give away its age.** An invoice number or a user ID with version 7 tells everyone when it was made. Paste one into the field above and you'll see the date.

## Will I ever get the same one twice?

Version 4 has 122 random bits. To have an even chance of one single duplicate, you'd have to make about 2.7 quintillion of them. That's a billion every second for 86 years. A mistake in your own code, such as copying a row together with its ID, is far more likely.

## Three mistakes

1. **Storing them as text.** As text, an ID takes 36 bytes, and as a real UUID 16. PostgreSQL has the type `uuid`, and in MySQL you use `BINARY(16)`.
2. **Using them as a password.** A link with a version 4 ID is hard to guess, but it ends up in histories, logs and chats. For a password reset, use a separate token that runs out.
3. **Comparing capitals.** `F47AC10B…` and `f47ac10b…` are the same ID, but not the same text. Turn them into small letters first.

## Do you need a UUID at all?

They are useful when several computers create records without asking each other, or when an app has to know the ID before it saves something. For one database with one table, a plain counting number is smaller, faster and easier to read out on the phone.
