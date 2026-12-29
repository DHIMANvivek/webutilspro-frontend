runs: device
privacy: The numbers are worked out in this page. It can't see or change your files.

---

## Where the numbers come from

Reading counts 4, writing 2 and running 1. Add them up for each of the three: owner, group, everyone else. So `754` means that the owner may do everything (4+2+1), the group may read and run (4+1), and others may only read (4).

**For a folder the words mean something else.** Reading shows the names in it. Writing lets you add and delete files. Running means that you may go in. A folder without the last one is useless, which is why folders need 755 where files need 644.

## Which number for what?

| Number | For | Why |
|---|---|---|
| 644 | Pages, pictures, settings that aren't secret | The server can read them, only you can change them |
| 755 | Folders, scripts | As above, and they can be opened or run |
| 600 | SSH keys, `.env`, backups | Nobody else can even read them |
| 700 | `~/.ssh` | The same for a folder |
| 640 | A secret that one service needs | Put the service into the group |

## Don't use 777

It is the most common advice for "Permission denied", and it does make the message go away. It also lets every program on the machine change that file. On a shared server, one hacked website can then rewrite yours.

The question is nearly always *whose* file it is, not what is allowed. Look first:

```
ls -l uploads
namei -l /var/www/site/uploads/photo.jpg
```

The second command shows every folder on the way. Each one needs "run" for the user of the web server, or you get "403 Forbidden" even though the file itself is fine. If the owner is wrong, change the owner: `sudo chown -R www-data uploads`.

## Set a whole folder right

Files and folders need different numbers, so `chmod -R 644` breaks things: nobody can enter the folders any more. A capital X solves it. It gives "run" only to folders, and to files that already had it:

```
chmod -R u=rwX,go=rX site
```

## When SSH refuses your key

"UNPROTECTED PRIVATE KEY FILE" means that others could read it. SSH then doesn't use it at all:

```
chmod 600 ~/.ssh/id_ed25519
```

On Windows, `chmod` in Git Bash changes nothing for this. There you set it under Properties → Security, or with `icacls`.
