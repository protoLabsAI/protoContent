---
"@protolabsai/ui": minor
---

PromptInput: allow submit with attachments but no text. The send button (and
Enter) now fire when there's typed text **or** at least one pending attachment,
so an attachment-only message — e.g. dropping an image and hitting send with an
empty field — is sendable. Previously submit was gated on non-empty text only.
