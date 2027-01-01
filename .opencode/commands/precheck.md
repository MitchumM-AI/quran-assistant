---
description: Review my uncommitted changes before I commit
agent: plan
---
Review the uncommitted changes in this repo. Do not edit, commit or push anything.

Run `git status --short` and `git diff`, and read any new files. Then report:
1. Every file changed, and what changed in plain words.
2. Anything that was not asked for in this session.
3. Whether any verse text or quran.json was touched. It must not be.
4. Whether any email address, password, key or token was added. None should be.
5. Bugs, broken references, or behaviour that changed by accident. Name the file and line.
6. The exact steps Mitch should use to test it in the browser, and what he should see.

Base every point on output you actually read. If you did not check something, say "not checked".
End with one line: READY TO TEST, or DO NOT COMMIT and why.
